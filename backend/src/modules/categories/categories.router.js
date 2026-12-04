import { Router } from 'express';
import { HttpError } from '../../http-errors.js';
import {
  FieldErrors, parseObject, parseText, parseUuid, rejectUnknownFields,
} from '../../validation.js';
import { createRequireAuth } from '../auth/require-auth.js';

const select = { id: true, name: true, createdAt: true, updatedAt: true };

function validateName(body) {
  const errors = new FieldErrors();
  const object = parseObject(body, { errors });
  if (object === undefined) errors.throwIfAny();
  rejectUnknownFields(object, ['name'], errors);
  const name = parseText(object.name, { field: 'name', label: 'El nombre', errors, max: 100 });
  errors.throwIfAny();
  return name;
}

function categoryKey(request) {
  const errors = new FieldErrors();
  const id = parseUuid(request.params.id, { field: 'id', label: 'La categoría', errors });
  errors.throwIfAny();
  return { id_userId: { id, userId: request.user.id } };
}

function missingCategory() {
  return new HttpError(404, 'NOT_FOUND', 'La categoría no existe.');
}

async function mutate(operation) {
  try {
    return await operation;
  } catch (error) {
    if (error?.code === 'P2002') {
      throw new HttpError(409, 'CONFLICT', 'Ya tienes una categoría con ese nombre.');
    }
    if (error?.code === 'P2025') throw missingCategory();
    if (error?.code === 'P2003') {
      throw new HttpError(409, 'CONFLICT', 'La categoría está vinculada a movimientos o presupuestos.');
    }
    throw error;
  }
}

export function createCategoriesRouter({ jwtSecret }) {
  const router = Router();
  router.use(createRequireAuth({ secret: jwtSecret }));

  router.get('/', async (request, response) => {
    const data = await request.app.locals.prisma.category.findMany({
      where: { userId: request.user.id },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select,
    });
    response.json({ data });
  });

  router.post('/', async (request, response) => {
    const name = validateName(request.body);
    const category = await mutate(request.app.locals.prisma.category.create({
      data: { name, userId: request.user.id },
      select,
    }));
    response.status(201).location(`/api/v1/categories/${category.id}`).json({ data: category });
  });

  router.get('/:id', async (request, response) => {
    const category = await request.app.locals.prisma.category.findUnique({
      where: categoryKey(request), select,
    });
    if (!category) throw missingCategory();
    response.json({ data: category });
  });

  router.patch('/:id', async (request, response) => {
    const where = categoryKey(request);
    const name = validateName(request.body);
    const category = await mutate(request.app.locals.prisma.category.update({
      where, data: { name }, select,
    }));
    response.json({ data: category });
  });

  router.delete('/:id', async (request, response) => {
    await mutate(request.app.locals.prisma.category.delete({ where: categoryKey(request) }));
    response.status(204).end();
  });

  return router;
}
