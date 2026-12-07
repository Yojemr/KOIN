import { IconClose, IconSliders } from '../../shared/ui/Icons.jsx';
import { ModalPortal } from '../../shared/ui/ModalPortal.jsx';
import { SelectField } from '../../shared/ui/SelectField.jsx';
const MONTHS = [
  { value: '01', label: 'Enero' },
  { value: '02', label: 'Febrero' },
  { value: '03', label: 'Marzo' },
  { value: '04', label: 'Abril' },
  { value: '05', label: 'Mayo' },
  { value: '06', label: 'Junio' },
  { value: '07', label: 'Julio' },
  { value: '08', label: 'Agosto' },
  { value: '09', label: 'Septiembre' },
  { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' },
  { value: '12', label: 'Diciembre' },
];
function buildYearOptions() {
  const current = new Date().getFullYear();
  const years = [];
  for (let year = current + 1; year >= current - 4; year -= 1) {
    years.push(String(year));
  }
  return years;
}
export function DashboardFilterModal({
  open,
  filters,
  categories,
  hasActiveFilters,
  originElement,
  onChange,
  onReset,
  onClose,
}) {
  if (!open) return null;
  const years = buildYearOptions();
  const handleField = (key) => (value) => {
    const next = { ...filters, [key]: value };
    if (!next.year) next.month = '';
    onChange(next);
  };
  return (
    <ModalPortal onClose={onClose} originElement={originElement}>
      <div
        className="modal-scrim"
      >
        <div
          className="filter-mini-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dashboard-filter-title"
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
              {hasActiveFilters && (
                <button
                  type="button"
                  className="filter-mini-modal__reset"
                  onClick={onReset}
                >
                  Limpiar
                </button>
              )}
            </div>
            <div className="filter-mini-modal__title">
              <IconSliders size={20} />
              <h2 id="dashboard-filter-title">Filtros</h2>
            </div>
          </div>
          <div className="filter-mini-modal__body">
            <div className="filter-mini-modal__field">
              <span className="filter-mini-modal__label">Fecha</span>
              <div className="filter-mini-modal__date-row">
                <SelectField
                  className="filter-mini-modal__select filter-mini-modal__select--compact"
                  variant="control"
                  showLabel={false}
                  label="Mes"
                  value={filters.month}
                  onChange={handleField('month')}
                  menuClassName="filter-mini-modal__menu filter-mini-modal__menu--months"
                  menuPlacement="overlay"
                  boundarySelector=".filter-mini-modal"
                  minMenuWidth={300}
                  options={filters.year
                    ? [{ value: '', label: 'Todos' }, ...MONTHS]
                    : [{ value: '', label: 'Elige un año' }]}
                />
                <SelectField
                  className="filter-mini-modal__select filter-mini-modal__select--year"
                  variant="control"
                  showLabel={false}
                  label="Año"
                  value={filters.year}
                  onChange={handleField('year')}
                  menuClassName="filter-mini-modal__menu filter-mini-modal__menu--years"
                  menuPlacement="overlay"
                  boundarySelector=".filter-mini-modal"
                  minMenuWidth={140}
                  options={[{ value: '', label: 'Todos' }, ...years.map((year) => ({ value: year, label: year }))]}
                />
              </div>
            </div>
            <SelectField
                className="filter-mini-modal__field"
                variant="control"
                label="Categoría"
                value={filters.categoryId}
                onChange={handleField('categoryId')}
                menuClassName="filter-mini-modal__menu"
                menuPlacement="overlay"
                boundarySelector=".filter-mini-modal"
                options={[{ value: '', label: 'Todas' }, ...categories.map((category) => ({ value: category.id, label: category.name }))]}
              />
            <SelectField
                className="filter-mini-modal__field"
                variant="control"
                label="Tipo"
                value={filters.type}
                onChange={handleField('type')}
                menuClassName="filter-mini-modal__menu"
                menuPlacement="overlay"
                boundarySelector=".filter-mini-modal"
                options={[
                  { value: '', label: 'Todos' },
                  { value: 'INCOME', label: 'Ingresos' },
                  { value: 'EXPENSE', label: 'Gastos' },
                ]}
              />
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
