import { useEffect, useState } from 'react';
import { financeService, formatExpenseMoney, formatIncomeMoney, formatMoney } from '../../shared/api/finance.service.js';
import { IconClose } from '../../shared/ui/Icons.jsx';
import { ModalPortal } from '../../shared/ui/ModalPortal.jsx';
import { SelectField } from '../../shared/ui/SelectField.jsx';
import NoiseBlobs from './NoiseBlobs.jsx';
const MONTHS = [
  ['01', 'Enero'],
  ['02', 'Febrero'],
  ['03', 'Marzo'],
  ['04', 'Abril'],
  ['05', 'Mayo'],
  ['06', 'Junio'],
  ['07', 'Julio'],
  ['08', 'Agosto'],
  ['09', 'Septiembre'],
  ['10', 'Octubre'],
  ['11', 'Noviembre'],
  ['12', 'Diciembre'],
];
function toUnits(value) {
  const raw = String(value ?? '0').trim();
  const negative = raw.startsWith('-');
  const [whole = '0', fraction = ''] = (negative ? raw.slice(1) : raw).split('.');
  const units = BigInt(whole || '0') * 10000n + BigInt((fraction + '0000').slice(0, 4));
  return negative ? -units : units;
}
function fromUnits(value) {
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  const fraction = (absolute % 10000n).toString().padStart(4, '0').replace(/0+$/, '');
  return `${negative ? '-' : ''}${absolute / 10000n}${fraction ? `.${fraction}` : ''}`;
}
function rangeFor(month, year) {
  if (month) {
    const lastDay = new Date(Number(year), Number(month), 0).getDate();
    return {
      from: `${year}-${month}-01`,
      to: `${year}-${month}-${String(lastDay).padStart(2, '0')}`,
    };
  }
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}
async function loadTransactions(token, from, to) {
  const limit = 100;
  const firstPage = await financeService.transactions(token, { from, to, page: 1, limit });
  const rows = [...(firstPage.data ?? [])];
  const totalPages = firstPage.pagination?.totalPages ?? 1;
  for (let page = 2; page <= totalPages; page += 1) {
    const result = await financeService.transactions(token, { from, to, page, limit });
    rows.push(...(result.data ?? []));
  }
  return rows;
}
export default function BalanceDetail({ token, currency, baseBudget, darkMode, onClose }) {
  const currentYear = new Date().getFullYear();
  const [month, setMonth] = useState(String(new Date().getMonth() + 1).padStart(2, '0'));
  const [year, setYear] = useState(String(currentYear));
  const [totals, setTotals] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    const { from, to } = rangeFor(month, year);
    async function loadPeriod() {
      setLoading(true);
      setError('');
      try {
        const rows = await loadTransactions(token, from, to);
        const income = rows
          .filter((transaction) => transaction.type === 'INCOME')
          .reduce((sum, transaction) => sum + toUnits(transaction.amount), 0n);
        const expense = rows
          .filter((transaction) => transaction.type === 'EXPENSE')
          .reduce((sum, transaction) => sum + toUnits(transaction.amount), 0n);
        if (!cancelled) {
          setTotals({ income: fromUnits(income), expense: fromUnits(expense), balance: fromUnits(income - expense) });
        }
      } catch (caught) {
        if (!cancelled) {
          setTotals(null);
          setError(caught.message || 'No pudimos cargar el detalle del balance.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadPeriod();
    return () => {
      cancelled = true;
    };
  }, [token, month, year]);
  const years = Array.from({ length: 7 }, (_, index) => String(currentYear + 1 - index));
  const money = (value) => (loading ? '…' : error ? '—' : formatMoney(value ?? '0', currency));
  return (
    <ModalPortal onClose={onClose}>
      <section className={`balance-detail-screen ${darkMode ? 'theme-dark' : ''}`} role="dialog" aria-modal="true" aria-label="Detalle del balance">
        <NoiseBlobs
          className="balance-detail-screen__noise"
          color1="var(--theme-hero-blob-1, var(--md-sys-color-primary-container, #b7f0d4))"
          color2="var(--theme-hero-blob-2, var(--md-sys-color-tertiary-container, #d7f5e5))"
          noiseVariant={darkMode ? 'dark' : 'light'}
          noiseOpacity={0.32}
          scale={0.9}
          blur={0}
        />
        <div className="balance-detail__content">
          <header className="balance-detail__toolbar">
            <button type="button" className="balance-detail__close" aria-label="Cerrar detalle del balance" data-modal-close>
              <IconClose size={16} />
            </button>
            <div className="balance-detail__filters" aria-label="Filtrar balance por periodo">
              <SelectField
                label="Mes"
                variant="pill"
                showLabel={false}
                className="balance-detail__select"
                menuClassName="balance-detail-month-menu"
                menuPlacement="above"
                value={month}
                onChange={setMonth}
                options={[{ value: '', label: 'Todos' }, ...MONTHS.map(([value, label]) => ({ value, label }))]}
              />
              <SelectField
                label="Año"
                variant="pill"
                showLabel={false}
                className="balance-detail__select"
                menuClassName="balance-detail-year-menu"
                menuPlacement="above"
                value={year}
                onChange={setYear}
                options={years.map((value) => ({ value, label: value }))}
              />
            </div>
          </header>
          <div className="balance-detail__data" aria-live="polite">
            <section className="balance-detail__total" aria-label="Balance del periodo">
              <span>total</span>
              <strong className="num">{money(totals?.balance)}</strong>
            </section>
            {error && <p className="balance-detail__error" role="alert">{error}</p>}
            <div className="balance-detail__totals">
              <article className="balance-detail__total-card balance-detail__total-card--income">
                <span>Ingresos</span>
                <strong className="num is-income">{loading ? '…' : error ? '—' : formatIncomeMoney(totals?.income ?? '0', currency)}</strong>
              </article>
              <article className="balance-detail__total-card balance-detail__total-card--expense">
                <span>Gastos</span>
                <strong className="num is-expense">{loading ? '…' : error ? '—' : formatExpenseMoney(totals?.expense ?? '0', currency)}</strong>
              </article>
            </div>
          </div>
        </div>
      </section>
    </ModalPortal>
  );
}
