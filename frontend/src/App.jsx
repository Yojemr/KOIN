import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './features/auth/AuthContext.jsx';
import { financeService } from './shared/api/finance.service.js';
import {
  BrandMark,
  IconBudgets,
  IconCategories,
  IconDashboard,
  IconExpandAll,
  IconFeedback,
  IconGrid,
  IconLogout,
  IconPalette,
  IconPlus,
  IconRefresh,
  IconSettings,
  IconTransactions,
} from './shared/ui/Icons.jsx';
import { AppearanceModal, NAV_STYLES } from './shared/ui/AppearanceModal.jsx';
import { applyDocumentTheme, DEFAULT_THEME_ID, normalizeThemeId } from './shared/ui/themes.js';
import { TransactionModal } from './shared/ui/TransactionModal.jsx';
import { ConfirmDialog } from './shared/ui/ConfirmDialog.jsx';

const AuthFlow = lazy(() => import('./features/auth/AuthFlow.jsx').then((module) => ({ default: module.AuthFlow })));
const ProfilePage = lazy(() => import('./features/auth/pages/ProfilePage.jsx').then((module) => ({ default: module.ProfilePage })));
const SettingsModal = lazy(() => import('./features/auth/pages/ProfilePage.jsx').then((module) => ({ default: module.SettingsModal })));
const BudgetsPage = lazy(() => import('./features/budgets/BudgetsPage.jsx'));
const CategoriesPage = lazy(() => import('./features/categories/CategoriesPage.jsx'));
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage.jsx'));
const FeedbackPage = lazy(() => import('./features/feedback/FeedbackPage.jsx'));
const LandingPage = lazy(() => import('./features/landing/LandingPage.jsx'));
const TransactionsPage = lazy(() => import('./features/transactions/TransactionsPage.jsx'));
const AdminPage = lazy(() => import('./features/admin/AdminPage.jsx'));

