import { useEffect, useMemo, useRef, useState } from 'react';
import { amountToUnits, financeService, formatExpenseMoney, formatIncomeMoney, formatMoney, unitsToAmount } from '../../shared/api/finance.service.js';
import {
  CategoryEmoji,
  IconArrowDownLeft,
  IconArrowUpRight,
  IconCalendar,
  IconCategories,
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconDownload,
  IconEdit,
  IconMoney,
  IconMoreVertical,
  IconPlus,
  IconSearch,
  IconSliders,
  IconText,
} from '../../shared/ui/Icons.jsx';
import { TransactionModal } from '../../shared/ui/TransactionModal.jsx';
import { SelectField } from '../../shared/ui/SelectField.jsx';
import { DateField } from '../../shared/ui/DateField.jsx';
const EMPTY_FILTERS = { from: '', to: '', type: '', categoryId: '', q: '' };
const EMPTY_RESULT = { data: [], pagination: { page: 1, totalPages: 0, total: 0 } };
function shortDate(dateStr) {
  const date = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  const day = date.getDate();
  const monthRaw = new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(date).replace('.', '');
  const monthCap = monthRaw.charAt(0).toUpperCase() + monthRaw.slice(1);
  const year = String(date.getFullYear()).slice(-2);
  return `${day} ${monthCap} ${year}`;
}
function Field({ label, children, className = '' }) {
  return (
    <label className={`field-control ${className}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}
export default function TransactionsPage({ token, currency, refreshKey = 0 }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [categories, setCategories] = useState([]);
  const [result, setResult] = useState(EMPTY_RESULT);
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState(1);
  const [editingTx, setEditingTx] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const mobileMenuRef = useRef(null);
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const handleOutside = (event) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target)) {
        setMobileMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [mobileMenuOpen]);
  useEffect(() => {
    let current = true;
    setError('');
    setLoading(true);
    async function load() {
      try {
        const [transactions, categoryList] = await Promise.all([
          financeService.transactions(token, { ...filters, page, limit: 15 }),
          financeService.categories(token),
        ]);
        if (!current) return;
        setResult(transactions);
        setCategories(categoryList);
      } catch (caught) {
        if (!current) return;
        setResult(EMPTY_RESULT);
        setError(caught.message || 'No pudimos cargar los movimientos.');
      } finally {
        if (current) setLoading(false);
      }
    }
    load();
    return () => { current = false; };
  }, [token, filters, page, refreshKey, reloadKey]);
  const reload = () => setReloadKey((key) => key + 1);
  const updateFilters = (changes) => {
    setFilters((current) => ({ ...current, ...changes }));
    setPage(1);
  };
  const hasActiveFilters = Boolean(filters.q || filters.from || filters.to || filters.type || filters.categoryId);
  const searchOpen = showSearch || Boolean(filters.q);
  const visibleSummary = useMemo(() => {
    let income = 0n;
    let expense = 0n;
    const uniqueDays = new Set();
    for (const row of result.data ?? []) {
      const val = amountToUnits(row.amount);
      if (row.type === 'INCOME') income += val;
      else expense += val;
      if (row.date) uniqueDays.add(row.date);
    }
    return {
      income: unitsToAmount(income),
      expense: unitsToAmount(expense),
      dayCount: Math.max(1, uniqueDays.size),
      net: unitsToAmount(income - expense),
    };
  }, [result.data]);
  const groupedTransactions = useMemo(() => {
    const groups = [];
    for (const tx of result.data ?? []) {
      const label = shortDate(tx.date);
      const last = groups[groups.length - 1];
      if (last && last.date === tx.date) {
        last.items.push(tx);
      } else {
        groups.push({ date: tx.date, label, items: [tx] });
      }
    }
    return groups;
  }, [result.data]);
  const showCreate = () => {
    setEditingTx(null);
    setModalOpen(true);
  };
  const showEdit = (transaction) => {
    setEditingTx(transaction);
    setModalOpen(true);
  };
  const exportCsv = () => {
    const rows = result.data ?? [];
    if (!rows.length) return;
    const header = ['Fecha', 'Tipo', 'Monto', 'Descripción', 'Categoría'];
    const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const lines = [
      header.join(','),
      ...rows.map((tx) =>
        [
          escape(tx.date),
          escape(tx.type === 'INCOME' ? 'Ingreso' : 'Gasto'),
          escape(tx.amount),
          escape(tx.description),
          escape(tx.category?.name ?? ''),
        ].join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `koin-movimientos.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section className="finance-page wide-page transactions-page">
      <header className="minimal-page-header">
        <h1>Movimientos</h1>
        <div className="mobile-header-menu-wrap only-on-mobile" ref={mobileMenuRef}>
          <button
            type="button"
            className={`tool-square-btn tool-square-btn--round ${mobileMenuOpen || hasActiveFilters ? 'is-active' : ''}`}
            aria-label="Opciones de movimientos"
            aria-expanded={mobileMenuOpen}
            aria-haspopup="menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            <IconMoreVertical size={18} />
          </button>
          {mobileMenuOpen && (
            <div className="mobile-header-menu" role="menu" aria-label="Acciones de movimientos">
              <button
                type="button"
                className="mobile-header-menu__item"
                role="menuitem"
                onClick={() => {
                  setMobileMenuOpen(false);
                  showCreate();
                }}
              >
                <IconPlus size={16} />
                <span>Crear movimiento</span>
              </button>
              <button
                type="button"
                className="mobile-header-menu__item"
                role="menuitem"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowSearch((prev) => !prev);
                }}
              >
                <IconSearch size={16} />
                <span>Buscar</span>
              </button>
              <button
                type="button"
                className="mobile-header-menu__item"
                role="menuitem"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowFilters((prev) => !prev);
                }}
              >
                <IconSliders size={16} />
                <span>Filtros</span>
              </button>
              <button
                type="button"
                className="mobile-header-menu__item"
                role="menuitem"
                disabled={!result.data.length}
                onClick={() => {
                  setMobileMenuOpen(false);
                  exportCsv();
                }}
              >
                <IconDownload size={16} />
                <span>Exportar</span>
              </button>
            </div>
          )}
        </div>
        <div className="header-tool-cluster hide-on-mobile">
          <div className={`transactions-search-morph ${searchOpen ? 'is-open' : ''}`}>
            <button
              type="button"
              className="transactions-search-morph__toggle"
              aria-label="Buscar movimientos"
              aria-hidden={searchOpen}
              tabIndex={searchOpen ? -1 : 0}
              title="Buscar"
              onClick={() => setShowSearch(true)}
            >
              <IconSearch size={22} />
            </button>
            <div className="transactions-search-morph__field" aria-hidden={!searchOpen}>
              <IconSearch size={19} aria-hidden="true" />
              <input
                autoFocus={showSearch}
                type="text"
                tabIndex={searchOpen ? 0 : -1}
                value={filters.q}
                onChange={(event) => updateFilters({ q: event.target.value })}
                placeholder="Buscar movimientos…"
                aria-label="Buscar movimientos"
              />
              <button
                type="button"
                className="transactions-search-morph__close"
                aria-label="Cerrar búsqueda"
                tabIndex={searchOpen ? 0 : -1}
                onClick={() => {
                  updateFilters({ q: '' });
                  setShowSearch(false);
                }}
              >
                <IconClose size={16} />
              </button>
            </div>
          </div>
          <button
            type="button"
            className="tool-square-btn"
            aria-label="Exportar CSV"
            title="Exportar CSV"
            disabled={!result.data.length}
            onClick={exportCsv}
          >
            <IconDownload size={17} />
          </button>
          <button
            type="button"
            className={`tool-square-btn ${showFilters || (filters.from || filters.to || filters.type || filters.categoryId) ? 'is-active' : ''}`}
            aria-label="Filtrar movimientos"
            title="Filtros"
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <IconSliders size={17} />
          </button>
          <button
            type="button"
            className="fab-circle-btn"
            aria-label="Añadir movimiento"
            title="Nuevo movimiento"
            onClick={showCreate}
          >
            <IconPlus size={20} />
          </button>
        </div>
      </header>
      {error && (
        <div className="koin-alert" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reload}>
            Reintentar
          </button>
        </div>
      )}
      <div className="summary-cards-4" aria-label="Resumen de movimientos mostrados">
        <article className="metric-tile">
          <span>Ingresos</span>
          <strong className="num is-income">{loading ? '…' : formatIncomeMoney(visibleSummary.income, currency)}</strong>
        </article>
        <article className="metric-tile">
          <span>Gastos</span>
          <strong className="num is-expense">{loading ? '…' : formatExpenseMoney(visibleSummary.expense, currency)}</strong>
        </article>
        <article className="metric-tile">
          <span>Prom diario</span>
          <strong className="num">{loading ? '…' : formatMoney(visibleSummary.net, currency, visibleSummary.dayCount)}</strong>
        </article>
        <article className="metric-tile">
          <span>Total</span>
          <strong className="num">{loading ? '…' : formatMoney(visibleSummary.net, currency)}</strong>
        </article>
      </div>
      {(showSearch || showFilters || hasActiveFilters) && (
        <div className={`filters-panel transactions-filters-panel ${!showFilters && !filters.from && !filters.to && !filters.type && !filters.categoryId ? 'is-search-only' : ''}`}>
          {(showSearch || filters.q || showFilters) && (
            <Field label="Buscar descripción" className="field-control--search transactions-search-field">
              <div className="input-with-icon">
                <span className="input-icon" aria-hidden="true">
                  <IconSearch size={15} />
                </span>
                <input
                  autoFocus={showSearch}
                  value={filters.q}
                  onChange={(event) => updateFilters({ q: event.target.value })}
                  placeholder="Ej. mercado, salario, café…"
                />
              </div>
            </Field>
          )}
          {(showFilters || filters.from || filters.to || filters.type || filters.categoryId) && (
            <>
              <DateField
                label="Desde"
                value={filters.from}
                onChange={(from) => updateFilters({ from })}
                variant="control"
                clearable
                placeholder="Cualquier fecha"
              />
              <DateField
                label="Hasta"
                value={filters.to}
                onChange={(to) => updateFilters({ to })}
                variant="control"
                clearable
                placeholder="Cualquier fecha"
              />
              <SelectField
                label="Tipo"
                value={filters.type}
                variant="control"
                onChange={(type) => updateFilters({ type })}
                options={[
                  { value: '', label: 'Todos' },
                  { value: 'INCOME', label: 'Ingresos' },
                  { value: 'EXPENSE', label: 'Gastos' },
                ]}
              />
              <SelectField
                label="Categoría"
                value={filters.categoryId}
                variant="control"
                onChange={(categoryId) => updateFilters({ categoryId })}
                options={[
                  { value: '', label: 'Todas' },
                  ...categories.map((category) => ({ value: category.id, label: category.name })),
                ]}
              />
            </>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm filter-reset"
            disabled={!hasActiveFilters}
            onClick={() => {
              updateFilters(EMPTY_FILTERS);
            }}
          >
            Limpiar
          </button>
        </div>
      )}
      <div className="only-on-mobile-block movements-mobile-list" aria-live="polite">
        {loading ? (
          <p className="loading-state-text" role="status">Cargando movimientos…</p>
        ) : groupedTransactions.length ? (
          <div className="clean-movements-section">
            {groupedTransactions.map((group) => (
              <div className="movement-date-group" key={group.date}>
                <span className="movement-date-group__label">{group.label}</span>
                <div className="movement-date-group__items">
                  {group.items.map((transaction) => {
                    const isIncome = transaction.type === 'INCOME';
                    return (
                      <button
                        type="button"
                        className="movement-clean-row"
                        key={transaction.id}
                        onClick={() => showEdit(transaction)}
                      >
                        <span className="movement-clean-row__avatar" aria-hidden="true">
                          <CategoryEmoji name={transaction.category.name} />
                        </span>
                        <span className="movement-clean-row__meta">
                          <strong>{transaction.description}</strong>
                          <small>
                            {transaction.category.name} · {isIncome ? 'Ingreso' : 'Gasto'}
                          </small>
                        </span>
                        <span className={`movement-amount-pill num ${isIncome ? 'is-income' : ''}`}>
                          {isIncome ? formatIncomeMoney(transaction.amount, currency) : formatExpenseMoney(transaction.amount, currency)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          !error && (
            <div className="empty-state">
              <span className="empty-state__mark">
                <IconArrowUpRight size={22} />
              </span>
              <h3>No hay movimientos para mostrar</h3>
              <p>
                {hasActiveFilters
                  ? 'Ningún movimiento coincide con los filtros actuales. Intenta limpiarlos.'
                  : 'Registra tu primer ingreso o gasto para empezar a ver tu historial.'}
              </p>
              <button type="button" className="btn btn-primary" onClick={showCreate}>
                <IconPlus size={16} />
                <span>Añadir movimiento</span>
              </button>
            </div>
          )
        )}
      </div>
      <div className="movements-table-card hide-on-mobile-block" aria-live="polite">
        {loading ? (
          <p className="loading-state-text" role="status">Cargando movimientos…</p>
        ) : result.data.length ? (
          <div className="movements-table-scroll">
            <table className="movements-table">
              <thead>
                <tr>
                  <th>
                    <span className="th-label">
                      <IconCalendar size={13} />
                      <span>Fecha</span>
                    </span>
                  </th>
                  <th className="th-amount">
                    <span className="th-label">
                      <IconMoney size={13} />
                      <span>Monto</span>
                    </span>
                  </th>
                  <th>
                    <span className="th-label">
                      <IconText size={13} />
                      <span>Descripción</span>
                    </span>
                  </th>
                  <th>
                    <span className="th-label">
                      <IconCategories size={13} />
                      <span>Categoría</span>
                    </span>
                  </th>
                  <th>
                    <span className="th-label">
                      <IconArrowUpRight size={13} />
                      <span>Tipo</span>
                    </span>
                  </th>
                  <th className="th-action" aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {result.data.map((transaction) => {
                  const isIncome = transaction.type === 'INCOME';
                  return (
                    <tr
                      key={transaction.id}
                      className="movements-table__row"
                      onClick={() => showEdit(transaction)}
                    >
                      <td className="td-date">{shortDate(transaction.date)}</td>
                      <td className={`td-amount num ${isIncome ? 'is-income' : ''}`}>
                        {isIncome ? formatIncomeMoney(transaction.amount, currency) : formatExpenseMoney(transaction.amount, currency)}
                      </td>
                      <td className="td-desc">{transaction.description}</td>
                      <td className="td-cat">
                        <span className="table-pill-inline">
                          <CategoryEmoji name={transaction.category.name} />
                          <span>{transaction.category.name}</span>
                        </span>
                      </td>
                      <td className="td-type">
                        <span className={`table-pill-inline ${isIncome ? 'is-income' : 'is-expense'}`}>
                          {isIncome ? <IconArrowDownLeft size={13} /> : <IconArrowUpRight size={13} />}
                          <span>{isIncome ? 'Ingreso' : 'Gasto'}</span>
                        </span>
                      </td>
                      <td className="td-action">
                        <button
                          type="button"
                          className="icon-action"
                          aria-label={`Editar ${transaction.description}`}
                          title="Editar"
                          onClick={(event) => {
                            event.stopPropagation();
                            showEdit(transaction);
                          }}
                        >
                          <IconEdit size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          !error && (
            <div className="empty-state">
              <span className="empty-state__mark">
                <IconArrowUpRight size={22} />
              </span>
              <h3>No hay movimientos para mostrar</h3>
              <p>
                {hasActiveFilters
                  ? 'Ningún movimiento coincide con los filtros actuales. Intenta limpiarlos.'
                  : 'Registra tu primer ingreso o gasto para empezar a ver tu historial.'}
              </p>
              <button type="button" className="btn btn-primary" onClick={showCreate}>
                <IconPlus size={16} />
                <span>Añadir movimiento</span>
              </button>
            </div>
          )
        )}
      </div>
      {!loading && result.pagination.totalPages > 1 && (
        <div className="pagination-wrap">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={page <= 1}
          >
            <IconChevronLeft size={15} />
            <span>Anterior</span>
          </button>
          <span className="num">
            Página {page} de {result.pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPage((value) => Math.min(result.pagination.totalPages, value + 1))}
            disabled={page >= result.pagination.totalPages}
          >
            <span>Siguiente</span>
            <IconChevronRight size={15} />
          </button>
        </div>
      )}
      <TransactionModal
        open={modalOpen}
        token={token}
        currency={currency}
        categories={categories}
        initialTransaction={editingTx}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
      />
    </section>
  );
}
