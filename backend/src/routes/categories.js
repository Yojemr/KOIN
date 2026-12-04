import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { id } from '../lib/schemas.js';
import { requireAuth } from '../middleware/auth.js';

export const categoriesRouter = Router();
categoriesRouter.use(requireAuth);

const bodySchema = z.object({ name: z.string().trim().min(1).max(50) });
const select = { id: true, name: true, createdAt: true, updatedAt: true };

async function assertNameFree(userId, name, exceptId) {
  const dup = await prisma.category.findFirst({
    where: { userId, name, ...(exceptId && { NOT: { id: exceptId } }) },
    select: { id: true },
  });
  if (dup) throw new AppError(409, 'CONFLICT', 'Ya tienes una categoría con ese nombre');
}

categoriesRouter.get('/', async (req, res) => {
  const data = await prisma.category.findMany({
    where: { userId: req.userId },
    orderBy: { name: 'asc' },
    select,
  });
  res.json({ data });
});

categoriesRouter.post('/', async (req, res) => {
  const { name } = bodySchema.parse(req.body);
  await assertNameFree(req.userId, name);
  const category = await prisma.category.create({ data: { userId: req.userId, name }, select });
  res.status(201).json(category);
});

categoriesRouter.get('/:id', async (req, res) => {
  const category = await prisma.category.findFirst({
    where: { id: id.parse(req.params.id), userId: req.userId },
    select,
  });
  if (!category) throw new AppError(404, 'NOT_FOUND', 'Categoría no encontrada');
  res.json(category);
});

categoriesRouter.patch('/:id', async (req, res) => {
  const categoryId = id.parse(req.params.id);
  const { name } = bodySchema.parse(req.body);
  await assertNameFree(req.userId, name, categoryId);
  const category = await prisma.category.update({
    where: { id: categoryId, userId: req.userId },
    data: { name },
    select,
  });
  res.json(category);
});

categoriesRouter.delete('/:id', async (req, res) => {
  const categoryId = id.parse(req.params.id);
  const owned = await prisma.category.findFirst({
    where: { id: categoryId, userId: req.userId },
    select: { id: true },
  });
  if (!owned) throw new AppError(404, 'NOT_FOUND', 'Categoría no encontrada');

  const used = await prisma.transaction.count({ where: { categoryId, userId: req.userId } });
  if (used > 0) {
    throw new AppError(409, 'CONFLICT', 'La categoría tiene transacciones; reasígnalas o elimínalas primero');
  }

  await prisma.category.delete({ where: { id: categoryId, userId: req.userId } });
  res.status(204).end();
});
