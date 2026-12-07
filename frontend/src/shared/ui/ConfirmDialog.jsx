import { useId } from 'react';
import { ModalPortal } from './ModalPortal.jsx';
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Eliminar',
  confirmIcon = null,
  cancelLabel = 'Cancelar',
  danger = true,
  busy = false,
  originElement = null,
  className = '',
  onConfirm,
  onClose,
}) {
  const titleId = useId();
  const descriptionId = useId();
  if (!open) return null;
  return (
    <ModalPortal onClose={onClose} closeDisabled={busy} originElement={originElement}>
      <div className="modal-scrim">
        <section
          className={`modal-card confirmation-dialog ${className}`.trim()}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
        >
          <h2 id={titleId} className="confirmation-dialog__title">{title}</h2>
          <p id={descriptionId} className="confirmation-dialog__description">{description}</p>
          <footer className="confirmation-dialog__actions">
            <button
              type="button"
              className="confirmation-dialog__button confirmation-dialog__cancel"
              data-modal-close
              disabled={busy}
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              className={`confirmation-dialog__button ${danger ? 'confirmation-dialog__delete' : 'confirmation-dialog__accept'}`}
              onClick={onConfirm}
              disabled={busy}
            >
              {confirmIcon}
              {busy ? 'Procesando…' : confirmLabel}
            </button>
          </footer>
        </section>
      </div>
    </ModalPortal>
  );
}
