import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { moneyNonNegative } from '../lib/schemas.js';
import { requireAuth } from '../middleware/auth.js';

export const publicUser = {
  id: true,
  email: true,
  name: true,
  currency: true,
  baseBudget: true,
  createdAt: true,
  updatedAt: true,
};

export const usersRouter = Router();
usersRouter.use(requireAuth);

const updateSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, 'Código ISO de 3 letras'),
    baseBudget: moneyNonNegative.nullable(),
  })
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Envía al menos un campo');

usersRouter.get('/me', async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.userId },
    select: publicUser,
  });
  res.json(user);
});

usersRouter.patch('/me', async (req, res) => {
  const data = updateSchema.parse(req.body);
  const user = await prisma.user.update({
    where: { id: req.userId },
    data,
    select: publicUser,
  });
  res.json(user);
});

// Borra el usuario y, por ON DELETE CASCADE, sus categorías y transacciones.
usersRouter.delete('/me', async (req, res) => {
  await prisma.user.delete({ where: { id: req.userId } });
  res.status(204).end();
});
