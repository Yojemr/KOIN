import { useId } from 'react';
import { TextField } from '@mui/material';
import { CURRENCIES } from '../auth.constants.js';

/**
 * Código ISO 4217 de tres letras.
 *
 * Se ofrecen monedas frecuentes como sugerencia, pero el campo admite
 * cualquier código válido para no limitar al usuario.
 */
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
  const listId = useId();

  return (
    <>
      <TextField
        id={id}
        name={id}
        label={label}
        value={value}
        onChange={(event) => onChange(event.target.value.toUpperCase())}
        error={error}
        helperText={helperText}
        disabled={disabled}
        required={required}
        fullWidth
        autoComplete="off"
        spellCheck={false}
        slotProps={{
          htmlInput: {
            list: listId,
            maxLength: 3,
            style: { textTransform: 'uppercase' },
          },
        }}
      />
      <datalist id={listId}>
        {CURRENCIES.map(({ code, name }) => (
          <option key={code} value={code}>{name}</option>
        ))}
      </datalist>
    </>
  );
}
