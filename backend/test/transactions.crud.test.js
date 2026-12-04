import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { createApiRouter } from '../src/api.js';
import { createToken } from '../src/modules/auth/auth.service.js';

const SECRET = 'secreto-de-pruebas-crud-con-mas-de-32-caracteres';
const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

// Prisma simulado en memoria: implementa solo lo que usa el módulo de transacciones.
function createFakePrisma() {
  const users = [];
  const categories = [];
  const transactions = [];
  let tick = 0;

  const withCategory = (row) => ({
    id: row.id,
    type: row.type,
    amount: row.amount,
    description: row.description,
    date: row.date,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    category: { id: row.categoryId, name: categories.find((c) => c.id === row.categoryId).name },
  });

  const matches = (row, where) => {
    if (where.userId !== undefined && row.userId !== where.userId) return false;
    if (where.id !== undefined && row.id !== where.id) return false;
    if (where.type !== undefined && row.type !== where.type) return false;
    if (where.categoryId !== undefined && row.categoryId !== where.categoryId) return false;
    if (where.date?.gte && row.date < where.date.gte) return false;
    if (where.date?.lte && row.date > where.date.lte) return false;
    if (where.description?.contains !== undefined
      && !row.description.toLowerCase().includes(where.description.contains.toLowerCase())) {
      return false;
    }
    return true;
  };

  const sorted = (rows) => [...rows].sort((a, b) => (
    b.date - a.date || b.createdAt - a.createdAt || (a.id < b.id ? 1 : -1)
  ));

  const prisma = {
    users,
    categories,
    transactions,
    user: {
      findUnique: async ({ where }) => users.find((u) => u.id === where.id) ?? null,
    },
    category: {
      findFirst: async ({ where }) => categories
        .find((c) => c.id === where.id && c.userId === where.userId) ?? null,
    },
    transaction: {
      findMany: async ({ where, skip = 0, take }) => sorted(transactions.filter((r) => matches(r, where)))
        .slice(skip, take === undefined ? undefined : skip + take)
        .map(withCategory),
      count: async ({ where }) => transactions.filter((r) => matches(r, where)).length,
      findFirst: async ({ where, select }) => {
        const row = transactions.find((r) => matches(r, where));
        if (!row) return null;
        return select?.category ? withCategory(row) : { id: row.id };
      },
      create: async ({ data }) => {
        tick += 1;
        const now = new Date(Date.UTC(2026, 11, 3, 12, 0, 0, tick));
        const row = { ...data, id: randomUUID(), createdAt: now, updatedAt: now };
        transactions.push(row);
        return withCategory(row);
      },
      update: async ({ where, data }) => {
        const row = transactions.find((r) => r.id === where.id);
        if (!row) throw Object.assign(new Error('missing'), { code: 'P2025' });
        tick += 1;
        Object.assign(row, data, { updatedAt: new Date(Date.UTC(2026, 11, 4, 12, 0, 0, tick)) });
        return withCategory(row);
      },
      deleteMany: async ({ where }) => {
        let count = 0;
        for (let index = transactions.length - 1; index >= 0; index -= 1) {
          if (matches(transactions[index], where)) {
            transactions.splice(index, 1);
            count += 1;
          }
        }
        return { count };
      },
    },
    $transaction: async (operations) => Promise.all(operations),
    $queryRaw: async () => [{ '?column?': 1 }],
  };

  return prisma;
}