function LoadingView({ themeClass = '', section = 'dashboard' }) {
  return <div className={`app-loading-state ${themeClass}`} role="status">{section === 'landing' ? 'Cargando KOIN…' : 'Cargando…'}</div>;
}
const NAV_ITEMS = [
  ['dashboard', 'Inicio', IconDashboard],
  ['transactions', 'Movimientos', IconTransactions],
  ['categories', 'Categorías', IconCategories],
  ['budgets', 'Presupuestos', IconBudgets],
  ['admin', 'Usuarios', IconGrid],
];
const NAV_STYLE_IDS = new Set(NAV_STYLES.map((style) => style.id));
const NAV_STYLE_ALIASES = {
  'style-1': 'clasica',
  'style-2': 'bonita',
  'style-3': 'dock',
  'style-4': 'guapa',
  'style-5': 'tasks',
  'style-6': 'melon',
  'style-7': 'tunnel',
};
function normalizeNavStyle(value) {
  const mapped = NAV_STYLE_ALIASES[value] || value;
  return NAV_STYLE_IDS.has(mapped) ? mapped : 'bonita';
}
function Workspace({ darkMode, accentId, onSelectAccent }) {
  const { status, user, token, logout } = useAuth();
  const [page, setPage] = useState('landing');
  const [optionsAnchor, setOptionsAnchor] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [navStyle, setNavStyle] = useState(() => {
    try {
      return normalizeNavStyle(localStorage.getItem('koin.navStyle'));
    } catch {
      return 'bonita';
    }
  });
  const [quickTxOpen, setQuickTxOpen] = useState(false);
  const [quickCategories, setQuickCategories] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const navRef = useRef(null);
  const mainRef = useRef(null);
  const logoutOriginRef = useRef(null);
  const appearanceOriginRef = useRef(null);
  const activeUser = user;
  const activeToken = token;
  const optionsOpen = optionsAnchor !== null;
  const toggleOptions = (anchor) => {
    setOptionsAnchor((current) => (current === anchor ? null : anchor));
  };
  const closeOptions = () => setOptionsAnchor(null);
  const selectNavStyle = (nextStyle) => {
    const normalized = normalizeNavStyle(nextStyle);
    setNavStyle(normalized);
    try {
      localStorage.setItem('koin.navStyle', normalized);
    } catch {
    }
  };
  const appPage = ['transactions', 'budgets', 'categories', 'profile', 'admin', 'feedback'].includes(page) ? page : 'dashboard';
  const themeClass = darkMode ? 'theme-dark' : '';
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    mainRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [appPage]);
  useEffect(() => {
    const authModalOpen = status !== 'authenticated' && (page === 'login' || page === 'register');
    if (!authModalOpen) return undefined;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setPage('landing');
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.documentElement.style.overflow = previousOverflow;
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [page, status]);
  useEffect(() => {
    if (!optionsOpen) return undefined;
    const handleOutside = (event) => {
      const target = event.target;
      const inPopover = target instanceof Element && target.closest('.options-popover');
      const inTrigger = target instanceof Element && target.closest('.first-button, .action-button');
      if (!inPopover && !inTrigger) {
        setOptionsAnchor(null);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOptionsAnchor(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [optionsOpen]);
  const openQuickTransaction = async () => {
    closeOptions();
    try {
      const list = await financeService.categories(activeToken);
      setQuickCategories(list ?? []);
    } catch {
      setQuickCategories([]);
    }
    setQuickTxOpen(true);
  };
  if (status === 'loading') {
    return <LoadingView themeClass={themeClass} section="dashboard" />;
  }
  if (status !== 'authenticated') {
    return (
      <div className={themeClass}>
        <Suspense fallback={<LoadingView themeClass={themeClass} section="landing" />}>
          <LandingPage
            onLogin={() => setPage('login')}
          />
        </Suspense>
        {(page === 'login' || page === 'register') && (
          <div
            className="koin-auth-overlay"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setPage('landing');
            }}
          >
            <section className="koin-auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-dialog-title">
              <Suspense fallback={<LoadingView themeClass={themeClass} section="auth" />}>
                <AuthFlow initialView={page} onBack={() => setPage('landing')} />
              </Suspense>
            </section>
          </div>
        )}
      </div>
    );
  }
  const pageContent = {
    dashboard: (
      <DashboardPage
        token={activeToken}
        currency={activeUser.currency}
        baseBudget={activeUser.baseBudget}
        darkMode={darkMode}
        onNavigate={setPage}
        refreshKey={refreshKey}
      />
    ),
    transactions: <TransactionsPage token={activeToken} currency={activeUser.currency} refreshKey={refreshKey} />,
    budgets: <BudgetsPage token={activeToken} currency={activeUser.currency} refreshKey={refreshKey} />,
    categories: <CategoriesPage token={activeToken} refreshKey={refreshKey} />,
    admin: <AdminPage token={activeToken} />,
    feedback: <FeedbackPage onBack={() => setPage('dashboard')} />,
    profile: (
      <ProfilePage
        embedded
        onBack={() => setPage('dashboard')}
      />
    ),
  }[appPage];
  const optionsMenu = (placement) => (
    <div className={`options-popover options-popover--${placement}`} role="menu" aria-label="Menú de opciones">
      <div className="options-popover__title">Opciones</div>
      <button
        type="button"
        className="options-popover__item"
        role="menuitem"
        onClick={() => {
          closeOptions();
          setSettingsOpen(true);
        }}
      >
        <IconSettings size={16} />
        <span>Configuración</span>
      </button>
      <button
        type="button"
        className="options-popover__item"
        role="menuitem"
        onClick={() => {
          closeOptions();
          setRefreshKey((k) => k + 1);
        }}
      >
        <IconRefresh size={16} />
        <span>Recargar App</span>
      </button>
      <button
        type="button"
        className="options-popover__item"
        role="menuitem"
        onClick={() => {
          appearanceOriginRef.current = navRef.current?.querySelector(
            optionsAnchor === 'top' ? '.first-button' : '.action-button',
          );
          closeOptions();
          setAppearanceOpen(true);
        }}
      >
        <IconPalette size={16} />
        <span>Apariencia</span>
      </button>
      <button
        type="button"
        className="options-popover__item"
        role="menuitem"
        onClick={() => {
          closeOptions();
          setPage('feedback');
        }}
      >
        <IconFeedback size={16} />
        <span>Dar Feedback</span>
      </button>
      <button
        type="button"
        className="options-popover__item"
        role="menuitem"
        onClick={(event) => {
          logoutOriginRef.current = event.currentTarget
            .closest('.action-buttons-container')
            ?.querySelector('.action-button');
          closeOptions();
          setLogoutConfirmOpen(true);
        }}
      >
        <IconLogout size={16} />
        <span>Cerrar Sesión</span>
      </button>
    </div>
  );
  return (
    <div className={`koin-app ${themeClass}`} data-nav={navStyle}>
      <nav className={`app-nav mobile-style-1 nav-${navStyle}`} ref={navRef} aria-label="Navegación principal">
        <button
          type="button"
          className="nav-button first-button"
          onClick={() => toggleOptions('top')}
          aria-expanded={optionsAnchor === 'top'}
          aria-haspopup="menu"
          aria-label="KOIN, menú de opciones"
          title="KOIN"
        >
          <BrandMark />
          <span className="nav-name">KOIN</span>
          <IconExpandAll size={16} className="nav-expand-icon" />
        </button>
        {optionsAnchor === 'top' && optionsMenu('top')}
        <div className="nav-buttons-container">
          {NAV_ITEMS.filter(([id]) => id !== 'admin' || activeUser.role === 'ADMIN').map(([id, label, Icon]) => {
            const active = appPage === id;
            return (
              <button
                type="button"
                key={id}
                className={`nav-button ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                aria-label={label}
                title={label}
                onClick={() => {
                  setPage(id);
                  closeOptions();
                }}
              >
                <span className="nav-icon" aria-hidden="true">
                  <Icon size={18} filled={active} />
                </span>
                <span className="nav-name">{label}</span>
              </button>
            );
          })}
        </div>
        <div className="action-buttons-container">
          {optionsAnchor === 'bottom' && optionsMenu('bottom')}
          <button
            type="button"
            className={`nav-button action-button ${optionsAnchor === 'bottom' ? 'is-active' : ''}`}
            onClick={() => toggleOptions('bottom')}
            aria-expanded={optionsAnchor === 'bottom'}
            aria-haspopup="menu"
            aria-label="Opciones"
            title="Opciones"
          >
            <span className="nav-icon" aria-hidden="true">
              <IconGrid size={18} />
            </span>
            <span className="nav-name">Opciones</span>
          </button>
        </div>
      </nav>
      <main className="workspace-main" ref={mainRef}>
        <Suspense fallback={<LoadingView themeClass={themeClass} section={appPage} />}>
          {pageContent}
        </Suspense>
      </main>
      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            darkMode={darkMode}
          />
        </Suspense>
      )}
      <AppearanceModal
        open={appearanceOpen}
        accentId={accentId}
        navStyle={navStyle}
        onSelectAccent={onSelectAccent}
        onSelectNavStyle={selectNavStyle}
        originElement={appearanceOriginRef.current}
        onClose={() => setAppearanceOpen(false)}
      />
      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Cerrar Sesión"
        description="¿Estás seguro(a) de que deseas cerrar sesión?"
        confirmLabel="Cerrar Sesión"
        confirmIcon={<IconLogout size={14} />}
        cancelLabel="Cancelar"
        className="confirmation-dialog--logout"
        originElement={logoutOriginRef.current}
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          logout();
        }}
        onClose={() => setLogoutConfirmOpen(false)}
      />
      <TransactionModal
        open={quickTxOpen}
        token={activeToken}
        currency={activeUser.currency}
        categories={quickCategories}
        onClose={() => setQuickTxOpen(false)}
        onSaved={() => setRefreshKey((k) => k + 1)}
      />
      <div id="koin-modal-root" />
    </div>
  );
}
export default function App() {
  const [darkMode, setDarkMode] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = (event) => setDarkMode(event.matches);
    setDarkMode(media.matches);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  const [accentId, setAccentId] = useState(() => {
    try {
      return normalizeThemeId(localStorage.getItem('koin.accent') || DEFAULT_THEME_ID);
    } catch {
      return DEFAULT_THEME_ID;
    }
  });
  useEffect(() => {
    applyDocumentTheme(accentId, darkMode);
  }, [accentId, darkMode]);
  const selectAccent = (nextId) => {
    const normalized = normalizeThemeId(nextId);
    setAccentId(normalized);
    try {
      localStorage.setItem('koin.accent', normalized);
    } catch {
    }
  };
  return (
    <AuthProvider
    >
      <Workspace
        darkMode={darkMode}
        accentId={accentId}
        onSelectAccent={selectAccent}
      />
    </AuthProvider>
  );
}
