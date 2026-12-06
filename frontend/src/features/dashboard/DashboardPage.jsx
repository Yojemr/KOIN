import { useEffect, useMemo, useRef, useState } from 'react';
import { currentMonth, financeService, formatExpenseMoney, formatIncomeMoney, formatMoney, isPositiveAmount, percentageOf } from '../../shared/api/finance.service.js';
import {
  CategoryEmoji,
  IconArrowUpRight,
  IconBudgets,
  IconPlus,
  IconSliders,
  IconWand,
} from '../../shared/ui/Icons.jsx';
import { TransactionModal } from '../../shared/ui/TransactionModal.jsx';
import { DashboardFilterModal } from './DashboardFilterModal.jsx';
import BalanceDetail from './BalanceDetail.jsx';
import NoiseBlobs from './NoiseBlobs.jsx';
import './dashboard.css';
const DONUT_PALETTE = ['#2B2B2D', '#6E6E73', '#9A9AA0', '#B8B7B2', '#D4D3CE', '#4A4A4F'];
function monthLabel(month) {
  return new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${month}-01T12:00:00Z`),
  );
}
function shortDateGroupLabel(dateStr) {
  const date = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  const day = date.getDate();
  const monthRaw = new Intl.DateTimeFormat('es-CO', { month: 'short' }).format(date).replace('.', '');
  const monthCap = monthRaw.charAt(0).toUpperCase() + monthRaw.slice(1);
  const year = String(date.getFullYear()).slice(-2);
  return `${day} ${monthCap} ${year}`;
}
function monthEnd(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return `${month}-${String(new Date(year, monthNumber, 0).getDate()).padStart(2, '0')}`;
}
function toNumeric(value) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}
function ExpenseDonut({ categories, totalExpense, currency }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const segments = useMemo(() => {
    const total = toNumeric(totalExpense);
    if (total <= 0) return [];
    let offset = 0;
    return categories.map((cat, idx) => {
      const value = toNumeric(cat.expense);
      const ratio = Math.max(0, value / total);
      const length = ratio * circumference;
      const segment = {
        ...cat,
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
        percent: Math.round(ratio * 100),
        dasharray: `${Math.max(0, length - 2)} ${circumference}`,
        dashoffset: -offset,
      };
      offset += length;
      return segment;
    });
  }, [categories, totalExpense, circumference]);
  const active = activeIndex !== null ? segments[activeIndex] : null;
  return (
    <div className="donut-layout">
      <div className="donut-wrap">
        <svg viewBox="0 0 140 140" className="donut-svg" role="img" aria-label="Distribución de gastos por categoría">
          <circle cx="70" cy="70" r={radius} className="donut-track" />
          {segments.map((seg, idx) => (
            <circle
              key={seg.id}
              cx="70"
              cy="70"
              r={radius}
              className={`donut-segment ${activeIndex === idx ? 'is-focused' : ''}`}
              stroke={seg.color}
              strokeDasharray={seg.dasharray}
              strokeDashoffset={seg.dashoffset}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
            />
          ))}
        </svg>
        <div className="donut-center">
          <small>{active ? active.name : 'Total gastos'}</small>
          <strong className="num is-expense">
            {formatExpenseMoney(active ? active.expense : totalExpense, currency)}
          </strong>
          {active && <span className="num">{active.percent}%</span>}
        </div>
      </div>
      <div className="category-breakdown">
        {segments.map((category, idx) => (
          <div
            className={`category-line ${activeIndex === idx ? 'is-focused' : ''}`}
            key={category.id}
            onMouseEnter={() => setActiveIndex(idx)}
            onMouseLeave={() => setActiveIndex(null)}
          >
            <div className="category-line__top">
              <span className="category-line__label">
                <i className="legend-dot" style={{ background: category.color }} aria-hidden="true" />
                <strong>{category.name}</strong>
              </span>
              <span className="category-line__values num">
                <span className="is-expense">{formatExpenseMoney(category.expense, currency)}</span>
                <small>{category.percent}%</small>
              </span>
            </div>
            <div className="progress-bar">
              <i style={{ width: `${Math.max(3, category.percent)}%`, background: category.color }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export default function DashboardPage({ token, currency, baseBudget, darkMode = false, onNavigate, refreshKey = 0 }) {
  const [month] = useState(currentMonth);
  const [summary, setSummary] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('EXPENSE');
  const [editingTx, setEditingTx] = useState(null);
  const [initialDescription, setInitialDescription] = useState('');
  const [defaultYear, defaultMonth] = month.split('-');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const filterTriggerRef = useRef(null);
  const [balanceDetailOpen, setBalanceDetailOpen] = useState(false);
  const [filters, setFilters] = useState({
    month: defaultMonth,
    year: defaultYear,
    categoryId: '',
    type: '',
  });
  const hasActiveFilters = Boolean(
    filters.month !== defaultMonth || filters.year !== defaultYear || filters.categoryId || filters.type,
  );
  const resetFilters = () => {
    setFilters({
      month: defaultMonth,
      year: defaultYear,
      categoryId: '',
      type: '',
    });
  };
  const reloadDashboard = () => setReloadKey((key) => key + 1);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    const txQuery = { page: 1, limit: 8 };
    if (filters.year) {
      if (filters.month) {
        const targetMonth = `${filters.year}-${filters.month}`;
        txQuery.from = `${targetMonth}-01`;
        txQuery.to = monthEnd(targetMonth);
      } else {
        txQuery.from = `${filters.year}-01-01`;
        txQuery.to = `${filters.year}-12-31`;
      }
    }
    if (filters.categoryId) txQuery.categoryId = filters.categoryId;
    if (filters.type) txQuery.type = filters.type;

    async function loadDashboard() {
      try {
        const [value, movements, categoryList] = await Promise.all([
          financeService.dashboard(token, month),
          financeService.transactions(token, txQuery),
          financeService.categories(token),
        ]);
        if (!current) return;
        setSummary(value);
        setRecentTransactions(movements.data ?? []);
        setCategories(categoryList ?? []);
      } catch (caught) {
        if (!current) return;
        setError(caught.message || 'No pudimos cargar el resumen.');
        setSummary(null);
        setRecentTransactions([]);
      } finally {
        if (current) setLoading(false);
      }
    }
    loadDashboard();
    return () => { current = false; };
  }, [token, month, refreshKey, reloadKey, filters]);
  const expenseCategories = useMemo(
    () =>
      (summary?.categories?.filter((category) => isPositiveAmount(category.expense)) ?? []).sort(
        (a, b) => toNumeric(b.expense) - toNumeric(a.expense),
      ),
    [summary],
  );
  const groupedTransactions = useMemo(() => {
    const groups = [];
    for (const tx of recentTransactions) {
      const label = shortDateGroupLabel(tx.date);
      const last = groups[groups.length - 1];
      if (last && last.date === tx.date) {
        last.items.push(tx);
      } else {
        groups.push({ date: tx.date, label, items: [tx] });
      }
    }
    return groups;
  }, [recentTransactions]);
  const openQuickModal = (type = 'EXPENSE', desc = '') => {
    setEditingTx(null);
    setModalType(type);
    setInitialDescription(desc);
    setModalOpen(true);
  };
  const openEditModal = (transaction) => {
    setEditingTx(transaction);
    setInitialDescription('');
    setModalOpen(true);
  };
  return (
    <section className="finance-page dashboard-focus">
      {error && (
        <div className="koin-alert" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reloadDashboard}>
            Reintentar
          </button>
        </div>
      )}
      <section
        className="hero-balance-card frosted-hero-surface hero-balance-card--openable"
        aria-label="Resumen de balance. Abrir detalle"
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-expanded={balanceDetailOpen}
        onClick={() => setBalanceDetailOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setBalanceDetailOpen(true);
          }
        }}
      >
        <NoiseBlobs
          className="hero-balance-card__noise"
          color1="var(--koin-hero-blob-1)"
          color2="var(--koin-hero-blob-2)"
          noiseVariant={darkMode ? 'dark' : 'light'}
          noiseOpacity={0.32}
          scale={0.9}
          blur={0}
        />
        <div className="hero-balance-card__top">
          <div className="hero-balance-card__stats">
            <div className="hero-mini-stat">
              <span>Ingresos</span>
              <strong className="num is-income">{loading ? '…' : formatIncomeMoney(summary?.income, currency)}</strong>
            </div>
            <div className="hero-mini-stat">
              <span>Gastos</span>
              <strong className="num is-expense">{loading ? '…' : formatExpenseMoney(summary?.expense, currency)}</strong>
            </div>
          </div>
        </div>
        <div className="hero-balance-card__bottom">
          <span className="hero-balance-card__label">total</span>
          {loading ? (
            <span className="loading-state-text" role="status">Cargando resumen…</span>
          ) : (
            <strong className="hero-balance-card__amount num">
              {error ? '—' : formatMoney(summary?.balance, currency)}
            </strong>
          )}
        </div>
      </section>
      <div className="quick-bar-mobile only-on-mobile" role="region" aria-label="Acción rápida">
        <div className="quick-nice-btn quick-nice-btn--wand" aria-hidden="true">
          <IconWand size={22} />
        </div>
        <button
          type="button"
          className="quick-nice-btn quick-nice-btn--add"
          aria-label="Añadir movimiento"
          title="Nuevo movimiento"
          onClick={() => openQuickModal('EXPENSE', '')}
        >
          <IconPlus size={22} />
        </button>
      </div>
      <div className="quick-bar hide-on-mobile" role="region" aria-label="Funcionalidad de inteligencia artificial pendiente">
        <div className="quick-bar__input-wrap">
          <span className="quick-bar__placeholder" aria-hidden="true">Chatea conmigo</span>
          <span className="quick-bar__spark" aria-hidden="true">
            <IconWand size={18} />
          </span>
        </div>
        <button
          type="button"
          className="quick-bar__add"
          aria-label="Añadir movimiento"
          title="Nuevo movimiento"
          onClick={() => openQuickModal('EXPENSE', '')}
        >
          <IconPlus size={18} />
        </button>
      </div>
      <div className="dashboard-section-heading">
        <h2>Movimientos</h2>
        <button
          type="button"
          ref={filterTriggerRef}
          className={`filter-pill-btn ${hasActiveFilters ? 'is-active' : ''}`}
          onClick={() => setFilterModalOpen(true)}
          aria-expanded={filterModalOpen}
          aria-haspopup="dialog"
        >
          <IconSliders size={15} />
          <span>Filtros</span>
        </button>
      </div>
      <section className="clean-movements-section" aria-live="polite">
        {loading ? (
          <p className="loading-state-text" role="status">Cargando movimientos…</p>
        ) : groupedTransactions.length ? (
          groupedTransactions.map((group) => (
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
                      onClick={() => openEditModal(transaction)}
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
          ))
        ) : (
          <div className="clean-empty-box">
            <p>
              {hasActiveFilters
                ? 'No hay movimientos con los filtros seleccionados'
                : `Aún no hay movimientos en ${monthLabel(month)}`}
            </p>
            {hasActiveFilters ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                Limpiar filtros
              </button>
            ) : (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => openQuickModal('EXPENSE')}>
                Registrar primer movimiento
              </button>
            )}
          </div>
        )}
      </section>
      <div className="dashboard-insights-grid">
        <section className="clean-panel">
          <div className="panel-heading">
            <div>
              <h2>Gastos por categoría</h2>
              <p>Distribución en {monthLabel(month)}</p>
            </div>
            <button type="button" className="filter-pill-btn" onClick={() => onNavigate('categories')}>
              Categorías
            </button>
          </div>
          {loading ? (
            <p className="loading-state-text" role="status">Cargando gastos…</p>
          ) : expenseCategories.length ? (
            <ExpenseDonut
              categories={expenseCategories}
              totalExpense={summary?.expense}
              currency={currency}
            />
          ) : (
            !error && (
              <div className="empty-copy">
                Cuando registres gastos en este mes verás aquí el desglose por categoría.
              </div>
            )
          )}
        </section>
        <section className="clean-panel">
          <div className="panel-heading">
            <div>
              <h2>Presupuestos</h2>
              <p>Límites del mes</p>
            </div>
            <button
              type="button"
              className="filter-pill-btn"
              aria-label="Ver presupuestos"
              onClick={() => onNavigate('budgets')}
            >
              <span>Gestionar</span>
              <IconArrowUpRight size={13} />
            </button>
          </div>
          {loading ? (
            <p className="loading-state-text" role="status">Cargando presupuestos…</p>
          ) : summary?.budgets?.length ? (
            <div className="budget-preview-list">
              {summary.budgets.slice(0, 4).map((budget) => {
                const percent = percentageOf(budget.consumed, budget.amountLimit);
                const nearLimit = !budget.overLimit && percent >= 80;
                return (
                  <div className="budget-line" key={budget.id}>
                    <div className="category-line__top">
                      <span className="budget-line__name">
                        <CategoryEmoji name={budget.category.name} />
                        <strong>{budget.category.name}</strong>
                        <span
                          className={`mini-badge ${
                            budget.overLimit
                              ? 'mini-badge--danger'
                              : nearLimit
                                ? 'mini-badge--warn'
                                : 'mini-badge--ok'
                          }`}
                        >
                          {budget.overLimit ? 'Excedido' : `${Math.round(percent)}%`}
                        </span>
                      </span>
                      <span className={`num ${budget.overLimit ? 'text-danger' : ''}`}>
                        <span className="is-expense">{formatExpenseMoney(budget.consumed, currency)}</span>{' '}
                        <small>/ {formatMoney(budget.amountLimit, currency)}</small>
                      </span>
                    </div>
                    <div
                      className={`progress-bar ${
                        budget.overLimit ? 'progress-danger' : nearLimit ? 'progress-warn' : ''
                      }`}
                    >
                      <i style={{ width: `${Math.min(100, percent)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            !error && (
              <div className="empty-copy empty-copy--spaced">
                <span className="empty-copy__icon" aria-hidden="true">
                  <IconBudgets size={18} />
                </span>
                <span>Aún no has definido límites mensuales para tus categorías.</span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('budgets')}>
                  Crear presupuesto
                </button>
              </div>
            )
          )}
        </section>
      </div>
      <TransactionModal
        open={modalOpen}
        token={token}
        currency={currency}
        categories={categories}
        initialTransaction={editingTx}
        initialType={modalType}
        initialDescription={initialDescription}
        onClose={() => setModalOpen(false)}
        onSaved={reloadDashboard}
      />
      {balanceDetailOpen && (
        <BalanceDetail
          token={token}
          currency={currency}
          baseBudget={baseBudget}
          darkMode={darkMode}
          onClose={() => setBalanceDetailOpen(false)}
        />
      )}
      <DashboardFilterModal
        open={filterModalOpen}
        originElement={filterTriggerRef.current}
        filters={filters}
        categories={categories}
        hasActiveFilters={hasActiveFilters}
        onChange={setFilters}
        onReset={resetFilters}
        onClose={() => setFilterModalOpen(false)}
      />
    </section>
  );
}
