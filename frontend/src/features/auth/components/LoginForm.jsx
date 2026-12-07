import { useState } from 'react';
import { useAuth } from '../AuthContext.jsx';
import { validateLoginForm } from '../auth.validation.js';
import { FormAlert } from './FormAlert.jsx';
import { PasswordField } from './PasswordField.jsx';
export function LoginForm({ onShowRegister, onRecover }) {
  const { login, pending, error, notice, clearError, clearNotice } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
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
    const result = validateLoginForm(form);
    setErrors(result.errors);
    if (!result.valid) {
      setErrorAttempt((attempt) => attempt + 1);
      return;
    }
    const signedIn = await login(result.values);
    if (!signedIn) setErrorAttempt((attempt) => attempt + 1);
  }
  return <form className="auth-form" onSubmit={handleSubmit} noValidate>
    <FormAlert severity="success" onClose={clearNotice}>{notice}</FormAlert><FormAlert onClose={clearError}>{error}</FormAlert>
    <label className={`field-control ${errors.email ? `has-error ${shakeClass}` : error ? shakeClass : ''}`} htmlFor="login-email"><span>Correo electrónico</span><input id="login-email" name="email" type="email" value={form.email} onChange={updateField('email')} autoComplete="email" autoFocus required aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'login-email-hint' : undefined} />{errors.email && <small id="login-email-hint">{errors.email}</small>}</label>
    <PasswordField id="login-password" label="Contraseña" value={form.password} onChange={updateField('password')} autoComplete="current-password" error={Boolean(errors.password)} helperText={errors.password} shake={Boolean(errors.password || error)} shakeVariant={errorAttempt % 2 === 0 ? 'a' : 'b'} />
    <button className="btn btn-primary btn-block auth-submit" type="submit" disabled={pending} aria-busy={pending}>{pending ? 'Entrando…' : 'Iniciar sesión'}</button>
    <button type="button" className="auth__forgot-btn" onClick={onRecover}>Olvidé mi contraseña</button>
    <p className="auth-switch">¿No tienes cuenta? <button type="button" className="auth-inline-link" onClick={onShowRegister}>Crear cuenta</button></p>
  </form>;
}
