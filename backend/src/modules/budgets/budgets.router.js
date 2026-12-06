import { Router } from 'express';
import { createRequireAuth } from '../auth/require-auth.js';
import { createBudget, deleteBudget, getBudget, listBudgets, updateBudget } from './budgets.service.js';
import { validateBudgetId, validateBudgetMonth, validateCreateBudget, validateUpdateBudget } from './budgets.validation.js';
export function createBudgetsRouter({ jwtSecret }) {
  const router = Router();
  router.use(createRequireAuth({ secret: jwtSecret }));
  router.get('/', async (request, response) => response.json(await listBudgets(
    request.app.locals.prisma, request.user.id, validateBudgetMonth(request.query.month),
  )));
  router.post('/', async (request, response) => {
    const budget = await createBudget(request.app.locals.prisma, request.user.id, validateCreateBudget(request.body));
    response.status(201).location(`/api/v1/budgets/${budget.id}`).json({ data: budget });
  });
  router.get('/:id', async (request, response) => response.json({
    data: await getBudget(request.app.locals.prisma, request.user.id, validateBudgetId(request.params.id)),
  }));
  router.patch('/:id', async (request, response) => response.json({
    data: await updateBudget(request.app.locals.prisma, request.user.id, validateBudgetId(request.params.id), validateUpdateBudget(request.body)),
  }));
  router.delete('/:id', async (request, response) => {
    await deleteBudget(request.app.locals.prisma, request.user.id, validateBudgetId(request.params.id));
    response.status(204).end();
  });
  return router;
}
