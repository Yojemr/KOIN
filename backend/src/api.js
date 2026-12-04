import express from 'express';
import { createAuthRouter } from './modules/auth/auth.router.js';
import { createCategoriesRouter } from './modules/categories/categories.router.js';
import { createTransactionsRouter } from './modules/transactions/transactions.router.js';
import { createUsersRouter } from './modules/users/users.router.js';

export function createApiRouter({ jwtSecret, jwtExpiresIn = '7d' }) {
  const apiRouter = express.Router();

  apiRouter.use('/auth', createAuthRouter({ jwtSecret, jwtExpiresIn }));
  apiRouter.use('/users', createUsersRouter({ jwtSecret }));
  apiRouter.use('/categories', createCategoriesRouter({ jwtSecret }));
  apiRouter.use('/transactions', createTransactionsRouter({ jwtSecret }));

  return apiRouter;
}
