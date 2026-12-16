import { useState, useRef, useEffect } from 'react';
import { STORES, AUTO_SAVE_DEBOUNCE_MS, CLICK_OUTSIDE_DELAY_MS } from '../utils/constants';
import useSalads from '../hooks/useSalads';
import './EditableShoppingRow.css';

const EditableShoppingRow = ({ item, onToggle, onDelete, onSave, groups, stores = STORES, sameNameCount }) => {
  const menuSalads = useSalads(groups !== undefined);
  const salads = [...new Set([...(groups ?? menuSalads), item.salad].filter(name => name && name !== 'General'))];
  const [isEditing, setIsEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [editData, setEditData] = useState({
    name: item.name || '',
    store: item.store || 'Fresh Farm',
    salad: item.salad || 'General',
    quantity: item.quantity || '',
    notes: item.notes || ''
  });
  const nameInputRef = useRef(null);
  const rowRef = useRef(null);
  const editDataRef = useRef(editData);
  const saveTimeoutRef = useRef(null);

  // Keep ref in sync with state
  useEffect(() => {
    editDataRef.current = editData;
  }, [editData]);

  // Sync editData when item changes (when not editing)
  useEffect(() => {
    if (!isEditing) {
      setEditData({
        name: item.name || '',
        store: item.store || 'Fresh Farm',
        salad: item.salad || 'General',
        quantity: item.quantity || '',
        notes: item.notes || ''
      });
    }
  }, [item, isEditing]);

  useEffect(() => {
    if (isEditing && nameInputRef.current) {
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [isEditing]);

  const handleToggle = (e) => {
    e.stopPropagation();
    onToggle(item.id, e.target.checked);
  };

  const handleRowClick = () => {
    if (!isEditing) {
      setIsEditing(true);
      setEditData({
        name: item.name || '',
        store: item.store || 'Fresh Farm',
        salad: item.salad || 'General',
        quantity: item.quantity || '',
        notes: item.notes || ''
      });
    }
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    setConfirmingDelete(true);
  };

  const handleChange = (field, value) => {
    const newEditData = {
      ...editData,
      [field]: value
    };
    setEditData(newEditData);
    
    // Auto-save with debounce
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(async () => {
      await onSave(item.id, newEditData);
    }, AUTO_SAVE_DEBOUNCE_MS);
  };

  const handleBlur = async () => {
    // Clear any pending save and save immediately
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    // Use ref to get latest state
    await onSave(item.id, editDataRef.current);
  };

  const handleCancel = () => {
    // Clear any pending saves
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    setEditData({
      name: item.name || '',
      store: item.store || 'Fresh Farm',
      salad: item.salad || 'General',
      quantity: item.quantity || '',
      notes: item.notes || ''
    });
    setIsEditing(false);
  };

  // Handle click outside to cancel editing
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isEditing && rowRef.current && !rowRef.current.contains(event.target)) {
        handleCancel();
      }
    };

    if (isEditing) {
      // Use a small timeout to avoid canceling when clicking to focus an input
      const timeoutId = setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
      }, CLICK_OUTSIDE_DELAY_MS);

      return () => {
        clearTimeout(timeoutId);
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isEditing]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      handleCancel();
    }
  };

  if (confirmingDelete) {
    return (
      <div className="inline-delete-confirm" role="group" aria-label="Confirm item deletion">
        <span>Delete {item.name || 'this item'}?</span>
        <button type="button" onClick={() => setConfirmingDelete(false)}>Cancel</button>
        <button type="button" className="inline-delete-submit" onClick={async () => {
          await onDelete(item.id);
          setConfirmingDelete(false);
        }}>Delete</button>
      </div>
    );
  }

  if (isEditing) {
    return (
      <div 
        ref={rowRef}
        className="shopping-item-row editing" 
        onClick={(e) => e.stopPropagation()}
      >
        <div className="col-checkbox">
          <input
            type="checkbox"
            checked={item.checked || false}
            onChange={handleToggle}
            className="item-checkbox"
            disabled
          />
        </div>
        <div className="col-item">
          <input
            ref={nameInputRef}
            type="text"
            value={editData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="inline-input"
          />
        </div>
        <div className="col-store">
          <select
            value={editData.store}
            onChange={(e) => handleChange('store', e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="inline-select"
          >
            {stores.map(store => (
              <option key={store} value={store}>{store}</option>
            ))}
          </select>
        </div>
        <div className="col-salad">
          <select
            value={editData.salad}
            onChange={(e) => handleChange('salad', e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="inline-select"
          >
            <option value="General">General</option>
            {salads.map(salad => (
              <option key={salad} value={salad}>{salad}</option>
            ))}
          </select>
        </div>
        <div className="col-quantity">
          <input
            type="text"
            value={editData.quantity}
            onChange={(e) => handleChange('quantity', e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="inline-input"
          />
        </div>
        <div className="col-notes">
          <input
            type="text"
            value={editData.notes}
            onChange={(e) => handleChange('notes', e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="inline-input"
          />
        </div>
        <div className="col-actions">
          <button
            className="cancel-button"
            onClick={handleDelete}
            aria-label="Delete item"
            title="Delete item"
          >
            ×
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={rowRef}
      className={`shopping-item-row ${item.checked ? 'checked' : ''}`}
      onClick={handleRowClick}
    >
      <div className="col-checkbox" onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          checked={item.checked || false}
          onChange={handleToggle}
          className="item-checkbox"
        />
      </div>
      <div className="col-item">
        <span className={item.checked ? 'strikethrough' : ''}>
          {item.name || 'Unnamed Item'}
        </span>
      </div>
      <div className="row-metadata">
        <span className="store-badge" data-store={item.store || 'Other'}>{item.store || 'Other'}</span>
        <span className="salad-badge" data-group={String(item.salad || 'General').toLowerCase()}>
          {item.salad || 'General'}
        </span>
        {sameNameCount > 1 && <span className="same-name-badge">{sameNameCount} with this name</span>}
      </div>
      <div className="col-quantity">
        <span>{item.quantity || '-'}</span>
      </div>
      <div className="col-notes">
        <span className="notes-text">{item.notes || ''}</span>
      </div>
      <div className="col-actions" onClick={(e) => e.stopPropagation()}>
        <button
          className="cancel-button"
          onClick={handleDelete}
          aria-label="Delete item"
          title="Delete item"
        >
          ×
        </button>
      </div>
    </div>
  );
};

export default EditableShoppingRow;
