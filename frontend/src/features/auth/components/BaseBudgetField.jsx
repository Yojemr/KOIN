export function BaseBudgetField({
  id,
  label = 'Presupuesto base (opcional)',
  value,
  onChange,
  error = false,
  helperText = 'Monto de referencia mensual. Hasta 4 decimales.',
  disabled = false,
}) {
  return <div className="base-budget-field"><label className={`field-control ${error ? 'has-error' : ''}`} htmlFor={id}><span>{label}</span><input id={id} name={id} type="text" inputMode="decimal" autoComplete="off" value={value} onChange={(event) => onChange(event)} disabled={disabled} aria-invalid={error} aria-describedby={`${id}-hint`} /></label><small id={`${id}-hint`} className="field-help">{helperText}</small></div>;
}
