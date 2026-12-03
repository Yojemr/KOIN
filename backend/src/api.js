import express from 'express';
import { createAuthRouter } from './modules/auth/auth.router.js';
import { createTransactionsRouter } from './modules/transactions/transactions.router.js';

export function createApiRouter({ jwtSecret, jwtExpiresIn = '7d' }) {
  const apiRouter = express.Router();

  apiRouter.use('/auth', createAuthRouter({ jwtSecret, jwtExpiresIn }));
  apiRouter.use('/transactions', createTransactionsRouter({ jwtSecret }));

  return apiRouter;
}
