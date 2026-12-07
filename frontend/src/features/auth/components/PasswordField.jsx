import { useState } from 'react';
import { IconEye } from '../../../shared/ui/Icons.jsx';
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
  shake = false,
  shakeVariant = 'a',
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`field-control password-control ${error ? 'has-error' : ''} ${shake ? `field-shake-${shakeVariant}` : ''}`}>
      <label htmlFor={id}>
        <span>{label}</span>
      </label>
      <div className="password-input-wrap">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          disabled={disabled}
          required={required}
          autoFocus={autoFocus}
          aria-invalid={error}
          aria-describedby={helperText ? `${id}-hint` : undefined}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-pressed={visible}
        >
          <IconEye open={visible} size={17} />
        </button>
      </div>
      {helperText && <small id={`${id}-hint`}>{helperText}</small>}
    </div>
  );
}
