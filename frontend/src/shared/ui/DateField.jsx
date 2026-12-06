import { useCallback, useMemo, useRef, useState } from 'react';
import { AnchoredPopover } from './AnchoredPopover.jsx';
import { MsIcon } from './Icons.jsx';
const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const pad = (value) => String(value).padStart(2, '0');
const toISO = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const fromISO = (value) => {
  const [year, month, day] = (value || '').split('-').map(Number);
  return year && month && day ? new Date(year, month - 1, day, 12) : new Date();
};
export function DateField({
  label = 'Fecha',
  value,
  onChange,
  required = false,
  variant = 'sheet',
  clearable = false,
  placeholder = 'Elegir fecha',
}) {
  const anchorRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = fromISO(value);
    return new Date(date.getFullYear(), date.getMonth(), 1, 12);
  });
  const close = useCallback(() => setOpen(false), []);
  const selectedDate = fromISO(value);
  const monthLabel = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(visibleMonth);
  const calendarDays = useMemo(() => {
    const first = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1, 12);
    const mondayOffset = (first.getDay() + 6) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - mondayOffset);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [visibleMonth]);
  const shiftMonth = (amount) => setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1, 12));
  const selectDate = (date) => {
    onChange(toISO(date));
    close();
  };
  const formattedDate = value
    ? new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: '2-digit' })
      .format(selectedDate)
      .replace('.', '')
    : placeholder;
  return (
    <label ref={anchorRef} className={`date-field date-field--${variant} ${variant === 'sheet' ? 'sheet-field' : variant === 'control' ? 'field-control' : ''}`}>
      {label && <span>{label}</span>}
      <button
        type="button"
        className="date-field__trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-required={required || undefined}
        onClick={() => {
          if (!open) {
            const date = fromISO(value);
            setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1, 12));
          }
          setOpen((current) => !current);
        }}
        onKeyDown={(event) => event.key === 'Escape' && close()}
      >
        <span>{value ? formattedDate.charAt(0) + formattedDate.slice(1).replace(/\b[a-záéíóúñ]/, (letter) => letter.toLocaleUpperCase('es-CO')) : placeholder}</span>
        <MsIcon name="calendar_month" size={18} />
      </button>
      <AnchoredPopover
        open={open}
        anchorRef={anchorRef}
        className="themed-popover calendar-popover"
        minWidth={min(400, typeof window === 'undefined' ? 400 : window.innerWidth - 28)}
        placement="overlay"
        boundarySelector="[role='dialog']"
        onOutsidePointer={close}
      >
        <div className="calendar-popover__header">
          <strong>{monthLabel.charAt(0).toLocaleUpperCase('es-CO') + monthLabel.slice(1)}</strong>
          <div>
            <button type="button" aria-label="Mes anterior" onClick={() => shiftMonth(-1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
            </button>
            <button type="button" aria-label="Mes siguiente" onClick={() => shiftMonth(1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>
            </button>
          </div>
        </div>
        <div className="calendar-popover__grid" role="grid" aria-label={monthLabel}>
          {WEEKDAYS.map((day) => <span key={day} className="calendar-popover__weekday" role="columnheader">{day}</span>)}
          {calendarDays.map((date) => {
            const iso = toISO(date);
            const isCurrentMonth = date.getMonth() === visibleMonth.getMonth();
            const isSelected = iso === value;
            const isToday = iso === toISO(new Date());
            return (
              <button
                key={iso}
                type="button"
                role="gridcell"
                aria-label={new Intl.DateTimeFormat('es-CO', { dateStyle: 'full' }).format(date)}
                aria-pressed={isSelected}
                className={`calendar-popover__day ${isCurrentMonth ? '' : 'is-outside'} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}`}
                onClick={() => selectDate(date)}
              >
                {date.getDate()}
              </button>
            );
          })}
        </div>
        {clearable && value && (
          <button
            type="button"
            className="calendar-popover__clear"
            onClick={() => {
              onChange('');
              close();
            }}
          >
            Limpiar fecha
          </button>
        )}
      </AnchoredPopover>
    </label>
  );
}
function min(a, b) {
  return Math.max(240, Math.min(a, b));
}
