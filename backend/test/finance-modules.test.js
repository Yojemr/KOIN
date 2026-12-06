import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { createApiRouter } from '../src/api.js';
import { HttpError } from '../src/http-errors.js';
import { createToken } from '../src/modules/auth/auth.service.js';
import { createBudget, listBudgets } from '../src/modules/budgets/budgets.service.js';
import { validateBudgetMonth, validateCreateBudget } from '../src/modules/budgets/budgets.validation.js';
import { getDashboard } from '../src/modules/dashboard/dashboard.service.js';

const SECRET = 'secreto-ficticio-para-modulos-financieros-koin';

test('validación de presupuestos mensuales', () => {
  assert.deepEqual(validateCreateBudget({
    categoryId: 'f85e154b-641c-4bcd-81dc-ee45dd91a4de',
    month: '2026-12',
    amountLimit: '1250.50',
  }), {
    categoryId: 'f85e154b-641c-4bcd-81dc-ee45dd91a4de',
    month: { text: '2026-12', date: new Date('2026-12-01T00:00:00.000Z') },
    amountLimit: '1250.50',
  });
  assert.throws(() => validateBudgetMonth(['2026-12', '2027-01']), (error) => (
    error instanceof HttpError && error.status === 422
  ));
  assert.throws(() => validateCreateBudget({ month: '2026-13' }), (error) => (
    error instanceof HttpError && error.status === 422
  ));
});

test('presupuestos calcula consumo y saldo con decimales exactos', async () => {
  const month = new Date('2026-12-01T00:00:00.000Z');
  const categoryId = randomUUID();
  const prisma = {
    budget: {
      findMany: async ({ where }) => {
        assert.deepEqual(where, { userId: 'user-1', month });
        return [{
          id: 'budget-1', categoryId, month, limit: '100.0000',
          createdAt: month, updatedAt: month,
          category: { id: categoryId, name: 'Casa' },
        }];
      },
    },
    transaction: {
      groupBy: async ({ where }) => {
        assert.equal(where.userId, 'user-1');
        assert.deepEqual(where.categoryId.in, [categoryId]);
        return [{ categoryId, _sum: { amount: '100.0001' } }];
      },
    },
  };

  const result = await listBudgets(prisma, 'user-1', { date: month });
  assert.equal(result.data[0].consumed, '100.0001');
  assert.equal(result.data[0].remaining, '-0.0001');
  assert.equal(result.data[0].overLimit, true);
});

test('crear un presupuesto devuelve los gastos existentes de su categoría y mes', async () => {
  const month = new Date('2026-12-01T00:00:00.000Z');
  const categoryId = randomUUID();
  const prisma = {
    category: { findFirst: async () => ({ id: categoryId }) },
    budget: {
      create: async ({ data }) => ({
        ...data,
        id: 'budget-1',
        category: { id: categoryId, name: 'Casa' },
        createdAt: month,
        updatedAt: month,
      }),
    },
    transaction: {
      groupBy: async ({ where }) => {
        assert.deepEqual(where, {
          userId: 'user-1',
          categoryId: { in: [categoryId] },
          type: 'EXPENSE',
          date: { gte: month, lte: new Date('2026-12-31T00:00:00.000Z') },
        });
        return [{ categoryId, _sum: { amount: '150.0001' } }];
      },
    },
  };

  const budget = await createBudget(prisma, 'user-1', {
    categoryId, month: { date: month }, amountLimit: '100',
  });
  assert.equal(budget.consumed, '150.0001');
  assert.equal(budget.remaining, '-50.0001');
  assert.equal(budget.overLimit, true);
});

