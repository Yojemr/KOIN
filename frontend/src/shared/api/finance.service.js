import { requestApi } from './client.js';
const requestFinance = requestApi;
function createFinanceService(request = requestFinance) {
  return {
    dashboard: async (token, requestedMonth) => (await request('dashboard', { token, query: { month: requestedMonth } })).data,
    categories: async (token) => (await request('categories', { token })).data,
    createCategory: async (token, name) => (await request('categories', { method: 'POST', token, body: { name } })).data,
    updateCategory: async (token, id, name) => (await request(`categories/${id}`, { method: 'PATCH', token, body: { name } })).data,
    deleteCategory: (token, id) => request(`categories/${id}`, { method: 'DELETE', token }),
    transactions: async (token, query = {}) => request('transactions', { token, query }),
    createTransaction: async (token, body) => (await request('transactions', { method: 'POST', token, body })).data,
    updateTransaction: async (token, id, body) => (await request(`transactions/${id}`, { method: 'PATCH', token, body })).data,
    deleteTransaction: (token, id) => request(`transactions/${id}`, { method: 'DELETE', token }),
    budgets: async (token, requestedMonth) => (await request('budgets', { token, query: { month: requestedMonth } })).data,
    createBudget: async (token, body) => (await request('budgets', { method: 'POST', token, body })).data,
    updateBudget: async (token, id, body) => (await request(`budgets/${id}`, { method: 'PATCH', token, body })).data,
    deleteBudget: (token, id) => request(`budgets/${id}`, { method: 'DELETE', token }),
    adminUsers: async (token) => (await request('admin/users', { token })).data,
    updateUserRole: async (token, id, role) => (await request(`admin/users/${id}/role`, { method: 'PATCH', token, body: { role } })).data,
  };
}
export const financeService = createFinanceService();
export function amountToUnits(value) {
  const raw = String(value ?? '0').trim();
  const [whole, fraction = ''] = raw.replace(/^[+-]/, '').split('.');
  const units = BigInt(whole || '0') * 10000n + BigInt((fraction + '0000').slice(0, 4));
  return raw.startsWith('-') ? -units : units;
}
export function unitsToAmount(units) {
  const absolute = units < 0n ? -units : units;
  const fraction = (absolute % 10000n).toString().padStart(4, '0').replace(/0+$/, '');
  return `${units < 0n ? '-' : ''}${absolute / 10000n}${fraction ? `.${fraction}` : ''}`;
}
export function formatMoney(value, currency = 'COP', divisor = 1) {
  const raw = String(value ?? '0').trim();
  const units = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) ? amountToUnits(raw) : 0n;
  const negative = units < 0n;
  const code = /^[A-Za-z]{3}$/.test(currency) ? currency.toUpperCase() : 'XXX';
  let formatter;
  try { formatter = new Intl.NumberFormat('es-CO', { style: 'currency', currency: code }); }
  catch { formatter = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'XXX' }); }
  const digits = formatter.resolvedOptions().maximumFractionDigits;
  const scale = 10n ** BigInt(digits);
  const denominator = 10000n * BigInt(divisor);
  const absolute = negative ? -units : units;
  const rounded = (absolute * scale + denominator / 2n) / denominator;
  const whole = rounded / scale;
  const fraction = (rounded % scale).toString().padStart(digits, '0');
  const partsValue = negative && rounded > 0n ? (whole === 0n ? -0 : -whole) : whole;
  return formatter.formatToParts(partsValue).map((part) => part.type === 'fraction' ? fraction : part.value).join('');
}
export function formatExpenseMoney(value, currency = 'COP') {
  const amount = String(value ?? '0').trim().replace(/^[+-]/, '');
  return '-' + formatMoney(amount, currency);
}
export function formatIncomeMoney(value, currency = 'COP') {
  const amount = String(value ?? '0').trim().replace(/^[+-]/, '');
  return '+' + formatMoney(amount, currency);
}
export function isPositiveAmount(value) {
  return amountToUnits(value) > 0n;
}
export function percentageOf(value, total) {
  const denominator = amountToUnits(total);
  if (denominator === 0n) return 0;
  const basisPoints = (amountToUnits(value) * 10000n) / denominator;
  return Number(basisPoints > 10000n ? 10000n : basisPoints) / 100;
}
export function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}
export function currentDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
