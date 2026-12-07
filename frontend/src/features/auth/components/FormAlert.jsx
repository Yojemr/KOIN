export function FormAlert({ severity = 'error', children, onClose }) {
  if (!children) return null;
  return <div className={`form-alert form-alert--${severity}`} role={severity === 'error' ? 'alert' : 'status'}>{children}{onClose && <button type="button" onClick={onClose} aria-label="Cerrar aviso">×</button>}</div>;
}
