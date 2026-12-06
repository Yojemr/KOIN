import { IconClose, IconPalette } from './Icons.jsx';
import { ModalPortal } from './ModalPortal.jsx';
import { normalizeThemeId, THEMES } from './themes.js';
export const ACCENT_PRESETS = THEMES;
export const NAV_STYLES = [
  { id: 'clasica', label: 'Clásica' },
  { id: 'bonita', label: 'Bonita' },
  { id: 'dock', label: 'Dock' },
  { id: 'guapa', label: 'Guapa' },
  { id: 'tasks', label: 'Compacta' },
  { id: 'melon', label: 'Redonda' },
  { id: 'tunnel', label: 'Minimalista' },
];
export function AppearanceModal({
  open,
  accentId,
  navStyle,
  onSelectAccent,
  onSelectNavStyle,
  originElement,
  onClose,
}) {
  if (!open) return null;
  const activeThemeId = normalizeThemeId(accentId);
  return (
    <ModalPortal onClose={onClose} originElement={originElement}>
      <div
        className="modal-scrim appearance-scrim"
      >
        <div
          className="appearance-mini-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="appearance-modal-title"
        >
          <div className="appearance-mini-modal__header">
            <button type="button" className="appearance-mini-modal__close" aria-label="Cerrar apariencia" onClick={onClose}>
              <IconClose size={16} />
            </button>
            <div className="appearance-mini-modal__title">
              <IconPalette size={24} filled />
              <h2 id="appearance-modal-title">Apariencia</h2>
            </div>
          </div>
          <div className="appearance-mini-modal__swatches" role="radiogroup" aria-label="Color de tema">
            {THEMES.map((theme) => {
              const selected = activeThemeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={theme.label}
                  title={theme.label}
                  className={`appearance-swatch ${selected ? 'is-selected' : ''}`}
                  style={{
                    '--swatch-color': theme.color,
                  }}
                  onClick={() => onSelectAccent(theme.id)}
                />
              );
            })}
          </div>
          <div className="appearance-mini-modal__nav-section">
            <span className="appearance-mini-modal__label">Navegación</span>
            <div className="appearance-mini-modal__nav-grid" role="radiogroup" aria-label="Estilo de navegación">
              {NAV_STYLES.map((style) => {
                const selected = navStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`appearance-nav-pill ${selected ? 'is-active' : ''}`}
                    onClick={() => onSelectNavStyle(style.id)}
                  >
                    {style.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
