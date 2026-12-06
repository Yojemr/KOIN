import { Router } from 'express';
import { HttpError } from '../../http-errors.js';
import {
  FieldErrors, parseDecimalString, parseObject, parseText, rejectUnknownFields,
} from '../../validation.js';
import { toPublicUser } from '../auth/auth.service.js';
import { createRequireAuth } from '../auth/require-auth.js';
const fields = ['name', 'currency', 'baseBudget'];
const select = {
  id: true, email: true, name: true, currency: true, baseBudget: true,
  role: true,
  createdAt: true, updatedAt: true,
};
function validateUpdate(body) {
  const errors = new FieldErrors();
  const object = parseObject(body, { errors });
  if (object === undefined) errors.throwIfAny();
  rejectUnknownFields(object, fields, errors);
  if (Object.keys(object).length === 0) errors.add('body', 'Envía al menos un campo.');
  const data = {};
  if ('name' in object) {
    data.name = parseText(object.name, { field: 'name', label: 'El nombre', errors, max: 100 });
  }
  if ('currency' in object) {
    if (typeof object.currency !== 'string' || !/^[A-Za-z]{3}$/.test(object.currency.trim())) {
      errors.add('currency', 'La moneda debe ser un código ISO 4217 de tres letras.');
    } else {
      data.currency = object.currency.trim().toUpperCase();
    }
  }
  if ('baseBudget' in object) {
    data.baseBudget = object.baseBudget === null ? null : parseDecimalString(object.baseBudget, {
      field: 'baseBudget', label: 'El presupuesto base', errors, allowZero: true,
    });
  }
  errors.throwIfAny();
  return data;
}
function missingUser() {
  return new HttpError(404, 'NOT_FOUND', 'El usuario no existe.');
}
export function createUsersRouter({ jwtSecret }) {
  const router = Router();
  router.use(createRequireAuth({ secret: jwtSecret }));
  router.get('/me', async (request, response) => {
    const user = await request.app.locals.prisma.user.findUnique({
      where: { id: request.user.id },
      select,
    });
    if (!user) throw missingUser();
    response.json({ data: toPublicUser(user) });
  });
  router.patch('/me', async (request, response) => {
    const { prisma } = request.app.locals;
    const id = request.user.id;
    const data = validateUpdate(request.body);
    let where = { id };
    if ('currency' in data) {
      const current = await prisma.user.findUnique({ where, select: { currency: true } });
      if (!current) throw missingUser();
      where = current.currency !== data.currency
        ? { id, currency: current.currency, baseBudget: null, transactions: { none: {} }, budgets: { none: {} } }
        : { id, currency: current.currency };
    }
    try {
      const user = await prisma.user.update({ where, data, select });
      response.json({ data: toPublicUser(user) });
    } catch (error) {
      if (error?.code !== 'P2025') throw error;
      if ('currency' in data) {
        const current = await prisma.user.findUnique({ where: { id }, select: { id: true } });
        if (current) {
          throw new HttpError(409, 'CONFLICT', 'No se puede cambiar la moneda con importes registrados o un cambio simultáneo.');
        }
      }
      throw missingUser();
    }
  });
  router.delete('/me', async (request, response) => {
    const { prisma } = request.app.locals;
    const id = request.user.id;
    try {
      await prisma.$transaction([
        prisma.transaction.deleteMany({ where: { userId: id } }),
        prisma.budget.deleteMany({ where: { userId: id } }),
        prisma.category.deleteMany({ where: { userId: id } }),
        prisma.user.delete({ where: { id } }),
      ]);
    } catch (error) {
      if (error?.code === 'P2025') throw missingUser();
      if (error?.code === 'P2003') {
        throw new HttpError(409, 'CONFLICT', 'La cuenta cambió durante la eliminación. Reintenta.');
      }
      throw error;
    }
    response.status(204).end();
  });
  return router;
}
