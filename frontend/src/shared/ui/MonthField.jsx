import { useCallback, useRef, useState } from 'react';
import { AnchoredPopover } from './AnchoredPopover.jsx';
const MONTH_LABELS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const MONTH_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
export function MonthField({ label = 'Mes', value, onChange, required = false, placement = 'overlay' }) {
  const anchorRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(() => Number(value?.slice(0, 4)) || new Date().getFullYear());
  const close = useCallback(() => setOpen(false), []);
  const selectedMonth = value?.slice(5, 7);
  const currentValue = value ? `${MONTH_SHORT[Number(selectedMonth) - 1]} ${value.slice(0, 4)}` : 'Elegir mes';
  return (
    <label className="sheet-field month-field">
      <span>{label}</span>
      <button
        ref={anchorRef}
        type="button"
        className="date-field__trigger"
        aria-label={`${label}, ${currentValue}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-required={required || undefined}
        onClick={() => {
          if (!open) setYear(Number(value?.slice(0, 4)) || new Date().getFullYear());
          setOpen((current) => !current);
        }}
        onKeyDown={(event) => event.key === 'Escape' && close()}
      >
        <span>{currentValue}</span>
        <svg className="select-field__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
      </button>
      <AnchoredPopover
        open={open}
        anchorRef={anchorRef}
        className="themed-popover month-popover"
        minWidth={300}
        placement={placement}
        boundarySelector=".budget-inspector"
        onOutsidePointer={close}
      >
        <div className="calendar-popover__header">
          <strong>{year}</strong>
          <div>
            <button type="button" aria-label="Año anterior" onClick={() => setYear((current) => current - 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
            </button>
            <button type="button" aria-label="Año siguiente" onClick={() => setYear((current) => current + 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>
            </button>
          </div>
        </div>
        <div className="month-popover__grid" role="listbox" aria-label={'Meses de ' + year}>
          {MONTH_LABELS.map((month, index) => {
            const monthValue = `${year}-${String(index + 1).padStart(2, '0')}`;
            const selected = value === monthValue;
            return (
              <button
                key={monthValue}
                type="button"
                role="option"
                aria-selected={selected}
                className={`month-popover__option ${selected ? 'is-selected' : ''}`}
                onClick={() => {
                  onChange(monthValue);
                  close();
                }}
              >
                {month}
              </button>
            );
          })}
        </div>
      </AnchoredPopover>
    </label>
  );
}
