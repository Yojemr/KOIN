import { useCallback, useRef, useState } from 'react';
import { AnchoredPopover } from './AnchoredPopover.jsx';
export function SelectField({
  label,
  value,
  options,
  onChange,
  required = false,
  className = '',
  variant = 'sheet',
  showLabel = true,
  autoFocus = false,
  menuClassName = '',
  menuPlacement = 'overlay',
  minMenuWidth = 0,
  boundarySelector,
}) {
  const anchorRef = useRef(null);
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const selected = options.find((option) => String(option.value) === String(value));
  return (
    <label ref={anchorRef} className={`select-field select-field--${variant} ${variant === 'sheet' ? 'sheet-field' : variant === 'control' ? 'field-control' : ''} ${className}`}>
      {showLabel && <span>{label}</span>}
      <button
        ref={triggerRef}
        type="button"
        autoFocus={autoFocus}
        className="select-field__trigger"
        aria-label={showLabel ? undefined : label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-required={required || undefined}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close();
          if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>{selected?.label ?? options[0]?.label ?? 'Seleccionar'}</span>
        <svg className="select-field__chevron" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>
      <AnchoredPopover
        open={open}
        anchorRef={anchorRef}
        className={`themed-popover select-field__menu ${menuClassName}`.trim()}
        minWidth={minMenuWidth}
        placement={menuPlacement}
        boundarySelector={boundarySelector}
        onOutsidePointer={close}
      >
        <div role="listbox" aria-label={label}>
          {options.map((option) => {
            const isSelected = String(option.value) === String(value);
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={option.disabled}
                className={`themed-popover__option ${isSelected ? 'is-selected' : ''}`}
                onClick={() => {
                  onChange(option.value);
                  close();
                  triggerRef.current?.focus();
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </AnchoredPopover>
    </label>
  );
}
