import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { AppError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { signToken } from '../middleware/auth.js';
import { publicUser } from './users.js';

export const authRouter = Router();

const email = z.string().trim().toLowerCase().email().max(254);

const registerSchema = z.object({
  email,
  name: z.string().trim().min(1).max(100),
  password: z.string().min(8).max(72), // bcrypt ignora lo que pase de 72 bytes
});

const loginSchema = z.object({ email, password: z.string().min(1).max(72) });

// Hash falso para igualar el tiempo de respuesta cuando el email no existe.
const DUMMY_HASH = bcrypt.hashSync('koin-dummy-password', 10);

authRouter.post('/register', async (req, res) => {
  const { email, name, password } = registerSchema.parse(req.body);

  const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) throw new AppError(409, 'CONFLICT', 'El email ya está registrado');

  const user = await prisma.user.create({
    data: { email, name, passwordHash: await bcrypt.hash(password, 10) },
    select: publicUser,
  });

  res.status(201).json({ token: signToken(user.id), user });
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new AppError(401, 'UNAUTHORIZED', 'Credenciales inválidas');

  const { passwordHash: _omit, ...safe } = user;
  res.json({ token: signToken(user.id), user: safe });
});
