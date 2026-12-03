import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listTransactions } from '../src/modules/transactions/transactions.service.js';

function captureWhere() {
  const captured = {};
  const prisma = {
    transaction: {
      findMany: (args) => {
        captured.where = args.where;
        return Promise.resolve([]);
      },
      count: () => Promise.resolve(0),
    },
    $transaction: (operations) => Promise.all(operations),
  };
  return { prisma, captured };
}

const baseFilters = { page: 1, limit: 20 };

test('búsqueda de transacciones por descripción (q)', async (t) => {
  const cases = [
    ['texto simple', 'mercado', 'mercado'],
    ['porcentaje', '50%', '50\\%'],
    ['guion bajo', 'archivo_final', 'archivo\\_final'],
    ['barra invertida', 'C:\\datos', 'C:\\\\datos'],
    ['solo comodines', '%_', '\\%\\_'],
    ['acentos', 'transacción', 'transacción'],
  ];

  for (const [name, q, expected] of cases) {
    await t.test(`escapa ${name}`, async () => {
      const { prisma, captured } = captureWhere();
      await listTransactions(prisma, 'user-1', { ...baseFilters, q });
      assert.deepEqual(captured.where.description, { contains: expected, mode: 'insensitive' });
    });
  }

  await t.test('sin q no filtra por descripción', async () => {
    const { prisma, captured } = captureWhere();
    await listTransactions(prisma, 'user-1', baseFilters);
    assert.equal('description' in captured.where, false);
  });

  await t.test('siempre limita la consulta al usuario autenticado', async () => {
    const { prisma, captured } = captureWhere();
    await listTransactions(prisma, 'user-1', { ...baseFilters, q: 'x' });
    assert.equal(captured.where.userId, 'user-1');
  });
});