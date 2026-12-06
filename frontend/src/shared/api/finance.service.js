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
export function formatMoney(value, currency = 'COP') {
  const raw = String(value ?? '0').trim();
  const negative = raw.startsWith('-');
  const [wholeText = '0', fractionText = ''] = (negative ? raw.slice(1) : raw).split('.');
  const code = /^[A-Za-z]{3}$/.test(currency) ? currency.toUpperCase() : 'XXX';
  let formatter;
  try { formatter = new Intl.NumberFormat('es-CO', { style: 'currency', currency: code }); }
  catch { formatter = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'XXX' }); }
  const digits = formatter.resolvedOptions().maximumFractionDigits;
  const padded = BigInt((fractionText + '0000').slice(0, 4));
  const precision = 10n ** BigInt(4 - digits);
  const rounded = (BigInt(wholeText || '0') * 10000n + padded + precision / 2n) / precision;
  const scale = 10n ** BigInt(digits);
  const whole = rounded / scale;
  const fraction = (rounded % scale).toString().padStart(digits, '0');
  const partsValue = negative ? (whole === 0n ? -0 : -whole) : whole;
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
  const [whole = '0', fraction = ''] = String(value ?? '0').replace(/^-/, '').split('.');
  return BigInt(whole || '0') * 10000n + BigInt((fraction + '0000').slice(0, 4)) > 0n;
}
export function percentageOf(value, total) {
  const toUnits = (amount) => {
    const [whole = '0', fraction = ''] = String(amount ?? '0').replace(/^-/, '').split('.');
    return BigInt(whole || '0') * 10000n + BigInt((fraction + '0000').slice(0, 4));
  };
  const denominator = toUnits(total);
  if (denominator === 0n) return 0;
  const basisPoints = (toUnits(value) * 10000n) / denominator;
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
