import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import BottomNav from '../components/BottomNav';
import EditableShoppingRow from '../components/EditableShoppingRow';
import SearchField from '../components/SearchField';
import StyledSelect from '../components/StyledSelect';
import AddStoreDialog from '../components/AddStoreDialog';
import {
  subscribeToShoppingList, subscribeToMenu, addShoppingItem,
  updateShoppingItem, toggleShoppingItem, deleteShoppingItem,
  subscribeToStores, addStore, isReadOnlyPreview
} from '../firebase/db';
import { STORES } from '../utils/constants';
import './ShoppingList.css';

const isDrink = item => item.shoppingCategory === 'drink' ||
  (!item.shoppingCategory && /^(drinks?|alcohol drink|non alcoholic drink)$/i.test(item.salad || ''));
const normalizedName = name => String(name || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
const nameOrder = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

const ShoppingList = () => {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [menu, setMenu] = useState([]);
  const [customStores, setCustomStores] = useState([]);
  const [storeDialog, setStoreDialog] = useState(null);
  const [store, setStore] = useState('All');
  const [group, setGroup] = useState(params.get('group') || 'All');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: params.get('name') || '', quantity: '', store: 'Fresh Farm', group: params.get('group') || 'General' });
  const [menuId, setMenuId] = useState(params.get('menuId'));
  const [notice, setNotice] = useState('');
  const [groupByMeal, setGroupByMeal] = useState(false);
  const [remainingOnly, setRemainingOnly] = useState(false);
  const results = useRef(null);
  const [sort, setSort] = useState('Name A–Z');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (remainingOnly) {
      results.current.focus({ preventScroll: true });
      results.current.scrollIntoView?.({ block: 'start' });
    }
  }, [remainingOnly]);

  useEffect(() => {
    const stopItems = subscribeToShoppingList(setItems, () => setError('Unable to load shopping items.'));
    const stopMenu = subscribeToMenu(setMenu);
    const stopStores = subscribeToStores(setCustomStores, error => console.error('Error loading stores:', error));
    return () => { stopItems(); stopMenu(); stopStores(); };
  }, []);

  useEffect(() => {
    if (!params.size) return;
    const selected = params.get('group') || 'General';
    setGroup(selected);
    setStore('All');
    setSearch('');
    setForm({ name: params.get('name') || '', quantity: '', store: 'Fresh Farm', group: selected });
    setMenuId(params.get('menuId'));
    setParams({}, { replace: true });
  }, [params, setParams]);

  const stores = [...new Set([...STORES, ...customStores, ...items.map(item => item.store || 'Other')])];
  const createStore = async name => {
    const cleaned = name.trim().replace(/\s+/g, ' ');
    if (!cleaned || cleaned.length > 60) throw new Error('Invalid store name');
    const selected = isReadOnlyPreview ? cleaned : await addStore(cleaned);
    setCustomStores(previous => [...new Set([...previous, selected])]);
    if (storeDialog === 'filter') setStore(selected);
    else change('store', selected);
    setStoreDialog(null);
    return selected;
  };
  const groups = [...new Set(['General', ...menu.filter(item => item.type === 'salad' && item.name).map(item => item.name), ...items.map(item => item.salad || 'General').filter(name => !/^(drinks?|alcohol drink|non alcoholic drink)$/i.test(name))])];
  const mealFilters = [...new Set(['All', 'General', 'Drinks', ...groups,
    ...items.map(item => item.salad).filter(Boolean)])];
  const nameCounts = new Map();
  items.forEach(item => {
    const name = normalizedName(item.name);
    if (name) nameCounts.set(name, (nameCounts.get(name) || 0) + 1);
  });
  const visible = items.filter(item =>
    (!remainingOnly || !item.checked) &&
    (store === 'All' || (item.store || 'Other') === store) &&
    (group === 'All' || (group === 'Drinks' ? isDrink(item) : (item.salad || 'General') === group)) &&
    String(item.name || '').toLowerCase().includes(search.trim().toLowerCase())
  ).sort((first, second) => {
    if (sort === 'Recently added') return 0;
    const comparison = nameOrder.compare(normalizedName(first.name), normalizedName(second.name));
    return sort === 'Name Z–A' ? -comparison : comparison;
  });
  const change = (field, value) => setForm(previous => ({ ...previous, [field]: value }));
  const add = async event => {
    event.preventDefault();
    if (!form.name.trim() || saving) return;
    setSaving(true);
    setError('');
    try {
      await addShoppingItem({
        name: form.name.trim(), quantity: form.quantity, store: form.store,
        salad: form.group,
        ...(form.group === 'Drinks' ? { shoppingCategory: 'drink', ...(menuId ? { menuItemId: menuId } : {}) } : {})
      });
      setForm(previous => ({ ...previous, name: '', quantity: '' }));
      setMenuId(null);
      setNotice('Item added to shopping list.');
    } catch {
      setError('Could not save the item. Your entry is available to retry.');
    } finally {
      setSaving(false);
    }
  };
  const update = async (id, values) => {
    try {
      const existing = items.find(item => item.id === id);
      await updateShoppingItem(id, {
        ...values,
        ...(values.salad !== existing?.salad ? { shoppingCategory: values.salad === 'Drinks' ? 'drink' : 'general' } : {})
      });
    } catch { setError('Could not update the item.'); }
  };
  const remove = async id => {
    try { await deleteShoppingItem(id); } catch { setError('Could not delete the item.'); }
  };
  const toggle = async (id, checked) => {
    try { await toggleShoppingItem(id, checked); } catch { setError('Could not update the item.'); }
  };
  const checked = items.filter(item => item.checked).length;

  return (
    <div className="shopping-list-page">
      <Header />
      <main className="main-content">
        <div className="shopping-list-container">
          <div className="page-intro shopping-intro">
            <div><p className="shopping-eyebrow">PLAN TOGETHER</p><h1>Shopping list</h1><p className="shopping-subtitle">A shared list for everything you need.</p></div>
            <button type="button" className="shopping-summary" aria-pressed={remainingOnly}
              aria-controls="shopping-results" onClick={() => setRemainingOnly(value => !value)}>
              <strong>{items.length - checked}</strong> <span>left to get</span>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                <path d="M3 4h18l-7 8v6l-4 2v-8z" />
              </svg>
            </button>
          </div>
          <div className="shopping-progress">
            <p>{checked} of {items.length} checked</p>
            <div className="progress-track" role="progressbar" aria-label="Items checked" aria-valuenow={checked} aria-valuemin={0} aria-valuemax={items.length || 1}>
              <span style={{ width: `${items.length ? checked / items.length * 100 : 0}%` }} />
            </div>
          </div>
          <form className="shopping-add-card" onSubmit={add}>
            <h2>Add to shopping list</h2>
            <label>Item<input required value={form.name} onChange={event => change('name', event.target.value)} placeholder="Item name" /></label>
            <div className="shopping-form-pair">
              <label>Quantity<input value={form.quantity} onChange={event => change('quantity', event.target.value)} placeholder="e.g. 2 bottles" /></label>
              <div className="select-field"><span>Store</span><StyledSelect isStore label="Store for new item" value={form.store} options={stores} onChange={value => change('store', value)} onManageStores={() => setStoreDialog('form')} /></div>
            </div>
            <div className="select-field"><span>For</span><StyledSelect label="Meal for new item" value={form.group} options={[...new Set([...groups, 'Drinks', form.group])]} onChange={value => change('group', value)} /></div>
            <button className="primary-action" disabled={saving}>{saving ? 'Saving…' : 'Add item'}</button>
            {notice && <p role="status">{notice} <button type="button" className="text-action" onClick={() => { setGroup(form.group); setStore('All'); setSearch(''); setNotice(''); }}>View group</button></p>}
          </form>
          {error && <p role="alert">{error}</p>}
          <section className="shopping-filters" aria-label="Shopping filters">
            <div className="select-field"><span>Store</span><StyledSelect isStore label="Filter by store" value={store === 'All' ? 'All stores' : store} options={['All stores', ...stores]} onChange={value => {
              const selected = value === 'All stores' ? 'All' : value;
              setStore(selected);
              if (selected !== 'All') change('store', selected);
            }} onManageStores={() => setStoreDialog('filter')} /></div>
            <div className="group-filter"><strong>Group by meal</strong>
              <div className="group-chips">{mealFilters.map(name => <button key={name} type="button" aria-pressed={group === name} className={group === name ? 'selected' : ''} onClick={() => setGroup(name)}>{name}</button>)}</div>
            </div>
            <SearchField value={search} onChange={setSearch} placeholder="Search items" />
          </section>
          <section className="shopping-list-table" id="shopping-results" ref={results} tabIndex={-1} aria-label="Shopping results">
            {remainingOnly && <div className="remaining-filter">
              <span role="status">{visible.length} left to get</span>
              <button type="button" className="text-action" onClick={() => setRemainingOnly(false)}>Show checked items</button>
            </div>}
            <div className="list-heading"><h2>{group === 'All' ? 'Shopping list' : group}</h2>
              <div className="list-view-controls">
                <label><input type="checkbox" checked={groupByMeal} onChange={event => setGroupByMeal(event.target.checked)} /> Group by meal</label>
                <div className="sort-control"><span>Sort</span><StyledSelect label="Sort shopping items" value={sort} options={['Name A–Z', 'Name Z–A', 'Recently added']} onChange={setSort} /></div>
              </div>
            </div>
            {visible.length ? (groupByMeal
              ? [...new Set(visible.map(item => isDrink(item) ? 'Drinks' : item.salad || 'General'))].map(meal => (
                <div key={meal} className="meal-group"><h3>{meal}</h3>
                  {visible.filter(item => (isDrink(item) ? 'Drinks' : item.salad || 'General') === meal).map(item => <EditableShoppingRow key={item.id} item={item} sameNameCount={nameCounts.get(normalizedName(item.name))} groups={[...groups, 'Drinks']} stores={stores} onToggle={toggle} onDelete={remove} onSave={update} />)}
                </div>
              ))
              : visible.map(item => <EditableShoppingRow key={item.id} item={item} sameNameCount={nameCounts.get(normalizedName(item.name))} groups={[...groups, 'Drinks']} stores={stores} onToggle={toggle} onDelete={remove} onSave={update} />)) : <p className="empty-message">{remainingOnly && items.length > 0 && checked === items.length ? 'Everything is checked off!' : 'No items match these filters.'}</p>}
          </section>
        </div>
      </main>
      {storeDialog && <AddStoreDialog stores={stores} customStores={customStores} onAdded={createStore}
        onCancel={() => setStoreDialog(null)} isPreview={isReadOnlyPreview} />}
      <BottomNav />
    </div>
  );
};

export default ShoppingList;
