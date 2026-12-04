import { HttpError } from '../../http-errors.js';
import { serializeTransaction } from './transactions.serializer.js';

const CATEGORY_SELECT = { id: true, name: true };
const TRANSACTION_SELECT = {
  id: true,
  type: true,
  amount: true,
  description: true,
  date: true,
  createdAt: true,
  updatedAt: true,
  category: { select: CATEGORY_SELECT },
};

function transactionNotFound() {
  return new HttpError(404, 'TRANSACTION_NOT_FOUND', 'La transacción no existe o no pertenece al usuario.');
}

function categoryNotFound() {
  return new HttpError(
    422,
    'CATEGORY_NOT_FOUND',
    'La categoría indicada no existe o no pertenece al usuario.',
  );
}

function mapWriteError(error) {
  if (error?.code === 'P2003') return categoryNotFound();
  if (error?.code === 'P2025') return transactionNotFound();
  return error;
}

async function assertOwnedCategory(prisma, userId, categoryId) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
    select: { id: true },
  });

  if (!category) throw categoryNotFound();
}

function escapeLikePattern(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

function buildWhere(userId, filters) {
  const where = { userId };

  if (filters.type !== undefined) where.type = filters.type;
  if (filters.categoryId !== undefined) where.categoryId = filters.categoryId;

  if (filters.from !== undefined || filters.to !== undefined) {
    where.date = {};
    if (filters.from !== undefined) where.date.gte = filters.from.date;
    if (filters.to !== undefined) where.date.lte = filters.to.date;
  }

  if (filters.q !== undefined) {
    where.description = { contains: escapeLikePattern(filters.q), mode: 'insensitive' };
  }

  return where;
}

export async function listTransactions(prisma, userId, filters) {
  const where = buildWhere(userId, filters);
  const skip = (filters.page - 1) * filters.limit;

  const [transactions, total] = await prisma.$transaction([
    prisma.transaction.findMany({
      where,
      select: TRANSACTION_SELECT,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: filters.limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  return {
    data: transactions.map(serializeTransaction),
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / filters.limit),
    },
  };
}

export async function getTransaction(prisma, userId, id) {
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    select: TRANSACTION_SELECT,
  });

  if (!transaction) throw transactionNotFound();
  return serializeTransaction(transaction);
}

export async function createTransaction(prisma, userId, input) {
  await assertOwnedCategory(prisma, userId, input.categoryId);

  try {
    const transaction = await prisma.transaction.create({
      data: {
        userId,
        categoryId: input.categoryId,
        type: input.type,
        amount: input.amount,
        description: input.description,
        date: input.date.date,
      },
      select: TRANSACTION_SELECT,
    });

    return serializeTransaction(transaction);
  } catch (error) {
    throw mapWriteError(error);
  }
}

export async function updateTransaction(prisma, userId, id, changes) {
  const existing = await prisma.transaction.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) throw transactionNotFound();

  if (changes.categoryId !== undefined) {
    await assertOwnedCategory(prisma, userId, changes.categoryId);
  }

  const data = {};
  if (changes.type !== undefined) data.type = changes.type;
  if (changes.amount !== undefined) data.amount = changes.amount;
  if (changes.description !== undefined) data.description = changes.description;
  if (changes.date !== undefined) data.date = changes.date.date;
  if (changes.categoryId !== undefined) data.categoryId = changes.categoryId;

  try {
    const transaction = await prisma.transaction.update({
      where: { id },
      data,
      select: TRANSACTION_SELECT,
    });

    return serializeTransaction(transaction);
  } catch (error) {
    throw mapWriteError(error);
  }
}

export async function deleteTransaction(prisma, userId, id) {
  const { count } = await prisma.transaction.deleteMany({ where: { id, userId } });
  if (count === 0) throw transactionNotFound();
}