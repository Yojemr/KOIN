import { useCallback, useMemo, useRef, useState } from 'react';
import { CURRENCIES } from '../auth.constants.js';
import { AnchoredPopover } from '../../../shared/ui/AnchoredPopover.jsx';
export function CurrencyField({
  id,
  label = 'Moneda',
  value,
  onChange,
  error = false,
  helperText = 'Código ISO 4217 de tres letras.',
  disabled = false,
  required = true,
}) {
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const suggestions = useMemo(() => {
    const query = value.trim().toLowerCase();
    return CURRENCIES.filter(({ code, name }) => !query || code.toLowerCase().includes(query) || name.toLowerCase().includes(query));
  }, [value]);
  return (
    <div className="currency-field">
      <label className={`field-control ${error ? 'has-error' : ''}`} htmlFor={id}>
        <span>{label}</span>
        <input
          ref={inputRef}
          id={id}
          name={id}
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            onChange(event.target.value.toUpperCase());
            setOpen(true);
          }}
          onKeyDown={(event) => event.key === 'Escape' && close()}
          disabled={disabled}
          required={required}
          autoComplete="off"
          spellCheck="false"
          maxLength="3"
          aria-invalid={error}
          aria-describedby={`${id}-hint`}
          aria-haspopup="listbox"
          aria-expanded={open}
        />
      </label>
      <AnchoredPopover
        open={open && !disabled && suggestions.length > 0}
        anchorRef={inputRef}
        className="themed-popover currency-field__menu"
        onOutsidePointer={close}
      >
        <div role="listbox" aria-label="Monedas disponibles">
          {suggestions.map(({ code, name }) => (
            <button
              key={code}
              type="button"
              role="option"
              aria-selected={value === code}
              className={`themed-popover__option ${value === code ? 'is-selected' : ''}`}
              onClick={() => {
                onChange(code);
                close();
                inputRef.current?.focus();
              }}
            >
              <span>{code}</span><small>{name}</small>
            </button>
          ))}
        </div>
      </AnchoredPopover>
      <small id={`${id}-hint`} className="field-help">{helperText}</small>
    </div>
  );
}
