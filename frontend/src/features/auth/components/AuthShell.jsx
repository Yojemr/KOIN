import { BrandMark } from '../../../shared/ui/Icons.jsx';
import '../auth.css';
import '../auth-original.css';
import './auth-original-overrides.css';

export function AuthShell({ title, subtitle, children, footer, maxWidth = 460, onBack, className = '' }) {
  return <main className={`reactapp-auth ${className}`.trim()}>
    <section className="auth-container" aria-label="Autenticación">
      <div className="auth__ambient" aria-hidden="true" />
      <button type="button" className="auth__close-btn" onClick={onBack} aria-label="Volver"><span className="material-symbols-outlined" aria-hidden="true">close</span></button>
      <div className="auth__card" style={{ maxWidth }}>
        <a className="auth-brand" href="/" aria-label="KOIN, inicio"><BrandMark/><span>KOIN</span></a>
        <h1 className="auth__title" id="auth-dialog-title">{title}</h1>
        {subtitle && <p className="auth__subtitle">{subtitle}</p>}
        {children}
        <p className="auth__footer-note">{footer || 'Tus datos financieros son privados y están protegidos.'}</p>
      </div>
    </section>
  </main>;
}
