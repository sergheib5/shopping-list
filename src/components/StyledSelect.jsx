import { useEffect, useId, useRef, useState } from 'react';
import './StyledSelect.css';

const StyledSelect = ({ label, value, options, onChange, isStore = false, onManageStores }) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const container = useRef(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = event => {
      if (!container.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  const show = () => {
    setActive(Math.max(0, options.indexOf(value)));
    setOpen(true);
  };
  const choose = option => {
    onChange(option);
    setOpen(false);
  };
  const chooseActive = () => {
    if (onManageStores && active === options.length) {
      setOpen(false);
      onManageStores();
    } else choose(options[active]);
  };
  const handleKey = event => {
    if (event.key === 'Escape') {
      setOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) show();
      else {
        const count = options.length + (onManageStores ? 1 : 0);
        setActive(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + count) % count);
      }
    } else if (open && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      chooseActive();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (open) {
      const option = document.getElementById(`${listId}-${active}`);
      const list = option?.parentElement;
      if (list && option) {
        if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
        if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
          list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
        }
      }
    }
  }, [active, listId, open]);

  return (
    <div className="styled-select" ref={container}>
      <button type="button" role="combobox" aria-label={label} aria-expanded={open}
        aria-controls={listId} aria-haspopup="listbox"
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        className="styled-select-trigger" data-store={isStore ? value : undefined} onKeyDown={handleKey}
        onClick={() => open ? setOpen(false) : show()}>
        <span>{value}</span><span className="select-chevron" aria-hidden="true" />
      </button>
      {open && <div className="styled-select-popover">
        <div id={listId} role="listbox" aria-label={label} className="styled-select-options">
        {options.map((option, index) => <div key={option} id={`${listId}-${index}`}
          role="option" aria-selected={option === value} data-store={isStore ? option : undefined}
          className={index === active ? 'active' : ''}
          onPointerMove={() => setActive(index)}
          onMouseDown={event => event.preventDefault()}
          onClick={() => choose(option)}>
          <span className="select-check" aria-hidden="true">{option === value ? '✓' : ''}</span>{option}
        </div>)}
        </div>
        {onManageStores && <button type="button" className={`manage-stores-action ${active === options.length ? 'active' : ''}`}
          id={`${listId}-${options.length}`} tabIndex={-1}
          onMouseDown={event => event.preventDefault()}
          onPointerMove={() => setActive(options.length)}
          onClick={() => { setOpen(false); onManageStores(); }}>＋ Manage stores</button>}
      </div>}
    </div>
  );
};

export default StyledSelect;
