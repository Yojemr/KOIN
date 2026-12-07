import { useState } from 'react';
import { useAuth } from '../AuthContext.jsx';
import { DEFAULT_CURRENCY } from '../auth.constants.js';
import { validateRegisterForm } from '../auth.validation.js';
import { FormAlert } from './FormAlert.jsx';
import { PasswordField } from './PasswordField.jsx';
const EMPTY_FORM = { name: '', email: '', currency: DEFAULT_CURRENCY, baseBudget: '', password: '', passwordConfirm: '' };
export function RegisterForm({ onShowLogin }) {
  const { register, pending, error, clearError } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [errorAttempt, setErrorAttempt] = useState(0);
  const shakeClass = `field-shake-${errorAttempt % 2 === 0 ? 'a' : 'b'}`;
  function updateField(field) {
    return (event) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [field]: value }));
      setErrors((current) => { if (!current[field]) return current; const next = { ...current }; delete next[field]; return next; });
      clearError();
    };
  }
  async function handleSubmit(event) {
    event.preventDefault();
    const result = validateRegisterForm(form);
    setErrors(result.errors);
    if (!result.valid) {
      setErrorAttempt((attempt) => attempt + 1);
      return;
    }
    const registered = await register(result.values);
    if (!registered) setErrorAttempt((attempt) => attempt + 1);
  }
  return <form className="auth-form" onSubmit={handleSubmit} noValidate>
    <FormAlert onClose={clearError}>{error}</FormAlert>
    <label className={`field-control ${errors.name ? `has-error ${shakeClass}` : error ? shakeClass : ''}`} htmlFor="register-name"><span>Nombre</span><input id="register-name" name="name" value={form.name} onChange={updateField('name')} autoComplete="name" autoFocus required aria-invalid={Boolean(errors.name)} />{errors.name && <small>{errors.name}</small>}</label>
    <label className={`field-control ${errors.email ? `has-error ${shakeClass}` : error ? shakeClass : ''}`} htmlFor="register-email"><span>Correo electrónico</span><input id="register-email" name="email" type="email" value={form.email} onChange={updateField('email')} autoComplete="email" required aria-invalid={Boolean(errors.email)} />{errors.email && <small>{errors.email}</small>}</label>
    <PasswordField id="register-password" label="Contraseña" value={form.password} onChange={updateField('password')} autoComplete="new-password" error={Boolean(errors.password)} helperText={errors.password} disabled={pending} shake={Boolean(errors.password || error)} shakeVariant={errorAttempt % 2 === 0 ? 'a' : 'b'} />
    <PasswordField id="register-password-confirm" label="Repite la contraseña" value={form.passwordConfirm} onChange={updateField('passwordConfirm')} autoComplete="new-password" error={Boolean(errors.passwordConfirm)} helperText={errors.passwordConfirm} disabled={pending} shake={Boolean(errors.passwordConfirm)} shakeVariant={errorAttempt % 2 === 0 ? 'a' : 'b'} />
    <button className="btn btn-primary btn-block auth-submit" type="submit" disabled={pending} aria-busy={pending}>{pending ? 'Creando cuenta…' : 'Crear cuenta'}</button>
    <p className="auth-switch">¿Ya tienes cuenta? <button type="button" className="auth-inline-link" onClick={onShowLogin}>Iniciar sesión</button></p>
  </form>;
}