async function startServer(t) {
  const prisma = createFakePrisma();
  const app = createApp({
    prisma,
    allowedOrigins: [],
    routes: createApiRouter({ jwtSecret: SECRET, jwtExpiresIn: '1h' }),
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;

  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  }));

  async function addUser(label) {
    const user = { id: randomUUID(), email: `${label}@example.test` };
    prisma.users.push(user);
    const token = await createToken(user.id, { secret: SECRET, expiresIn: '1h' });
    return { ...user, token };
  }

  function addCategory(user, name) {
    const category = { id: randomUUID(), userId: user.id, name };
    prisma.categories.push(category);
    return category;
  }

  async function call(method, route, { token, body, rawBody, headers = {} } = {}) {
    const requestHeaders = { Accept: 'application/json', ...headers };
    let payload;
    if (rawBody !== undefined) {
      requestHeaders['Content-Type'] ??= 'application/json';
      payload = rawBody;
    } else if (body !== undefined) {
      requestHeaders['Content-Type'] ??= 'application/json';
      payload = JSON.stringify(body);
    }
    if (token) requestHeaders.Authorization = `Bearer ${token}`;

    const response = await fetch(`${base}${route}`, { method, headers: requestHeaders, body: payload });
    const text = await response.text();
    return {
      status: response.status,
      headers: response.headers,
      text,
      body: text ? JSON.parse(text) : null,
    };
  }

  return { prisma, addUser, addCategory, call };
}

function payload(category, overrides = {}) {
  return {
    type: 'EXPENSE',
    amount: '35000.00',
    description: 'Mercado',
    date: '2026-12-03',
    categoryId: category.id,
    ...overrides,
  };
}

function assertError(response, status, code) {
  assert.equal(response.status, status, response.text);
  assert.equal(response.body.error.code, code);
  assert.ok(response.body.error.message.length > 0);
}

