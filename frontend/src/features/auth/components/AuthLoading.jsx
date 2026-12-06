export function AuthLoading({ label = 'Comprobando tu sesión…' }) {
  return <div className="auth-loading" role="status" aria-live="polite"><span className="spinner" /><p>{label}</p></div>;
}
