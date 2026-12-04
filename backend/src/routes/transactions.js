import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { dateString, id, moneyPositive, transactionType } from '../lib/schemas.js';
import { requireAuth } from '../middleware/auth.js';

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

const include = { category: { select: { id: true, name: true } } };

const createSchema = z.object({
  type: transactionType,
  amount: moneyPositive,
  description: z.string().trim().min(1).max(200),
  date: dateString,
  categoryId: id,
});

const updateSchema = createSchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Envía al menos un campo');

const listSchema = z.object({
  from: dateString.optional(),
  to: dateString.optional(),
  type: transactionType.optional(),
  categoryId: id.optional(),
  q: z.string().trim().min(1).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// "to" con solo fecha es inclusivo: incluye todo ese día.
function dateRange(from, to) {
  const range = {};
  if (from) range.gte = new Date(from);
  if (to) {
    if (DATE_ONLY.test(to)) {
      const end = new Date(to);
      end.setUTCDate(end.getUTCDate() + 1);
      range.lt = end;
    } else {
      range.lte = new Date(to);
    }
  }
  return range;
}

async function assertOwnCategory(userId, categoryId) {
  const found = await prisma.category.findFirst({
    where: { id: categoryId, userId },
    select: { id: true },
  });
  if (!found) throw new AppError(404, 'NOT_FOUND', 'Categoría no encontrada');
}

transactionsRouter.get('/', async (req, res) => {
  const { from, to, type, categoryId, q, limit, offset } = listSchema.parse(req.query);
  const range = dateRange(from, to);

  const where = {
    userId: req.userId,
    ...(type && { type }),
    ...(categoryId && { categoryId }),
    ...(q && { description: { contains: q, mode: 'insensitive' } }),
    ...(Object.keys(range).length > 0 && { date: range }),
  };

  const [data, total] = await prisma.$transaction([
    prisma.transaction.findMany({
      where,
      include,
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
      take: limit,
      skip: offset,
    }),
    prisma.transaction.count({ where }),
  ]);

  res.json({ data, total, limit, offset });
});

transactionsRouter.post('/', async (req, res) => {
  const body = createSchema.parse(req.body);
  await assertOwnCategory(req.userId, body.categoryId);

  const transaction = await prisma.transaction.create({
    data: { ...body, date: new Date(body.date), userId: req.userId },
    include,
  });
  res.status(201).json(transaction);
});

transactionsRouter.get('/:id', async (req, res) => {
  const transaction = await prisma.transaction.findFirst({
    where: { id: id.parse(req.params.id), userId: req.userId },
    include,
  });
  if (!transaction) throw new AppError(404, 'NOT_FOUND', 'Transacción no encontrada');
  res.json(transaction);
});

transactionsRouter.patch('/:id', async (req, res) => {
  const transactionId = id.parse(req.params.id);
  const body = updateSchema.parse(req.body);
  if (body.categoryId) await assertOwnCategory(req.userId, body.categoryId);

  const transaction = await prisma.transaction.update({
    where: { id: transactionId, userId: req.userId },
    data: { ...body, ...(body.date && { date: new Date(body.date) }) },
    include,
  });
  res.json(transaction);
});

transactionsRouter.delete('/:id', async (req, res) => {
  await prisma.transaction.delete({
    where: { id: id.parse(req.params.id), userId: req.userId },
  });
  res.status(204).end();
});
