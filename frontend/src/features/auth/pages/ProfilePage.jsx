import { useState } from 'react';
import { formatMoney } from '../../../shared/api/finance.service.js';
import {
  IconClose,
  IconGrid,
  IconLogout,
  IconShield,
  IconUser,
} from '../../../shared/ui/Icons.jsx';
import { ModalPortal } from '../../../shared/ui/ModalPortal.jsx';
import NoiseBlobs from '../../dashboard/NoiseBlobs.jsx';
import { useAuth } from '../AuthContext.jsx';
import { AuthLoading } from '../components/AuthLoading.jsx';
import { AuthShell } from '../components/AuthShell.jsx';
import { DeleteAccountDialog } from '../components/DeleteAccountDialog.jsx';
import { FormAlert } from '../components/FormAlert.jsx';
import { ProfileForm } from '../components/ProfileForm.jsx';
import '../auth.css';
function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('es', { dateStyle: 'long' }).format(date);
}
function budgetLabel(value, currency) {
  if (value === null || value === undefined || value === '') return 'Sin presupuesto base';
  return formatMoney(value, currency);
}
export function SettingsView({ onClose, darkMode, onToggleTheme }) {
  const { status, user, notice, error, pending, logout, deleteAccount, clearNotice, clearError } = useAuth();
  const [tab, setTab] = useState('account');
  const [deleteOpen, setDeleteOpen] = useState(false);
  if (status === 'loading') return <AuthLoading label="Cargando tu perfil…" />;
  if (!user) {
    return (
      <div className="settings-modal-card">
        <p style={{ padding: '24px', margin: 0 }}>No encontramos los datos de tu perfil.</p>
      </div>
    );
  }
  async function handleDelete() {
    const deleted = await deleteAccount();
    if (deleted) {
      setDeleteOpen(false);
      if (onClose) onClose();
    }
  }
  return (
    <div className="settings-modal-card">
      <header className="settings-modal-header">
        <button type="button" className="circle-btn circle-btn--soft" aria-label="Cerrar configuración" onClick={onClose}>
          <IconClose size={16} />
        </button>
        <h1>Configuración</h1>
      </header>
      <button type="button" className="settings-modal-close" aria-label="Cerrar configuración" onClick={onClose}>
        <IconClose size={16} />
      </button>
      <aside className="settings-nav settings-nav--tabs" aria-label="Secciones de configuración">
        <button
          type="button"
          className={`settings-nav__item ${tab === 'account' ? 'is-active' : ''}`}
          onClick={() => setTab('account')}
        >
          <IconUser size={16} />
          <span>Cuenta</span>
        </button>
        <button
          type="button"
          className={`settings-nav__item ${tab === 'general' ? 'is-active' : ''}`}
          onClick={() => setTab('general')}
        >
          <IconGrid size={16} />
          <span>General</span>
        </button>
        <button
          type="button"
          className={`settings-nav__item ${tab === 'security' ? 'is-active' : ''}`}
          onClick={() => setTab('security')}
        >
          <IconShield size={16} />
          <span>Seguridad</span>
        </button>
      </aside>
      <div className={`settings-surface ${tab === 'account' ? 'frosted-hero-surface' : 'settings-surface--plain'}`}>
        {tab === 'account' && (
          <NoiseBlobs
            className="settings-surface__noise"
            color1="var(--koin-hero-blob-1)"
            color2="var(--koin-hero-blob-2)"
            noiseVariant={darkMode ? 'dark' : 'light'}
            noiseOpacity={0.32}
            scale={0.9}
            blur={0}
          />
        )}
        <FormAlert severity="success" onClose={clearNotice}>
          {notice}
        </FormAlert>
        <FormAlert onClose={clearError}>{error}</FormAlert>
        {tab === 'account' && (
          <div className="settings-account-pane">
            <div className="settings-account-info">
              <div className="settings-field-preview">
                <span>Correo</span>
                <p>{user.email}</p>
              </div>
              <div className="settings-field-preview">
                <span>Nombre</span>
                <h2>{user.name}</h2>
              </div>
              <div className="settings-field-preview">
                <span>Moneda y base</span>
                <strong className="num">
                  {user.currency} · {budgetLabel(user.baseBudget, user.currency)}
                </strong>
              </div>
              <div className="settings-account-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setTab('general')}
                >
                  Editar perfil
                </button>
              </div>
            </div>
            <div className="settings-verified-card">
              <IconShield size={18} />
              <div>
                <strong>Sesión activa</strong>
                <span>Cuenta protegida · Miembro desde {formatDate(user.createdAt)}</span>
              </div>
            </div>
          </div>
        )}
        {tab === 'general' && (
          <div className="settings-pane-scroll">
            <section className="settings-option-card">
              <div className="settings-option-card__head">
                <span className="settings-option-card__icon">
                  <IconUser size={18} />
                </span>
                <h3>Perfil y divisa</h3>
                <p>Actualiza tu nombre, divisa principal y presupuesto base.</p>
              </div>
              <ProfileForm />
            </section>
          </div>
        )}
        {tab === 'security' && (
          <div className="settings-pane-scroll">
            <section className="settings-option-card">
              <div className="settings-option-card__head">
                <span className="settings-option-card__icon">
                  <IconShield size={18} />
                </span>
                <h3>Cuenta y seguridad</h3>
                <p>Tu sesión se valida en el servidor y se limpia de este dispositivo al cerrar sesión.</p>
              </div>
              <dl className="profile-details">
                <div>
                  <dt>Correo registrado</dt>
                  <dd>{user.email}</dd>
                </div>
                <div>
                  <dt>Miembro desde</dt>
                  <dd>{formatDate(user.createdAt)}</dd>
                </div>
              </dl>
            </section>
            <section className="settings-option-card settings-option-card--danger">
              <div className="settings-option-card__head">
                <span className="settings-option-card__icon">
                  <IconLogout size={18} />
                </span>
                <h3>Zona de peligro</h3>
                <p>Se borrarán tu perfil, movimientos, presupuestos y categorías. Esta acción es irreversible.</p>
              </div>
              <div className="settings-option-card__control">
                <button
                  type="button"
                  className="btn btn-danger btn-sm confirmation-dialog__button confirmation-dialog__delete"
                  onClick={() => setDeleteOpen(true)}
                  disabled={pending}
                >
                  Eliminar mi cuenta
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
      <DeleteAccountDialog
        open={deleteOpen}
        email={user.email}
        pending={pending}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
export function SettingsModal({ open, onClose, darkMode, onToggleTheme }) {
  if (!open) return null;
  return (
    <ModalPortal onClose={onClose}>
      <div className="modal-scrim settings-scrim">
        <div role="dialog" aria-modal="true" aria-label="Configuración de cuenta">
          <SettingsView onClose={onClose} darkMode={darkMode} onToggleTheme={onToggleTheme} />
        </div>
      </div>
    </ModalPortal>
  );
}
export function ProfilePage({ onBack, embedded = false, darkMode, onToggleTheme }) {
  if (embedded) {
    return (
      <section className="finance-page wide-page profile-embedded-centered">
        <SettingsView onClose={onBack} darkMode={darkMode} onToggleTheme={onToggleTheme} />
      </section>
    );
  }
  return (
    <AuthShell
      title="Tu cuenta"
      subtitle="Administra tus datos personales y la configuración financiera."
      maxWidth={780}
      onBack={onBack}
      footer="La moneda base se aplica a tus movimientos y presupuestos."
    >
      <SettingsView darkMode={darkMode} onToggleTheme={onToggleTheme} />
    </AuthShell>
  );
}