test('CRUD de transacciones: crear (POST /api/v1/transactions)', async (t) => {
  const { prisma, addUser, addCategory, call } = await startServer(t);
  const ana = await addUser('ana');
  const luis = await addUser('luis');
  const food = addCategory(ana, 'Comida');
  const foreign = addCategory(luis, 'Ajena');

  await t.test('responde 201, Location y el cuerpo { data }', async () => {
    const response = await call('POST', '/api/v1/transactions', { token: ana.token, body: payload(food) });
    assert.equal(response.status, 201);
    assert.equal(response.headers.get('location'), `/api/v1/transactions/${response.body.data.id}`);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(Object.keys(response.body), ['data']);
    assert.deepEqual(Object.keys(response.body.data).sort(), [
      'amount', 'category', 'createdAt', 'date', 'description', 'id', 'type', 'updatedAt',
    ]);
    assert.deepEqual(response.body.data.category, { id: food.id, name: 'Comida' });
  });

  await t.test('asigna la transacción al usuario autenticado, no al cuerpo', async () => {
    const response = await call('POST', '/api/v1/transactions', { token: ana.token, body: payload(food) });
    const stored = prisma.transactions.find((row) => row.id === response.body.data.id);
    assert.equal(stored.userId, ana.id);
    assert.equal('userId' in response.body.data, false);
  });

  for (const type of ['INCOME', 'EXPENSE']) {
    await t.test(`acepta el tipo ${type}`, async () => {
      const response = await call('POST', '/api/v1/transactions', {
        token: ana.token,
        body: payload(food, { type }),
      });
      assert.equal(response.status, 201);
      assert.equal(response.body.data.type, type);
    });
  }

  const validAmounts = [
    ['1', '1'], ['0.0001', '0.0001'], ['10.5', '10.5'], ['35000.00', '35000'],
    ['999999999999999.9999', '999999999999999.9999'], ['123456789012345', '123456789012345'],
  ];
  for (const [sent] of validAmounts) {
    await t.test(`acepta el importe ${sent}`, async () => {
      const response = await call('POST', '/api/v1/transactions', {
        token: ana.token,
        body: payload(food, { amount: sent }),
      });
      assert.equal(response.status, 201);
      assert.equal(Number(response.body.data.amount), Number(sent));
    });
  }

  const invalidFields = [
    ['importe numérico', { amount: 10 }, 'amount'],
    ['importe vacío', { amount: '' }, 'amount'],
    ['importe cero', { amount: '0' }, 'amount'],
    ['importe cero decimal', { amount: '0.0000' }, 'amount'],
    ['importe negativo', { amount: '-1' }, 'amount'],
    ['importe con signo más', { amount: '+1' }, 'amount'],
    ['importe con coma', { amount: '1,5' }, 'amount'],
    ['importe científico', { amount: '1e3' }, 'amount'],
    ['importe con cinco decimales', { amount: '1.00001' }, 'amount'],
    ['importe con ceros a la izquierda', { amount: '007' }, 'amount'],
    ['importe con 16 enteros', { amount: '1234567890123456' }, 'amount'],
    ['importe con texto', { amount: 'abc' }, 'amount'],
    ['importe nulo', { amount: null }, 'amount'],
    ['tipo vacío', { type: '' }, 'type'],
    ['tipo en minúsculas', { type: 'income' }, 'type'],
    ['tipo desconocido', { type: 'TRANSFER' }, 'type'],
    ['tipo numérico', { type: 1 }, 'type'],
    ['fecha con hora', { date: '2026-12-03T10:00:00Z' }, 'date'],
    ['fecha con barras', { date: '03/12/2026' }, 'date'],
    ['fecha inexistente', { date: '2026-02-30' }, 'date'],
    ['mes 13', { date: '2026-13-01' }, 'date'],
    ['año fuera de rango', { date: '1899-12-31' }, 'date'],
    ['fecha numérica', { date: 20261203 }, 'date'],
    ['descripción vacía', { description: '' }, 'description'],
    ['descripción de espacios', { description: '    ' }, 'description'],
    ['descripción de 301 caracteres', { description: 'a'.repeat(301) }, 'description'],
    ['descripción numérica', { description: 12 }, 'description'],
    ['descripción con control', { description: 'hola\u0000mundo' }, 'description'],
    ['categoría inválida', { categoryId: 'no-es-uuid' }, 'categoryId'],
    ['categoría nula', { categoryId: null }, 'categoryId'],
    ['campo userId', { userId: ZERO_UUID }, 'userId'],
    ['campo id', { id: ZERO_UUID }, 'id'],
    ['campo createdAt', { createdAt: '2026-01-01' }, 'createdAt'],
  ];
  for (const [name, override, field] of invalidFields) {
    await t.test(`rechaza ${name}`, async () => {
      const before = prisma.transactions.length;
      const response = await call('POST', '/api/v1/transactions', {
        token: ana.token,
        body: payload(food, override),
      });
      assertError(response, 422, 'VALIDATION_ERROR');
      assert.ok(response.body.error.details.some((detail) => detail.field === field));
      assert.equal(prisma.transactions.length, before);
    });
  }

  for (const field of ['type', 'amount', 'description', 'date', 'categoryId']) {
    await t.test(`exige el campo ${field}`, async () => {
      const body = payload(food);
      delete body[field];
      const response = await call('POST', '/api/v1/transactions', { token: ana.token, body });
      assertError(response, 422, 'VALIDATION_ERROR');
      assert.ok(response.body.error.details.some((detail) => detail.field === field));
    });
  }

  for (const [name, rawBody] of [['arreglo', '[]'], ['texto', '"hola"'], ['número', '5']]) {
    await t.test(`rechaza un cuerpo ${name}`, async () => {
      const response = await call('POST', '/api/v1/transactions', { token: ana.token, rawBody });
      assert.ok([400, 422].includes(response.status), response.text);
      assert.ok(['INVALID_JSON', 'VALIDATION_ERROR'].includes(response.body.error.code));
    });
  }

  await t.test('rechaza JSON mal formado con INVALID_JSON', async () => {
    const response = await call('POST', '/api/v1/transactions', { token: ana.token, rawBody: '{"type":' });
    assertError(response, 400, 'INVALID_JSON');
  });

  await t.test('rechaza un cuerpo mayor al límite con 413', async () => {
    const response = await call('POST', '/api/v1/transactions', {
      token: ana.token,
      body: payload(food, { description: 'x'.repeat(70 * 1024) }),
    });
    assertError(response, 413, 'PAYLOAD_TOO_LARGE');
  });

  await t.test('rechaza una categoría de otro usuario con CATEGORY_NOT_FOUND', async () => {
    const before = prisma.transactions.length;
    const response = await call('POST', '/api/v1/transactions', {
      token: ana.token,
      body: payload(foreign),
    });
    assertError(response, 422, 'CATEGORY_NOT_FOUND');
    assert.equal(prisma.transactions.length, before);
  });

  await t.test('rechaza una categoría inexistente', async () => {
    const response = await call('POST', '/api/v1/transactions', {
      token: ana.token,
      body: payload(food, { categoryId: ZERO_UUID }),
    });
    assertError(response, 422, 'CATEGORY_NOT_FOUND');
  });

  await t.test('exige autenticación', async () => {
    const response = await call('POST', '/api/v1/transactions', { body: payload(food) });
    assertError(response, 401, 'AUTH_REQUIRED');
  });
});

