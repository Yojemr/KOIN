import { TextField } from '@mui/material';

/**
 * Presupuesto base opcional. Se envía como cadena decimal para conservar la
 * precisión; vacío significa "sin presupuesto base" (null en la API).
 */
export function BaseBudgetField({
  id,
  label = 'Presupuesto base (opcional)',
  value,
  onChange,
  error = false,
  helperText = 'Monto de referencia mensual. Hasta 4 decimales.',
  disabled = false,
}) {
  return (
    <TextField
      id={id}
      name={id}
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      error={error}
      helperText={helperText}
      disabled={disabled}
      fullWidth
      autoComplete="off"
      slotProps={{
        htmlInput: {
          inputMode: 'decimal',
          autoComplete: 'off',
        },
      }}
    />
  );
}
