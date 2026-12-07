import express from 'express';
import { createAuthRouter } from './modules/auth/auth.router.js';
import { createCategoriesRouter } from './modules/categories/categories.router.js';
import { createTransactionsRouter } from './modules/transactions/transactions.router.js';
import { createUsersRouter } from './modules/users/users.router.js';
import { createBudgetsRouter } from './modules/budgets/budgets.router.js';
import { createDashboardRouter } from './modules/dashboard/dashboard.router.js';
import { createAdminRouter } from './modules/users/admin.router.js';
export function createApiRouter({ jwtSecret, jwtExpiresIn = '7d' }) {
  const apiRouter = express.Router();
  apiRouter.use('/auth', createAuthRouter({ jwtSecret, jwtExpiresIn }));
  apiRouter.use('/users', createUsersRouter({ jwtSecret }));
  apiRouter.use('/categories', createCategoriesRouter({ jwtSecret }));
  apiRouter.use('/transactions', createTransactionsRouter({ jwtSecret }));
  apiRouter.use('/budgets', createBudgetsRouter({ jwtSecret }));
  apiRouter.use('/dashboard', createDashboardRouter({ jwtSecret }));
  apiRouter.use('/admin', createAdminRouter({ jwtSecret }));
  return apiRouter;
}
