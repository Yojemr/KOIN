import { useRef, useState } from 'react';
import { ModalPortal } from '../../shared/ui/ModalPortal.jsx';
import { FEEDBACK_BODY_MAX } from './feedback.constants.js';
import { useMorphPanel } from './useMorphPanel.js';

export function FeedbackComposer({
  originRect,
  placeholder = 'Escribe tu opinión',
  submitLabel = 'Postear',
  dialogLabel = 'Nueva publicación de feedback',
  onClose,
  onSubmit,
}) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const textareaRef = useRef(null);
  const { panelRef, requestClose } = useMorphPanel(originRect, onClose, {
    duration: 400,
    exitDuration: 190,
  });

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const value = body.trim();
    if (!value) {
      setError('Escribe tu opinión antes de postear.');
      textareaRef.current?.focus();
      return;
    }
    if (value.length > FEEDBACK_BODY_MAX) {
      setError(`La opinión no puede superar ${FEEDBACK_BODY_MAX} caracteres.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await new Promise((resolve) => {
        window.setTimeout(resolve, 260);
      });
      await onSubmit(value);
      requestClose();
    } catch (caught) {
      setError(caught?.message || 'No pudimos publicar tu feedback.');
      setBusy(false);
    }
  };

  return (
    <ModalPortal onClose={requestClose} closeDisabled={busy} originElement={null}>
      <div className="modal-scrim feedback-scrim">
        <div
          className={`feedback-composer ${busy ? 'is-busy' : ''}`}
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={dialogLabel}
        >
          <form className="feedback-composer__form" onSubmit={submit} noValidate>
            <textarea
              ref={textareaRef}
              className="feedback-composer__input"
              name="body"
              rows={5}
              maxLength={FEEDBACK_BODY_MAX}
              placeholder={placeholder}
              value={body}
              autoFocus
              disabled={busy}
              onChange={(event) => {
                setBody(event.target.value);
                if (error) setError('');
              }}
            />
            {error && <p className="feedback-form-error" role="alert">{error}</p>}
            <div className="feedback-composer__footer">
              <button
                type="submit"
                className="feedback-pill-btn feedback-pill-btn--primary"
                disabled={busy}
              >
                {submitLabel}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
