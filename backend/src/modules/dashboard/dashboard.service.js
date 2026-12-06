import { HttpError } from '../../http-errors.js';
import { listBudgets } from '../budgets/budgets.service.js';
function monthRange(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(value ?? '');
  if (!match || Number(match[1]) < 1900 || Number(match[1]) > 2100 || Number(match[2]) < 1 || Number(match[2]) > 12) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'El mes debe usar el formato YYYY-MM y estar entre 1900-01 y 2100-12.', [{ field: 'month', message: 'El mes no es válido.' }]);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  return {
    text: `${match[1]}-${match[2]}`,
    from: new Date(Date.UTC(year, month - 1, 1)),
    to: new Date(Date.UTC(year, month, 0)),
  };
}
function units(value) {
  const [whole, fraction = ''] = value.toString().split('.');
  return BigInt(whole) * 10000n + BigInt((fraction + '0000').slice(0, 4));
}
function decimal(value) {
  const absolute = value < 0n ? -value : value;
  const fraction = (absolute % 10000n).toString().padStart(4, '0').replace(/0+$/, '');
  return `${value < 0n ? '-' : ''}${absolute / 10000n}${fraction ? `.${fraction}` : ''}`;
}
export async function getDashboard(prisma, userId, rawMonth) {
  const month = monthRange(rawMonth);
  const where = { userId, date: { gte: month.from, lte: month.to } };
  const [rows, categories, budgets] = await Promise.all([
    prisma.transaction.groupBy({ by: ['categoryId', 'type'], where, _sum: { amount: true } }),
    prisma.category.findMany({ where: { userId }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    listBudgets(prisma, userId, { date: month.from }),
  ]);
  let income = 0n;
  let expense = 0n;
  const totals = new Map();
  for (const row of rows) {
    const amount = units(row._sum.amount ?? 0);
    if (row.type === 'INCOME') income += amount;
    else expense += amount;
    const category = totals.get(row.categoryId) ?? { income: 0n, expense: 0n };
    category[row.type === 'INCOME' ? 'income' : 'expense'] += amount;
    totals.set(row.categoryId, category);
  }
  return {
    data: {
      month: month.text,
      income: decimal(income),
      expense: decimal(expense),
      balance: decimal(income - expense),
      categories: categories.map((category) => {
        const values = totals.get(category.id) ?? { income: 0n, expense: 0n };
        return { ...category, income: decimal(values.income), expense: decimal(values.expense) };
      }).filter((category) => category.income !== '0' || category.expense !== '0'),
      budgets: budgets.data,
    },
  };
}
