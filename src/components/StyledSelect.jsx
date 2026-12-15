import { useEffect, useId, useRef, useState } from 'react';
import './StyledSelect.css';

const StyledSelect = ({ label, value, options, onChange, isStore = false }) => {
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
  const handleKey = event => {
    if (event.key === 'Escape') {
      setOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) show();
      else setActive(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    } else if (open && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      choose(options[active]);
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
      {open && <div id={listId} role="listbox" aria-label={label} className="styled-select-options">
        {options.map((option, index) => <div key={option} id={`${listId}-${index}`}
          role="option" aria-selected={option === value} data-store={isStore ? option : undefined}
          className={index === active ? 'active' : ''}
          onPointerMove={() => setActive(index)}
          onMouseDown={event => event.preventDefault()}
          onClick={() => choose(option)}>
          <span className="select-check" aria-hidden="true">{option === value ? '✓' : ''}</span>{option}
        </div>)}
      </div>}
    </div>
  );
};

export default StyledSelect;
