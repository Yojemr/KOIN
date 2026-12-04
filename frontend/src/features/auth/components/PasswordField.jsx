import { useState } from 'react';
import { InputAdornment, TextField } from '@mui/material';

/**
 * Campo de contraseña con control para mostrarla u ocultarla.
 * No usa iconos para no añadir dependencias al proyecto.
 */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  error = false,
  helperText,
  disabled = false,
  required = true,
  autoFocus = false,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      id={id}
      name={id}
      label={label}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      autoComplete={autoComplete}
      error={error}
      helperText={helperText}
      disabled={disabled}
      required={required}
      autoFocus={autoFocus}
      fullWidth
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <button
                type="button"
                className="koin-auth__reveal"
                onClick={() => setVisible((current) => !current)}
                aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                aria-pressed={visible}
                tabIndex={0}
              >
                {visible ? 'Ocultar' : 'Mostrar'}
              </button>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
