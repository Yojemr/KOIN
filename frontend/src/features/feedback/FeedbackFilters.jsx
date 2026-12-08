import { IconClose, IconSliders } from '../../shared/ui/Icons.jsx';
import { ModalPortal } from '../../shared/ui/ModalPortal.jsx';
import { SelectField } from '../../shared/ui/SelectField.jsx';
import { ORDER_OPTIONS, STATUS_OPTIONS } from './feedback.constants.js';
import { useMorphPanel } from './useMorphPanel.js';

export function FeedbackFilters({ filters, originRect, onApply, onClose }) {
  const { panelRef, requestClose } = useMorphPanel(originRect, onClose, {
    duration: 300,
    exitDuration: 160,
  });
  return (
    <ModalPortal onClose={requestClose} originElement={null}>
      <div className="modal-scrim feedback-scrim">
        <div
          className="filter-mini-modal feedback-filters"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-filters-title"
        >
          <div className="filter-mini-modal__header">
            <div className="filter-mini-modal__top">
              <button
                type="button"
                className="circle-btn circle-btn--white filter-mini-modal__close"
                aria-label="Cerrar filtros"
                data-modal-close
              >
                <IconClose size={14} />
              </button>
              <button
                type="button"
                className="filter-mini-modal__reset"
                onClick={() => onApply({ status: '', orderBy: 'likes' })}
              >
                Restablecer
              </button>
            </div>
            <div className="filter-mini-modal__title">
              <IconSliders size={20} />
              <h2 id="feedback-filters-title">Filtros</h2>
            </div>
          </div>
          <div className="filter-mini-modal__body feedback-filters__body">
            <SelectField
              className="filter-mini-modal__field"
              variant="control"
              label="Estado"
              value={filters.status}
              onChange={(value) => onApply({ ...filters, status: value })}
              menuClassName="filter-mini-modal__menu"
              menuPlacement="overlay"
              boundarySelector=".filter-mini-modal"
              options={STATUS_OPTIONS}
            />
            <SelectField
              className="filter-mini-modal__field"
              variant="control"
              label="Ordenar por"
              value={filters.orderBy}
              onChange={(value) => onApply({ ...filters, orderBy: value })}
              menuClassName="filter-mini-modal__menu"
              menuPlacement="overlay"
              boundarySelector=".filter-mini-modal"
              options={ORDER_OPTIONS}
            />
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
