import { useEffect, useRef, useState } from 'react';
import './AddStoreDialog.css';

const AddStoreDialog = ({ stores, customStores, onAdded, onCancel, isPreview }) => {
  const dialogRef = useRef(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => { if (dialog?.open) dialog.close(); };
  }, []);

  const submit = async event => {
    event.preventDefault();
    const cleaned = name.trim().replace(/\s+/g, ' ');
    if (!cleaned || cleaned.length > 40 || cleaned.includes('/') || cleaned === '.' || cleaned === '..') {
      setError('Enter a valid store name of up to 40 characters.');
      return;
    }
    if (stores.some(store => store.toLocaleLowerCase() === cleaned.toLocaleLowerCase())) {
      setError('That store is already in the list.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onAdded(cleaned);
    } catch {
      setError('Could not add this store. Please try again.');
      setSaving(false);
    }
  };

  return <dialog ref={dialogRef} className="add-store-dialog" aria-labelledby="add-store-title"
    onCancel={event => { event.preventDefault(); if (!saving) onCancel(); }}>
    <form onSubmit={submit}>
      <div className="add-store-icon" aria-hidden="true">🏬</div>
      <h2 id="add-store-title">Manage stores</h2>
      <p>{isPreview ? 'Local preview. Changes last until refresh.' : 'New stores are shared with everyone using this shopping list.'}</p>
      <section className="custom-store-list" aria-label="Custom stores">
        <h3>Your custom stores</h3>
        {customStores.length ? <ul>{customStores.map(store => <li key={store}>{store}</li>)}</ul>
          : <p className="custom-store-empty">No custom stores yet.</p>}
      </section>
      <h3 className="add-store-form-heading">Add another store</h3>
      <label htmlFor="new-store-name">Store name</label>
      <input id="new-store-name" value={name} onChange={event => { setName(event.target.value); setError(''); }}
        maxLength={40} autoFocus placeholder="e.g., Trader Joe’s" disabled={saving} />
      {error && <p className="add-store-error" role="alert">{error}</p>}
      <div className="add-store-actions">
        <button type="button" className="add-store-cancel" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="add-store-submit" disabled={saving || !name.trim()}>{saving ? 'Saving…' : 'Add store'}</button>
      </div>
    </form>
  </dialog>;
};

export default AddStoreDialog;
