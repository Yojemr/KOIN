import { useState } from 'react';
import { AuthShell } from '../components/AuthShell.jsx';

export function RecoverPage({ onBack, onShowLogin }) {
  const [email, setEmail] = useState('');
  return <AuthShell className="auth-recovery-screen" title="Recuperar contraseña" subtitle="Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña." onBack={onBack}>
    <form className="auth-form" onSubmit={(event) => event.preventDefault()}>
      <label className="field-control" htmlFor="recover-email"><span>Correo</span><input id="recover-email" name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
      <button type="submit" className="btn auth__submit-btn" disabled>Enviar enlace</button>
    </form>
    <p className="auth-switch">¿Recordaste tu contraseña? <button type="button" className="auth-inline-link" onClick={onShowLogin}>Iniciar sesión</button></p>
  </AuthShell>;
}
