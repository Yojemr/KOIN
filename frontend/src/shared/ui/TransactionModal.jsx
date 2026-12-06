import { useEffect, useRef, useState } from 'react';
import { currentDate, financeService, formatExpenseMoney, formatIncomeMoney } from '../api/finance.service.js';
import { ConfirmDialog } from './ConfirmDialog.jsx';
import { CategoryEmoji, IconClose, IconTrash } from './Icons.jsx';
import { ModalPortal } from './ModalPortal.jsx';
import { SelectField } from './SelectField.jsx';
import { DateField } from './DateField.jsx';
const EMPTY = { type: 'EXPENSE', amount: '', description: '', date: currentDate(), categoryId: '' };
export function TransactionModal({
  open,
  token,
  currency,
  categories = [],
  initialTransaction = null,
  initialType = 'EXPENSE',
  initialDescription = '',
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const deleteOriginRef = useRef(null);
  const [error, setError] = useState('');
  const editing = initialTransaction?.id ?? null;
  useEffect(() => {
    if (!open) return;
    setError('');
    setConfirmingDelete(false);
    if (initialTransaction) {
      setForm({
        type: initialTransaction.type,
        amount: initialTransaction.amount,
        description: initialTransaction.description,
        date: initialTransaction.date,
        categoryId: initialTransaction.category?.id ?? initialTransaction.categoryId ?? '',
      });
    } else {
      setForm({
        ...EMPTY,
        type: initialType,
        description: initialDescription || '',
        date: currentDate(),
        categoryId: categories[0]?.id ?? '',
      });
    }
  }, [open, initialTransaction, initialType, initialDescription, categories]);
  if (!open) return null;
  const selectedCategory = categories.find((cat) => cat.id === form.categoryId) ?? null;
  const previewAmount =
    form.amount !== '' && Number.isFinite(Number(form.amount))
      ? (form.type === 'EXPENSE' ? formatExpenseMoney(form.amount, currency) : formatIncomeMoney(form.amount, currency))
      : (form.type === 'EXPENSE' ? formatExpenseMoney('0', currency) : formatIncomeMoney('0', currency));
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (editing) {
        await financeService.updateTransaction(token, editing, form);
      } else {
        await financeService.createTransaction(token, form);
      }
      onClose();
      if (onSaved) await onSaved();
    } catch (caught) {
      setError(caught.message || 'No pudimos guardar el movimiento.');
    } finally {
      setBusy(false);
    }
  };
  const handleDelete = async () => {
    if (!editing) return;
    setBusy(true);
    setError('');
    try {
      await financeService.deleteTransaction(token, editing);
      onClose();
      if (onSaved) await onSaved();
    } catch (caught) {
      setError(caught.message || 'No pudimos eliminar el movimiento.');
      setConfirmingDelete(false);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
    <ModalPortal onClose={onClose} closeDisabled={busy}>
      <div
        className={`drawer-scrim ${editing ? 'drawer-scrim--editing' : 'drawer-scrim--creating'}`}
      >
        <aside
          className={`inspector-drawer ${editing ? 'is-editing' : 'is-creating'}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="transaction-modal-title"
        >
          <form className="inspector-drawer__form" onSubmit={save}>
            <div className="inspector-preview">
              <div className="inspector-preview__bar">
                <button
                  type="button"
                  className="circle-btn circle-btn--white"
                  aria-label="Cerrar"
                  data-modal-close
                  disabled={busy}
                >
                  <IconClose size={15} />
                </button>
                {editing && (
                  <button
                    type="button"
                    className="circle-btn circle-btn--white"
                    aria-label="Eliminar movimiento"
                    title="Eliminar movimiento"
                    onClick={(event) => {
                      deleteOriginRef.current = event.currentTarget;
                      setConfirmingDelete(true);
                    }}
                    disabled={busy}
                  >
                    <IconTrash size={15} />
                  </button>
                )}
              </div>
              <div className="inspector-preview__body">
                <strong id="transaction-modal-title" className={'inspector-preview__amount num ' + (form.type === 'EXPENSE' ? 'is-expense' : 'is-income')}>
                  {previewAmount}
                </strong>
                <p className="inspector-preview__desc">
                  {form.description.trim() || (editing ? 'Sin descripción' : 'Nuevo movimiento')}
                </p>
                <div className="inspector-preview__chips">
                  <span className="inspector-chip inspector-chip--category">
                    <CategoryEmoji name={selectedCategory?.name || ''} />
                    <span>{selectedCategory?.name || 'Sin categoría'}</span>
                  </span>
                  <span className={`inspector-chip ${form.type === 'INCOME' ? 'is-income' : 'is-expense'}`}>
                    <span>{form.type === 'INCOME' ? 'Ingreso' : 'Gasto'}</span>
                  </span>
                </div>
              </div>
            </div>
            <div className="inspector-fields">
              <label className="sheet-field">
                <span>Descripción</span>
                <input
                  autoFocus={!editing}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  placeholder="Ej. Compra de un helado, salario…"
                  maxLength="300"
                  required
                />
              </label>
              <div className="sheet-field-row">
                <label className="sheet-field">
                  <span>Monto ({currency})</span>
                  <input
                    type="number"
                    min="0.0001"
                    step="0.0001"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={(event) => setForm({ ...form, amount: event.target.value })}
                    required
                  />
                </label>
                <SelectField
                  label="Tipo"
                  value={form.type}
                  onChange={(type) => setForm((current) => ({ ...current, type }))}
                  options={[
                    { value: 'EXPENSE', label: 'Gasto' },
                    { value: 'INCOME', label: 'Ingreso' },
                  ]}
                />
              </div>
              <SelectField
                label="Categoría"
                value={form.categoryId}
                required
                onChange={(categoryId) => setForm((current) => ({ ...current, categoryId }))}
                options={[
                  { value: '', label: 'Sin categoría' },
                  ...categories.map((category) => ({
                    value: category.id,
                    label: <><CategoryEmoji name={category.name} /> {category.name}</>,
                  })),
                ]}
              />
              <DateField
                value={form.date}
                required
                onChange={(date) => setForm((current) => ({ ...current, date }))}
              />
              {!categories.length && (
                <p className="inline-note">
                  Crea una categoría en la sección Categorías antes de guardar movimientos.
                </p>
              )}
              {error && (
                <p className="inline-error" role="alert">
                  {error}
                </p>
              )}
            </div>
            <footer className="inspector-drawer__footer">
              <button
                type="button"
                className="circle-btn circle-btn--soft"
                aria-label="Cancelar"
                onClick={onClose}
                disabled={busy}
              >
                <IconClose size={16} />
              </button>
              <button
                className="btn btn-primary"
                type="submit"
                disabled={busy || !categories.length}
              >
                {busy ? 'Guardando…' : editing ? 'Guardar' : 'Crear'}
              </button>
            </footer>
          </form>
        </aside>
      </div>
    </ModalPortal>
    <ConfirmDialog
      open={confirmingDelete && Boolean(editing)}
      title="Eliminar movimiento"
      description="¿Seguro que deseas eliminar este movimiento? Esta acción no se puede deshacer."
      confirmLabel="Eliminar"
      busy={busy}
      originElement={deleteOriginRef.current}
      onConfirm={handleDelete}
      onClose={() => setConfirmingDelete(false)}
    />
    </>
  );
}
