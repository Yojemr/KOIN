import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { amountToUnits, currentMonth, financeService, formatExpenseMoney, formatMoney, percentageOf, unitsToAmount } from '../../shared/api/finance.service.js';
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog.jsx';
import { CategoryEmoji, IconClose, IconPlus, IconTrash } from '../../shared/ui/Icons.jsx';
import { ModalPortal } from '../../shared/ui/ModalPortal.jsx';
import { SelectField } from '../../shared/ui/SelectField.jsx';
import { MonthField } from '../../shared/ui/MonthField.jsx';
export default function BudgetsPage({ token, currency, refreshKey = 0 }) {
  const [month, setMonth] = useState(currentMonth);
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ categoryId: '', month: currentMonth(), amountLimit: '' });
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [error, setError] = useState('');
  const [modalError, setModalError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const modalOriginRef = useRef(null);
  const latestRequest = useRef(0);
  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    setLoading(true);
    setError('');
    try {
      const [budgets, categoryList] = await Promise.all([
        financeService.budgets(token, month),
        financeService.categories(token),
      ]);
      if (request !== latestRequest.current) return;
      setItems(budgets);
      setCategories(categoryList);
    } catch (caught) {
      if (request !== latestRequest.current) return;
      setItems([]);
      setError(caught.message || 'No pudimos cargar los presupuestos.');
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [token, month, refreshKey]);
  useEffect(() => {
    load();
    return () => { latestRequest.current += 1; };
  }, [load]);
  const changeMonth = (selectedMonth) => {
    if (selectedMonth === month) return;
    latestRequest.current += 1;
    setLoading(true);
    setError('');
    setMonth(selectedMonth);
  };
  const overview = useMemo(() => {
    let totalLimit = 0n;
    let totalConsumed = 0n;
    let overCount = 0;
    let warnCount = 0;
    for (const item of items) {
      totalLimit += amountToUnits(item.amountLimit);
      totalConsumed += amountToUnits(item.consumed);
      if (item.overLimit) overCount += 1;
      else if (percentageOf(item.consumed, item.amountLimit) >= 80) warnCount += 1;
    }
    return {
      totalLimit: unitsToAmount(totalLimit),
      totalConsumed: unitsToAmount(totalConsumed),
      remaining: unitsToAmount(totalConsumed > totalLimit ? totalConsumed - totalLimit : totalLimit - totalConsumed),
      overLimit: totalConsumed > totalLimit,
      overCount,
      warnCount,
    };
  }, [items]);
  const create = (event) => {
    if (event?.currentTarget) modalOriginRef.current = event.currentTarget;
    setEditing(null);
    setModalError('');
    setForm({ categoryId: categories[0]?.id || '', month, amountLimit: '' });
    setOpen(true);
  };
  const edit = (item, event) => {
    if (event?.currentTarget) modalOriginRef.current = event.currentTarget;
    setEditing(item);
    setModalError('');
    setForm({ categoryId: item.category.id, month: item.month, amountLimit: item.amountLimit });
    setOpen(true);
  };
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setModalError('');
    try {
      const budget = editing
        ? await financeService.updateBudget(token, editing.id, form)
        : await financeService.createBudget(token, form);
      setOpen(false);
      if (budget.month === month) await load();
      else changeMonth(budget.month);
    } catch (caught) {
      setModalError(caught.message || 'No pudimos guardar el presupuesto.');
    } finally {
      setBusy(false);
    }
  };
  const confirmDelete = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    try {
      await financeService.deleteBudget(token, confirmTarget.id);
      setConfirmTarget(null);
      setOpen(false);
      await load();
    } catch (caught) {
      setError(caught.message || 'No pudimos eliminar el presupuesto.');
      setConfirmTarget(null);
    } finally {
      setBusy(false);
    }
  };
  const selectedCategory = categories.find((cat) => cat.id === form.categoryId) ?? null;
  const previewLimit = formatMoney(form.amountLimit, currency);
  return (
    <section className="finance-page wide-page budgets-page">
      <header className="minimal-page-header">
        <h1>Presupuestos</h1>
        <div className="header-tool-cluster">
          <MonthField label="Mes de consulta" value={month} onChange={changeMonth} placement="auto" />
          <button
            type="button"
            className="fab-circle-btn"
            aria-label="Nuevo límite"
            title="Nuevo límite"
            onClick={create}
            disabled={!categories.length}
          >
            <IconPlus size={20} />
          </button>
        </div>
      </header>
      {error && (
        <div className="koin-alert" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
            Reintentar
          </button>
        </div>
      )}
      {!loading && items.length > 0 && (
        <div className="summary-cards-4" aria-label="Resumen general de presupuestos">
          <article className="metric-tile">
            <span>Consumido</span>
            <strong className="num is-expense">{formatExpenseMoney(overview.totalConsumed, currency)}</strong>
          </article>
          <article className="metric-tile">
            <span>Límite total</span>
            <strong className="num">{formatMoney(overview.totalLimit, currency)}</strong>
          </article>
          <article className="metric-tile">
            <span>{overview.overLimit ? 'Exceso' : 'Disponible'}</span>
            <strong className={`num ${overview.overLimit ? 'text-danger' : ''}`}>
              {formatMoney(overview.remaining, currency)}
            </strong>
          </article>
          <article className="metric-tile">
            <span>Estado</span>
            <strong>
              {overview.overCount > 0
                ? `${overview.overCount} ${overview.overCount === 1 ? 'excedido' : 'excedidos'}`
                : overview.warnCount > 0
                  ? `${overview.warnCount} cerca`
                  : 'En control'}
            </strong>
          </article>
        </div>
      )}
      {loading ? (
        <p className="loading-state-text" role="status">Cargando presupuestos…</p>
      ) : (
        <div className="budget-grid">
          {items.map((item) => {
            const percentage = percentageOf(item.consumed, item.amountLimit);
            const nearLimit = !item.overLimit && percentage >= 80;
            const statusClass = item.overLimit ? 'danger' : nearLimit ? 'warn' : 'ok';
            const statusLabel = item.overLimit ? 'Excedido' : nearLimit ? 'Cerca' : 'En regla';
            return (
              <article
                className={`budget-card ${item.overLimit ? 'budget-card--over' : nearLimit ? 'budget-card--warn' : ''}`}
                key={item.id}
                onClick={(event) => edit(item, event)}
              >
                <div className="budget-card__top">
                  <span className="budget-card__emoji" aria-hidden="true">
                    <CategoryEmoji name={item.category.name} />
                  </span>
                  <div className="budget-card__right">
                    <span className={`mini-badge mini-badge--${statusClass}`}>{statusLabel}</span>
                    <button
                      type="button"
                      className="icon-action icon-action--danger"
                      aria-label={`Eliminar presupuesto de ${item.category.name}`}
                      title="Eliminar"
                      onClick={(event) => {
                        event.stopPropagation();
                        setConfirmTarget(item);
                      }}
                    >
                      <IconTrash size={14} />
                    </button>
                  </div>
                </div>
                <h2>{item.category.name}</h2>
                <div className="budget-card__amount num">
                  <strong className="is-expense">{formatExpenseMoney(item.consumed, currency)}</strong>
                  <span>de {formatMoney(item.amountLimit, currency)}</span>
                </div>
                <div
                  className={`progress-bar ${
                    item.overLimit ? 'progress-danger' : nearLimit ? 'progress-warn' : ''
                  }`}
                >
                  <i style={{ width: `${Math.min(100, percentage)}%` }} />
                </div>
                <div className="budget-card__footer num">
                  <span>{Math.round(percentage)}%</span>
                  <span>
                    {item.overLimit
                      ? `Exceso ${formatMoney(item.remaining, currency).replace('-', '')}`
                      : `Disponible ${formatMoney(item.remaining, currency)}`}
                  </span>
                </div>
              </article>
            );
          })}
          {categories.length > 0 && (
            <button
              type="button"
              className="budget-card budget-card--add"
              onClick={create}
              aria-label="Crear nuevo presupuesto"
            >
              <IconPlus size={22} />
              <span>Nuevo límite</span>
            </button>
          )}
        </div>
      )}
      {!loading && !error && !items.length && !categories.length && (
        <div className="empty-copy" style={{ marginTop: '16px' }}>
          Primero crea una categoría en la sección Categorías para poder definir límites mensuales.
        </div>
      )}
      {!loading && !error && !items.length && categories.length > 0 && (
        <p className="empty-copy">No hay presupuestos para este mes.</p>
      )}
      {open && (
        <ModalPortal originElement={modalOriginRef.current} onClose={() => setOpen(false)} closeDisabled={busy}>
          <div className="drawer-scrim drawer-scrim--editing">
            <section
              className="inspector-drawer is-editing budget-inspector"
              role="dialog"
              aria-modal="true"
              aria-labelledby="budget-modal-title"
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
                      <IconClose size={14} />
                    </button>
                    {editing && (
                      <button
                        type="button"
                        className="circle-btn circle-btn--white"
                        aria-label={`Eliminar presupuesto de ${editing.category.name}`}
                        title="Eliminar presupuesto"
                        onClick={() => setConfirmTarget(editing)}
                        disabled={busy}
                      >
                        <IconTrash size={14} />
                      </button>
                    )}
                  </div>
                  <div className="inspector-preview__body">
                    <strong className="inspector-preview__amount num" aria-hidden="true">
                      {selectedCategory ? <CategoryEmoji name={selectedCategory.name} /> : <IconPlus size={26} />}
                    </strong>
                    <h2 id="budget-modal-title">{selectedCategory?.name || 'Presupuesto'}</h2>
                    <p className="inspector-preview__desc num">{previewLimit} / {form.month}</p>
                  </div>
                </div>
                <div className="inspector-fields">
                  <SelectField
                    label="Categoría"
                    value={form.categoryId}
                    onChange={(categoryId) => setForm((current) => ({ ...current, categoryId }))}
                    required
                    autoFocus
                    options={[
                      { value: '', label: 'Elige una categoría', disabled: true },
                      ...categories.map((category) => ({
                        value: category.id,
                        label: <><CategoryEmoji name={category.name} /> {category.name}</>,
                      })),
                    ]}
                  />
                  <div className="sheet-field-row">
                    <label className="sheet-field">
                      <span>Límite ({currency})</span>
                      <input
                        type="number"
                        min="0"
                        step="0.0001"
                        placeholder="0.00"
                        value={form.amountLimit}
                        onChange={(event) => setForm({ ...form, amountLimit: event.target.value })}
                        required
                      />
                    </label>
                    <MonthField
                      value={form.month}
                      onChange={(month) => setForm((current) => ({ ...current, month }))}
                      required
                    />
                  </div>
                  {modalError && (
                    <p className="inline-error" role="alert">
                      {modalError}
                    </p>
                  )}
                </div>
                <footer className="inspector-drawer__footer">
                  <button
                    type="button"
                    className="circle-btn circle-btn--soft"
                    aria-label="Cancelar"
                    data-modal-close
                    disabled={busy}
                  >
                    <IconClose size={15} />
                  </button>
                  <button className="btn btn-primary" type="submit" disabled={busy || !categories.length}>
                    {busy ? 'Guardando…' : editing ? 'Guardar' : 'Crear'}
                  </button>
                </footer>
              </form>
            </section>
          </div>
        </ModalPortal>
      )}
      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Eliminar presupuesto"
        description={
          confirmTarget
            ? `¿Seguro que deseas eliminar el presupuesto de “${confirmTarget.category.name}” para ${confirmTarget.month}?`
            : ''
        }
        busy={busy}
        onConfirm={confirmDelete}
        onClose={() => setConfirmTarget(null)}
      />
    </section>
  );
}
