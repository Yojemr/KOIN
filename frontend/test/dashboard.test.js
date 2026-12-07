import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dashboardTransactionQuery } from '../src/features/dashboard/useDashboardData.js';

test('tipo y categoría se combinan con el intervalo completo del mes', () => {
  const filters = { year: '2028', month: '02', categoryId: 'casa', type: 'EXPENSE' };
  assert.deepEqual(dashboardTransactionQuery(filters), {
    page: 1, limit: 8, from: '2028-02-01', to: '2028-02-29', categoryId: 'casa', type: 'EXPENSE',
  });
});

test('el año completo y todos los años conservan los filtros de movimientos', () => {
  assert.deepEqual(dashboardTransactionQuery({ year: '2026', month: '', type: 'INCOME' }), {
    page: 1, limit: 8, from: '2026-01-01', to: '2026-12-31', type: 'INCOME',
  });
  assert.deepEqual(dashboardTransactionQuery({ year: '', month: '', categoryId: 'casa' }), {
    page: 1, limit: 8, categoryId: 'casa',
  });
});
