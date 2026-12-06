import { Router } from 'express';
import { HttpError } from '../../http-errors.js';
import {
  FieldErrors, parseEnum, parseObject, parseUuid, rejectUnknownFields,
} from '../../validation.js';
import { createRequireAuth } from '../auth/require-auth.js';

function validateRoleBody(body) {
  const errors = new FieldErrors();
  const object = parseObject(body, { errors });
  if (object === undefined) errors.throwIfAny();
  rejectUnknownFields(object, ['role'], errors);
  const role = parseEnum(object.role, ['USER', 'ADMIN'], {
    field: 'role', label: 'El rol', errors,
  });
  errors.throwIfAny();
  return role;
}

function validateUserId(raw) {
  const errors = new FieldErrors();
  const id = parseUuid(raw, { field: 'id', label: 'El usuario', errors });
  errors.throwIfAny();
  return id;
}

export function createAdminRouter({ jwtSecret }) {
  const router = Router();
  router.use(createRequireAuth({ secret: jwtSecret }));
  router.use((request, _response, next) => {
    if (request.user.role !== 'ADMIN') return next(new HttpError(403, 'FORBIDDEN', 'Se requiere rol de administrador.'));
    next();
  });
  router.get('/users', async (request, response) => {
    const users = await request.app.locals.prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, currency: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    response.json({ data: users });
  });
  router.patch('/users/:id/role', async (request, response) => {
    const id = validateUserId(request.params.id);
    const role = validateRoleBody(request.body);
    if (id === request.user.id && role !== 'ADMIN') throw new HttpError(409, 'CONFLICT', 'No puedes quitarte tu propio rol de administrador.');
    const prisma = request.app.locals.prisma;
    let user;
    try {
      user = await prisma.$transaction(async (transaction) => {
        const current = await transaction.user.findUnique({ where: { id }, select: { id: true, role: true } });
        if (!current) throw new HttpError(404, 'NOT_FOUND', 'El usuario no existe.');
        if (current.role === 'ADMIN' && role !== 'ADMIN') {
          const admins = await transaction.user.count({ where: { role: 'ADMIN' } });
          if (admins <= 1) throw new HttpError(409, 'CONFLICT', 'Debe permanecer al menos un administrador.');
        }
        return transaction.user.update({
          where: { id }, data: { role },
          select: { id: true, name: true, email: true, role: true, currency: true, createdAt: true },
        });
      }, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (error?.code === 'P2034') {
        throw new HttpError(409, 'CONFLICT', 'El rol cambió al mismo tiempo. Vuelve a intentarlo.');
      }
      throw error;
    }
    response.json({ data: user });
  });
  return router;
}