test('CRUD de transacciones: listar y filtrar (GET /api/v1/transactions)', async (t) => {
  const { addUser, addCategory, call } = await startServer(t);
  const ana = await addUser('ana');
  const luis = await addUser('luis');
  const food = addCategory(ana, 'Comida');
  const salary = addCategory(ana, 'Salario');
  const transport = addCategory(ana, 'Transporte');
  const foreign = addCategory(luis, 'Ajena');

  const fixtures = [
    ['2026-11-30', 'EXPENSE', '10', 'Mercado noviembre', food],
    ['2026-12-01', 'EXPENSE', '20', 'Mercado diciembre', food],
    ['2026-12-03', 'INCOME', '100', 'Salario diciembre', salary],
    ['2026-12-31', 'EXPENSE', '30', 'Bus fin de mes', transport],
    ['2027-01-01', 'EXPENSE', '40', 'Mercado enero', food],
  ];
  for (const [date, type, amount, description, category] of fixtures) {
    const response = await call('POST', '/api/v1/transactions', {
      token: ana.token,
      body: payload(category, { date, type, amount, description }),
    });
    assert.equal(response.status, 201, response.text);
  }
  await call('POST', '/api/v1/transactions', {
    token: luis.token,
    body: payload(foreign, { description: 'Mercado de Luis', date: '2026-12-15' }),
  });

  const list = (query = '') => call('GET', `/api/v1/transactions${query}`, { token: ana.token });

  await t.test('devuelve solo las transacciones del usuario, de la más reciente a la más antigua', async () => {
    const response = await list();
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.data.map((item) => item.date), [
      '2027-01-01', '2026-12-31', '2026-12-03', '2026-12-01', '2026-11-30',
    ]);
    assert.deepEqual(response.body.pagination, { page: 1, limit: 20, total: 5, totalPages: 1 });
    assert.equal(response.headers.get('cache-control'), 'no-store');
  });

  const filterCases = [
    ['?from=2026-12-01', 4],
    ['?to=2026-12-01', 2],
    ['?from=2026-12-01&to=2026-12-31', 3],
    ['?from=2026-12-03&to=2026-12-03', 1],
    ['?from=2030-01-01', 0],
    ['?type=INCOME', 1],
    ['?type=EXPENSE', 4],
    [`?categoryId=${food.id}`, 3],
    [`?categoryId=${salary.id}`, 1],
    [`?categoryId=${foreign.id}`, 0],
    ['?q=mercado', 3],
    ['?q=MERCADO', 3],
    ['?q=diciembre', 2],
    ['?q=zzz', 0],
    ['?from=2026-12-01&to=2026-12-31&type=EXPENSE', 2],
    [`?from=2026-12-01&to=2026-12-31&type=EXPENSE&categoryId=${food.id}`, 1],
    [`?q=mercado&type=EXPENSE&categoryId=${food.id}&from=2026-12-01`, 2],
    ['?q=&type=&from=&to=&categoryId=', 5],
  ];
  for (const [query, expected] of filterCases) {
    await t.test(`filtro ${query || '(vacío)'} devuelve ${expected}`, async () => {
      const response = await list(query);
      assert.equal(response.status, 200, response.text);
      assert.equal(response.body.data.length, expected);
      assert.equal(response.body.pagination.total, expected);
    });
  }

  const pages = [
    ['?limit=2&page=1', ['2027-01-01', '2026-12-31'], 3],
    ['?limit=2&page=2', ['2026-12-03', '2026-12-01'], 3],
    ['?limit=2&page=3', ['2026-11-30'], 3],
    ['?limit=2&page=4', [], 3],
    ['?limit=5', ['2027-01-01', '2026-12-31', '2026-12-03', '2026-12-01', '2026-11-30'], 1],
    ['?limit=100', ['2027-01-01', '2026-12-31', '2026-12-03', '2026-12-01', '2026-11-30'], 1],
  ];
  for (const [query, dates, totalPages] of pages) {
    await t.test(`paginación ${query}`, async () => {
      const response = await list(query);
      assert.deepEqual(response.body.data.map((item) => item.date), dates);
      assert.equal(response.body.pagination.totalPages, totalPages);
    });
  }

  const invalidQueries = [
    '?from=2026-02-30', '?to=ayer', '?from=2026-12-31&to=2026-12-01', '?type=TRANSFER', '?type=income',
    '?categoryId=123', `?q=${'x'.repeat(101)}`, '?page=0', '?page=-1', '?page=1.5', '?page=abc',
    '?limit=0', '?limit=101', '?limit=abc', '?sort=amount', '?userId=1', '?type=INCOME&type=EXPENSE',
  ];
  for (const query of invalidQueries) {
    await t.test(`rechaza ${query.slice(0, 40)}`, async () => {
      assertError(await list(query), 422, 'VALIDATION_ERROR');
    });
  }

  await t.test('lista vacía para un usuario sin transacciones', async () => {
    const empty = await addUser('vacio');
    const response = await call('GET', '/api/v1/transactions', { token: empty.token });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      data: [],
      pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
  });

  await t.test('exige autenticación', async () => {
    assertError(await call('GET', '/api/v1/transactions'), 401, 'AUTH_REQUIRED');
  });
});

