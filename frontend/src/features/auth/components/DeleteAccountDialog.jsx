import { useEffect, useState } from 'react';
import { ModalPortal } from '../../../shared/ui/ModalPortal.jsx';
import { IconClose } from '../../../shared/ui/Icons.jsx';
const CONFIRMATION = 'ELIMINAR';
export function DeleteAccountDialog({ open, email, pending, onClose, onConfirm }) {
  const [confirmation, setConfirmation] = useState('');
  useEffect(() => { if (open) setConfirmation(''); }, [open]);
  if (!open) return null;
  const canDelete = confirmation.trim().toUpperCase() === CONFIRMATION && !pending;
  return (
    <ModalPortal onClose={onClose} closeDisabled={pending}>
      <div className="modal-scrim">
        <section className="modal-card modal-card--small delete-account-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title" aria-describedby="delete-account-description">
          <div className="modal-body">
            <header className="modal-header">
              <h2 id="delete-account-title">Eliminar mi cuenta</h2>
              <button className="circle-btn circle-btn--soft" type="button" aria-label="Cerrar" data-modal-close disabled={pending}>
                <IconClose size={16} />
              </button>
            </header>
            <div className="modal-fields">
              <p id="delete-account-description">Se eliminarán de forma permanente tu cuenta{email ? ` (${email})` : ''}, tus movimientos, presupuestos y categorías. Esta acción no se puede deshacer.</p>
              <label className="field-control"><span>Escribe {CONFIRMATION} para confirmar</span><input autoFocus value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={pending} autoComplete="off" spellCheck="false" /></label>
            </div>
            <footer className="modal-actions">
              <button className="btn btn-ghost" data-modal-close disabled={pending}>Cancelar</button>
              <button className="btn btn-danger confirmation-dialog__button confirmation-dialog__delete" onClick={onConfirm} disabled={!canDelete} aria-busy={pending}>{pending ? 'Eliminando…' : 'Eliminar cuenta'}</button>
            </footer>
          </div>
        </section>
      </div>
    </ModalPortal>
  );
}
