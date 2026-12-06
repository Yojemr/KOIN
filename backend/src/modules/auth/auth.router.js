import express from 'express';
import { HttpError } from '../../http-errors.js';
import {
  createToken,
  hashPassword,
  toPublicUser,
  verifyPassword,
} from './auth.service.js';
import { validateLogin, validateRegister } from './auth.validation.js';
const PUBLIC_USER_FIELDS = {
  id: true,
  email: true,
  name: true,
  role: true,
  currency: true,
  baseBudget: true,
  createdAt: true,
  updatedAt: true,
};
let dummyHashPromise;
function getDummyHash() {
  dummyHashPromise ??= hashPassword('contraseña-ficticia-para-comparar');
  return dummyHashPromise;
}
export function createAuthRouter({ jwtSecret, jwtExpiresIn = '7d' }) {
  const router = express.Router();
  router.post('/register', async (request, response) => {
    const input = validateRegister(request.body);
    const prisma = request.app.locals.prisma;
    const passwordHash = await hashPassword(input.password);
    let user;
    try {
      user = await prisma.user.create({
        data: {
          email: input.email,
          name: input.name,
          passwordHash,
          currency: input.currency,
          baseBudget: input.baseBudget,
        },
        select: PUBLIC_USER_FIELDS,
      });
    } catch (error) {
      if (error?.code === 'P2002') {
        throw new HttpError(409, 'EMAIL_TAKEN', 'Ya existe una cuenta con ese correo.');
      }
      throw error;
    }
    const token = await createToken(user.id, { secret: jwtSecret, expiresIn: jwtExpiresIn });
    response.status(201).json({ data: { token, user: toPublicUser(user) } });
  });
  router.post('/login', async (request, response) => {
    const input = validateLogin(request.body);
    const prisma = request.app.locals.prisma;
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      select: { ...PUBLIC_USER_FIELDS, passwordHash: true },
    });
    const validPassword = user
      ? await verifyPassword(input.password, user.passwordHash)
      : await verifyPassword(input.password, await getDummyHash());
    if (!user || !validPassword) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'El correo o la contraseña no son correctos.');
    }
    const { passwordHash: _passwordHash, ...publicUser } = user;
    const token = await createToken(user.id, { secret: jwtSecret, expiresIn: jwtExpiresIn });
    response.json({ data: { token, user: toPublicUser(publicUser) } });
  });
  return router;
}
