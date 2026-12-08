import { IconClose } from '../../shared/ui/Icons.jsx';
import { ModalPortal } from '../../shared/ui/ModalPortal.jsx';
import { FeedbackAvatar } from './FeedbackBits.jsx';
import { useMorphPanel } from './useMorphPanel.js';

export function FeedbackLikesModal({ likes, originRect, onClose }) {
  const { panelRef, requestClose } = useMorphPanel(originRect, onClose, {
    duration: 320,
    exitDuration: 160,
  });
  return (
    <ModalPortal onClose={requestClose} originElement={null}>
      <div className="modal-scrim feedback-scrim">
        <div
          className="filter-mini-modal feedback-likes"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-likes-title"
        >
          <div className="feedback-likes__header">
            <h2 id="feedback-likes-title">Likes</h2>
            <button
              type="button"
              className="circle-btn circle-btn--white feedback-likes__close"
              aria-label="Cerrar likes"
              data-modal-close
            >
              <IconClose size={14} />
            </button>
          </div>
          <div className="feedback-likes__list">
            {likes.length === 0 && (
              <p className="feedback-likes__empty">Todavía nadie le dio me gusta a esta publicación.</p>
            )}
            {likes.map((like) => (
              <div className="feedback-likes__row" key={like.id}>
                <FeedbackAvatar name={like.name} />
                <span>{like.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
