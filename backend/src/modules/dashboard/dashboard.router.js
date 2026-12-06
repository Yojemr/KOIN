import { Router } from 'express';
import { createRequireAuth } from '../auth/require-auth.js';
import { validateBudgetMonth } from '../budgets/budgets.validation.js';
import { getDashboard } from './dashboard.service.js';
export function createDashboardRouter({ jwtSecret }) {
  const router = Router();
  router.use(createRequireAuth({ secret: jwtSecret }));
  router.get('/', async (request, response) => {
    const month = request.query.month === undefined
      ? new Date().toISOString().slice(0, 7)
      : validateBudgetMonth(request.query.month).text;
    response.json(await getDashboard(request.app.locals.prisma, request.user.id, month));
  });
  return router;
}