test('CRUD de transacciones: consultar, actualizar y eliminar (/api/v1/transactions/{id})', async (t) => {
  const { prisma, addUser, addCategory, call } = await startServer(t);
  const ana = await addUser('ana');
  const luis = await addUser('luis');
  const food = addCategory(ana, 'Comida');
  const leisure = addCategory(ana, 'Ocio');
  const foreign = addCategory(luis, 'Ajena');

  const create = async (overrides = {}, owner = ana, category = food) => {
    const response = await call('POST', '/api/v1/transactions', {
      token: owner.token,
      body: payload(category, overrides),
    });
    assert.equal(response.status, 201, response.text);
    return response.body.data;
  };
  const path = (id) => `/api/v1/transactions/${id}`;

  await t.test('GET devuelve la transacción propia', async () => {
    const transaction = await create();
    const response = await call('GET', path(transaction.id), { token: ana.token });
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { data: transaction });
  });

  await t.test('GET acepta el UUID en mayúsculas', async () => {
    const transaction = await create();
    const response = await call('GET', path(transaction.id.toUpperCase()), { token: ana.token });
    assert.equal(response.status, 200);
  });

  await t.test('GET oculta la transacción de otro usuario con 404', async () => {
    const transaction = await create();
    assertError(await call('GET', path(transaction.id), { token: luis.token }), 404, 'TRANSACTION_NOT_FOUND');
  });

  await t.test('el 404 nombra a la transacción en el mensaje', async () => {
    const response = await call('GET', path(ZERO_UUID), { token: ana.token });
    assertError(response, 404, 'TRANSACTION_NOT_FOUND');
    assert.match(response.body.error.message, /transacción/i);
    assert.doesNotMatch(response.body.error.message, /movimiento/i);
  });

  for (const method of ['GET', 'PATCH', 'DELETE']) {
    for (const id of ['abc', '123', 'f85e154b-641c-4bcd-81dc-ee45dd91a4d', 'z85e154b-641c-4bcd-81dc-ee45dd91a4de']) {
      await t.test(`${method} rechaza el identificador ${id}`, async () => {
        const response = await call(method, path(id), { token: ana.token, body: method === 'PATCH' ? { description: 'x' } : undefined });
        assertError(response, 422, 'VALIDATION_ERROR');
      });
    }

    await t.test(`${method} exige autenticación`, async () => {
      const response = await call(method, path(ZERO_UUID), { body: method === 'PATCH' ? { description: 'x' } : undefined });
      assertError(response, 401, 'AUTH_REQUIRED');
    });

    await t.test(`${method} devuelve 404 si no existe`, async () => {
      const response = await call(method, path(ZERO_UUID), { token: ana.token, body: method === 'PATCH' ? { description: 'x' } : undefined });
      assertError(response, 404, 'TRANSACTION_NOT_FOUND');
    });
  }

  const singleChanges = [
    ['type', { type: 'INCOME' }],
    ['amount', { amount: '0.5000' }],
    ['description', { description: '  Teatro  ' }],
    ['date', { date: '2027-02-28' }],
    ['categoryId', { categoryId: leisure.id }],
  ];
  for (const [field, change] of singleChanges) {
    await t.test(`PATCH cambia solo ${field}`, async () => {
      const transaction = await create({ description: 'Original', amount: '100', date: '2026-12-05' });
      const response = await call('PATCH', path(transaction.id), { token: ana.token, body: change });
      assert.equal(response.status, 200, response.text);
      const updated = response.body.data;

      for (const key of ['type', 'amount', 'description', 'date']) {
        if (key !== field) assert.equal(updated[key], transaction[key], `${key} no debía cambiar`);
      }
      if (field !== 'categoryId') assert.deepEqual(updated.category, transaction.category);
      assert.equal(updated.id, transaction.id);
      assert.equal(updated.createdAt, transaction.createdAt);
      assert.notEqual(updated.updatedAt, transaction.updatedAt);
    });
  }

  await t.test('PATCH cambia varios campos y GET refleja el resultado', async () => {
    const transaction = await create();
    const change = {
      type: 'INCOME', amount: '123.4567', description: 'Reembolso', date: '2026-12-31', categoryId: leisure.id,
    };
    const response = await call('PATCH', path(transaction.id), { token: ana.token, body: change });
    assert.equal(response.status, 200);
    const fetched = await call('GET', path(transaction.id), { token: ana.token });
    assert.deepEqual(fetched.body.data, response.body.data);
    assert.equal(fetched.body.data.category.name, 'Ocio');
    assert.equal(fetched.body.data.amount, '123.4567');
  });

  const invalidPatches = [
    ['cuerpo vacío', {}], ['campo desconocido', { userId: ZERO_UUID }], ['importe cero', { amount: '0' }],
    ['importe nulo', { amount: null }], ['tipo inválido', { type: 'X' }], ['fecha inválida', { date: '2026-02-30' }],
    ['descripción vacía', { description: '   ' }], ['categoría inválida', { categoryId: 'abc' }],
  ];
  for (const [name, body] of invalidPatches) {
    await t.test(`PATCH rechaza ${name} sin modificar nada`, async () => {
      const transaction = await create();
      const response = await call('PATCH', path(transaction.id), { token: ana.token, body });
      assertError(response, 422, 'VALIDATION_ERROR');
      const stored = await call('GET', path(transaction.id), { token: ana.token });
      assert.deepEqual(stored.body.data, transaction);
    });
  }

  await t.test('PATCH rechaza una categoría ajena y conserva la original', async () => {
    const transaction = await create();
    const response = await call('PATCH', path(transaction.id), { token: ana.token, body: { categoryId: foreign.id } });
    assertError(response, 422, 'CATEGORY_NOT_FOUND');
    const stored = await call('GET', path(transaction.id), { token: ana.token });
    assert.equal(stored.body.data.category.id, food.id);
  });

  await t.test('PATCH de otro usuario devuelve 404 y no modifica el registro', async () => {
    const transaction = await create();
    const response = await call('PATCH', path(transaction.id), { token: luis.token, body: { description: 'Hackeado' } });
    assertError(response, 404, 'TRANSACTION_NOT_FOUND');
    const stored = await call('GET', path(transaction.id), { token: ana.token });
    assert.equal(stored.body.data.description, transaction.description);
  });

  await t.test('DELETE devuelve 204 sin cuerpo y la transacción desaparece', async () => {
    const transaction = await create();
    const response = await call('DELETE', path(transaction.id), { token: ana.token });
    assert.equal(response.status, 204);
    assert.equal(response.text, '');
    assertError(await call('GET', path(transaction.id), { token: ana.token }), 404, 'TRANSACTION_NOT_FOUND');
  });

  await t.test('DELETE repetido devuelve 404', async () => {
    const transaction = await create();
    assert.equal((await call('DELETE', path(transaction.id), { token: ana.token })).status, 204);
    assertError(await call('DELETE', path(transaction.id), { token: ana.token }), 404, 'TRANSACTION_NOT_FOUND');
  });

  await t.test('DELETE de otro usuario devuelve 404 y no borra el registro', async () => {
    const transaction = await create();
    assertError(await call('DELETE', path(transaction.id), { token: luis.token }), 404, 'TRANSACTION_NOT_FOUND');
    assert.equal((await call('GET', path(transaction.id), { token: ana.token })).status, 200);
  });

  await t.test('DELETE solo elimina el registro indicado', async () => {
    const keep = await create({ description: 'Se queda' });
    const remove = await create({ description: 'Se va' });
    await call('DELETE', path(remove.id), { token: ana.token });
    assert.ok(prisma.transactions.some((row) => row.id === keep.id));
    assert.ok(!prisma.transactions.some((row) => row.id === remove.id));
  });

  await t.test('ciclo completo crear → leer → editar → eliminar', async () => {
    const created = await create({ description: 'Ciclo' });
    const read = await call('GET', path(created.id), { token: ana.token });
    assert.equal(read.body.data.description, 'Ciclo');
    const edited = await call('PATCH', path(created.id), { token: ana.token, body: { description: 'Ciclo editado' } });
    assert.equal(edited.body.data.description, 'Ciclo editado');
    assert.equal((await call('DELETE', path(created.id), { token: ana.token })).status, 204);
    assertError(await call('GET', path(created.id), { token: ana.token }), 404, 'TRANSACTION_NOT_FOUND');
  });

  await t.test('rutas desconocidas del módulo devuelven 404 NOT_FOUND', async () => {
    assertError(await call('GET', `${path(ZERO_UUID)}/extra`, { token: ana.token }), 404, 'NOT_FOUND');
  });
});