test('dashboard suma ingresos y gastos sin perder precisión', async () => {
  const categoryId = randomUUID();
  const prisma = {
    transaction: {
      groupBy: async ({ where }) => {
        assert.equal(where.userId, 'user-1');
        return [
          { categoryId, type: 'INCOME', _sum: { amount: '100.0001' } },
          { categoryId, type: 'EXPENSE', _sum: { amount: '0.0002' } },
        ];
      },
    },
    category: {
      findMany: async ({ where }) => {
        assert.deepEqual(where, { userId: 'user-1' });
        return [{ id: categoryId, name: 'Trabajo' }];
      },
    },
    budget: { findMany: async () => [] },
  };

  const result = await getDashboard(prisma, 'user-1', '2026-12');
  assert.deepEqual(result.data, {
    month: '2026-12',
    income: '100.0001',
    expense: '0.0002',
    balance: '99.9999',
    categories: [{ id: categoryId, name: 'Trabajo', income: '100.0001', expense: '0.0002' }],
    budgets: [],
  });
});

test('administración exige rol ADMIN, valida entradas y conserva un administrador', async (t) => {
  const admin = { id: randomUUID(), role: 'ADMIN', name: 'Admin', email: 'admin@example.test', currency: 'COP', createdAt: new Date() };
  const member = { id: randomUUID(), role: 'USER', name: 'User', email: 'user@example.test', currency: 'COP', createdAt: new Date() };
  const users = [admin, member];
  const selectFields = (user, select) => Object.fromEntries(
    Object.keys(select ?? user).map((key) => [key, user[key]]),
  );
  const prisma = {
    user: {
      findUnique: async ({ where, select }) => {
        const user = users.find((item) => item.id === where.id);
        return user ? selectFields(user, select) : null;
      },
      findMany: async () => users.map((user) => ({ ...user })),
      count: async ({ where }) => users.filter((user) => user.role === where.role).length,
      update: async ({ where, data, select }) => {
        const user = users.find((item) => item.id === where.id);
        Object.assign(user, data);
        return selectFields(user, select);
      },
    },
    budget: { findMany: async () => [] },
    category: { findMany: async () => [] },
    transaction: { groupBy: async () => [] },
    $transaction: (operation) => operation(prisma),
    $queryRaw: async () => [{ '?column?': 1 }],
  };
  const app = createApp({
    prisma,
    routes: createApiRouter({ jwtSecret: SECRET, jwtExpiresIn: '1h' }),
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  }));
  const base = `http://127.0.0.1:${server.address().port}`;
  const adminToken = await createToken(admin.id, { secret: SECRET, expiresIn: '1h' });
  const memberToken = await createToken(member.id, { secret: SECRET, expiresIn: '1h' });
  const request = (path, token, body) => fetch(`${base}${path}`, {
    method: body === undefined ? 'GET' : 'PATCH',
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  assert.equal((await request('/api/v1/admin/users', memberToken)).status, 403);
  assert.equal((await request('/api/v1/admin/users/not-a-uuid/role', adminToken, { role: 'ADMIN' })).status, 422);
  assert.equal((await request(`/api/v1/admin/users/${member.id}/role`, adminToken, { role: 'ADMIN', userId: admin.id })).status, 422);

  const promoted = await request(`/api/v1/admin/users/${member.id}/role`, adminToken, { role: 'ADMIN' });
  assert.equal(promoted.status, 200);
  assert.equal((await promoted.json()).data.role, 'ADMIN');
  assert.equal((await request(`/api/v1/admin/users/${admin.id}/role`, memberToken, { role: 'USER' })).status, 200);
  const lastAdmin = await request(`/api/v1/admin/users/${member.id}/role`, memberToken, { role: 'USER' });
  assert.equal(lastAdmin.status, 409);

  const repeatedMonth = await fetch(`${base}/api/v1/dashboard?month=2026-12&month=2027-01`, {
    headers: { Authorization: `Bearer ${memberToken}` },
  });
  assert.equal(repeatedMonth.status, 422);

  const budgets = await request('/api/v1/budgets?month=2026-12', memberToken);
  assert.equal(budgets.status, 200);
  assert.deepEqual((await budgets.json()).data, []);
  const dashboard = await request('/api/v1/dashboard?month=2026-12', memberToken);
  assert.equal(dashboard.status, 200);
  assert.deepEqual((await dashboard.json()).data, {
    month: '2026-12', income: '0', expense: '0', balance: '0', categories: [], budgets: [],
  });
});
