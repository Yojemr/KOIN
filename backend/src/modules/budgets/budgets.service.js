import { HttpError } from '../../http-errors.js';
const SELECT = {
  id: true, categoryId: true, month: true, limit: true, createdAt: true, updatedAt: true,
  category: { select: { id: true, name: true } },
};
function missingBudget() { return new HttpError(404, 'BUDGET_NOT_FOUND', 'El presupuesto no existe.'); }
function missingCategory() { return new HttpError(422, 'CATEGORY_NOT_FOUND', 'La categoría no existe o no pertenece al usuario.'); }
function mapError(error) {
  if (error?.code === 'P2002') return new HttpError(409, 'CONFLICT', 'Ya existe un presupuesto para esa categoría y mes.');
  if (error?.code === 'P2003') return missingCategory();
  if (error?.code === 'P2025') return missingBudget();
  return error;
}
function monthEnd(month) {
  return new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0));
}
function units(value) {
  const [whole, fraction = ''] = value.toString().split('.');
  return BigInt(whole) * 10000n + BigInt((fraction + '0000').slice(0, 4));
}
function decimal(value) {
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  const fraction = (absolute % 10000n).toString().padStart(4, '0').replace(/0+$/, '');
  return `${negative ? '-' : ''}${absolute / 10000n}${fraction ? `.${fraction}` : ''}`;
}
function serialize(budget, consumed) {
  const limit = units(budget.limit);
  const overLimit = consumed > limit;
  return {
    id: budget.id,
    category: budget.category,
    month: budget.month.toISOString().slice(0, 7),
    amountLimit: budget.limit.toString(),
    consumed: decimal(consumed),
    remaining: decimal(limit - consumed),
    overLimit,
    createdAt: budget.createdAt.toISOString(),
    updatedAt: budget.updatedAt.toISOString(),
  };
}
async function consumptionByCategory(prisma, userId, month, categoryIds) {
  if (!categoryIds.length) return new Map();
  const aggregates = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: {
      userId,
      categoryId: { in: categoryIds },
      type: 'EXPENSE',
      date: { gte: month, lte: monthEnd(month) },
    },
    _sum: { amount: true },
  });
  return new Map(aggregates.map((row) => [row.categoryId, units(row._sum.amount ?? 0)]));
}
export async function listBudgets(prisma, userId, month) {
  const where = { userId, ...(month ? { month: month.date } : {}) };
  const budgets = await prisma.budget.findMany({ where, select: SELECT, orderBy: [{ month: 'desc' }, { category: { name: 'asc' } }] });
  const groups = new Map();
  for (const budget of budgets) {
    const key = budget.month.toISOString().slice(0, 10);
    if (!groups.has(key)) groups.set(key, { month: budget.month, budgets: [] });
    groups.get(key).budgets.push(budget);
  }
  const data = [];
  for (const { month: budgetMonth, budgets: rows } of groups.values()) {
    const consumption = await consumptionByCategory(prisma, userId, budgetMonth, rows.map((row) => row.categoryId));
    data.push(...rows.map((row) => serialize(row, consumption.get(row.categoryId) ?? 0n)));
  }
  return { data };
}
export async function getBudget(prisma, userId, id) {
  const budget = await prisma.budget.findFirst({ where: { id, userId }, select: SELECT });
  if (!budget) throw missingBudget();
  const consumption = await consumptionByCategory(prisma, userId, budget.month, [budget.categoryId]);
  return serialize(budget, consumption.get(budget.categoryId) ?? 0n);
}
export async function createBudget(prisma, userId, input) {
  try {
    const category = await prisma.category.findFirst({ where: { id: input.categoryId, userId }, select: { id: true } });
    if (!category) throw missingCategory();
    const consumption = await consumptionByCategory(prisma, userId, input.month.date, [input.categoryId]);
    const budget = await prisma.budget.create({
      data: { userId, categoryId: input.categoryId, month: input.month.date, limit: input.amountLimit },
      select: SELECT,
    });
    return serialize(budget, consumption.get(budget.categoryId) ?? 0n);
  } catch (error) { throw mapError(error); }
}
export async function updateBudget(prisma, userId, id, changes) {
  const existing = await prisma.budget.findFirst({ where: { id, userId }, select: { id: true } });
  if (!existing) throw missingBudget();
  if (changes.categoryId) {
    const category = await prisma.category.findFirst({ where: { id: changes.categoryId, userId }, select: { id: true } });
    if (!category) throw missingCategory();
  }
  const data = {};
  if (changes.categoryId) data.categoryId = changes.categoryId;
  if (changes.month) data.month = changes.month.date;
  if (changes.amountLimit !== undefined) data.limit = changes.amountLimit;
  try {
    const budget = await prisma.budget.update({ where: { id, userId }, data, select: SELECT });
    const consumption = await consumptionByCategory(prisma, userId, budget.month, [budget.categoryId]);
    return serialize(budget, consumption.get(budget.categoryId) ?? 0n);
  } catch (error) { throw mapError(error); }
}
export async function deleteBudget(prisma, userId, id) {
  const { count } = await prisma.budget.deleteMany({ where: { id, userId } });
  if (!count) throw missingBudget();
}