test('Autenticación en las rutas de transacciones', async (t) => {
  const { addUser, call } = await startServer(t);
  const ana = await addUser('ana');

  const badHeaders = [
    ['esquema ausente', 'token'], ['esquema Basic', 'Basic abc'], ['Bearer sin valor', 'Bearer'],
    ['Bearer con dos valores', 'Bearer a b'], ['token inválido', 'Bearer no-es-un-jwt'],
  ];
  for (const [name, header] of badHeaders) {
    await t.test(`rechaza ${name}`, async () => {
      const response = await call('GET', '/api/v1/transactions', { headers: { Authorization: header } });
      assertError(response, 401, 'INVALID_TOKEN');
      assert.match(response.headers.get('www-authenticate'), /Bearer/);
    });
  }

  await t.test('rechaza un token expirado', async () => {
    const expired = await createToken(ana.id, { secret: SECRET, expiresIn: '-1s' });
    assertError(await call('GET', '/api/v1/transactions', { token: expired }), 401, 'INVALID_TOKEN');
  });

  await t.test('rechaza un token firmado con otro secreto', async () => {
    const forged = await createToken(ana.id, { secret: 'otro-secreto-distinto-con-mas-de-32-caracteres', expiresIn: '1h' });
    assertError(await call('GET', '/api/v1/transactions', { token: forged }), 401, 'INVALID_TOKEN');
  });

  await t.test('rechaza un token de un usuario que ya no existe', async () => {
    const orphan = await createToken(ZERO_UUID, { secret: SECRET, expiresIn: '1h' });
    assertError(await call('GET', '/api/v1/transactions', { token: orphan }), 401, 'INVALID_TOKEN');
  });
});