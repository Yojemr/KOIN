import express from 'express';
import { createRequireAuth } from '../auth/require-auth.js';
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  updateTransaction,
} from './transactions.service.js';
import {
  validateCreateTransaction,
  validateTransactionFilters,
  validateTransactionId,
  validateUpdateTransaction,
} from './transactions.validation.js';

export function createTransactionsRouter({ jwtSecret }) {
  const router = express.Router();
  router.use(createRequireAuth({ secret: jwtSecret }));

  router.get('/', async (request, response) => {
    const filters = validateTransactionFilters(request.query);
    const result = await listTransactions(request.app.locals.prisma, request.user.id, filters);
    response.json(result);
  });

  router.post('/', async (request, response) => {
    const input = validateCreateTransaction(request.body);
    const transaction = await createTransaction(
      request.app.locals.prisma,
      request.user.id,
      input,
    );

    response
      .status(201)
      .location(`/api/v1/transactions/${transaction.id}`)
      .json({ data: transaction });
  });

  router.get('/:id', async (request, response) => {
    const id = validateTransactionId(request.params.id);
    const transaction = await getTransaction(request.app.locals.prisma, request.user.id, id);
    response.json({ data: transaction });
  });

  router.patch('/:id', async (request, response) => {
    const id = validateTransactionId(request.params.id);
    const changes = validateUpdateTransaction(request.body);
    const transaction = await updateTransaction(
      request.app.locals.prisma,
      request.user.id,
      id,
      changes,
    );

    response.json({ data: transaction });
  });

  router.delete('/:id', async (request, response) => {
    const id = validateTransactionId(request.params.id);
    await deleteTransaction(request.app.locals.prisma, request.user.id, id);
    response.status(204).end();
  });

  return router;
}
