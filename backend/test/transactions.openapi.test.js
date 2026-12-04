import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import { createApp } from '../src/app.js';
import openApi from '../src/openapi.json' with { type: 'json' };

const METHODS = ['get', 'post', 'patch', 'delete'];
const transactionPaths = Object.entries(openApi.paths)
  .filter(([route]) => route.startsWith('/api/v1/transactions'));

function operations() {
  return transactionPaths.flatMap(([route, item]) => METHODS
    .filter((method) => item[method])
    .map((method) => ({ route, method, operation: item[method] })));
}

test('Swagger identifica el CRUD como Transacciones', async (t) => {
  await t.test('declara la etiqueta Transacciones con descripción', () => {
    const tag = openApi.tags.find((item) => item.name === 'Transacciones');
    assert.ok(tag, 'Falta la etiqueta "Transacciones".');
    assert.match(tag.description, /transacciones/i);
  });

  await t.test('documenta las 5 operaciones del CRUD', () => {
    const found = operations().map(({ route, method }) => `${method.toUpperCase()} ${route}`).sort();
    assert.deepEqual(found, [
      'DELETE /api/v1/transactions/{id}',
      'GET /api/v1/transactions',
      'GET /api/v1/transactions/{id}',
      'PATCH /api/v1/transactions/{id}',
      'POST /api/v1/transactions',
    ]);
  });

  for (const { route, method, operation } of operations()) {
    const label = `${method.toUpperCase()} ${route}`;

    await t.test(`${label} usa la etiqueta Transacciones`, () => {
      assert.deepEqual(operation.tags, ['Transacciones']);
    });

    await t.test(`${label} nombra la transacción en su resumen`, () => {
      assert.match(operation.summary, /transacci(ón|ones)/i);
      assert.doesNotMatch(operation.summary, /movimiento/i);
    });

    await t.test(`${label} exige JWT y documenta 401`, () => {
      assert.deepEqual(operation.security, [{ bearerAuth: [] }]);
      assert.ok(operation.responses['401']);
    });

    await t.test(`${label} tiene un operationId único`, () => {
      const ids = operations().map((item) => item.operation.operationId);
      assert.equal(ids.filter((id) => id === operation.operationId).length, 1);
    });
  }

  await t.test('ninguna respuesta del módulo habla de "movimiento"', () => {
    const text = JSON.stringify(transactionPaths);
    assert.doesNotMatch(text, /movimiento/i);
  });

  await t.test('todos los $ref de los esquemas existen', () => {
    const refs = [...JSON.stringify(openApi).matchAll(/"\$ref":"#\/components\/schemas\/([^"]+)"/g)]
      .map((match) => match[1]);
    assert.ok(refs.length > 0);
    for (const name of refs) {
      assert.ok(openApi.components.schemas[name], `Esquema ausente: ${name}`);
    }
  });

  await t.test('los esquemas Transaction, TransactionInput y TransactionUpdate exigen los campos del contrato', () => {
    const { Transaction, TransactionInput, TransactionUpdate, TransactionList } = openApi.components.schemas;
    assert.deepEqual([...Transaction.required].sort(), [
      'amount', 'category', 'createdAt', 'date', 'description', 'id', 'type', 'updatedAt',
    ]);
    assert.deepEqual([...TransactionInput.required].sort(), ['amount', 'categoryId', 'date', 'description', 'type']);
    assert.equal(TransactionInput.additionalProperties, false);
    assert.equal(TransactionUpdate.minProperties, 1);
    assert.deepEqual([...TransactionList.required].sort(), ['data', 'pagination']);
  });
});

test('El servidor publica la documentación de Transacciones', async (t) => {
  const prisma = { $queryRaw: async () => [{ '?column?': 1 }] };
  const server = createApp({ prisma, routes: express.Router() }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  }));

  await t.test('GET /openapi.json incluye las rutas de transacciones', async () => {
    const response = await fetch(`${base}/openapi.json`);
    assert.equal(response.status, 200);
    const document = await response.json();
    assert.ok(document.paths['/api/v1/transactions']);
    assert.ok(document.paths['/api/v1/transactions/{id}']);
    assert.ok(document.tags.some((tag) => tag.name === 'Transacciones'));
  });

  await t.test('GET /docs responde con la interfaz de Swagger', async () => {
    const response = await fetch(`${base}/docs/`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /swagger/i);
  });
});