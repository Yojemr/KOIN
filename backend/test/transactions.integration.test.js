import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { loadEnvFile } from 'node:process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app.js';
import { createPrismaClient } from '../src/database.js';
import { createToken } from '../src/modules/auth/auth.service.js';
import { createApiRouter } from '../src/api.js';

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(backendDirectory, '.env');
if (existsSync(envFile)) loadEnvFile(envFile);

const databaseUrl = process.env.TEST_DATABASE_URL;
const SECRET = 'secreto-de-integracion-con-mas-de-32-caracteres';

function assertTestDatabase(url, environment) {
  assert.ok(URL.canParse(url), 'TEST_DATABASE_URL debe ser una URL de PostgreSQL válida.');
  const target = new URL(url);
  assert.ok(
    ['postgresql:', 'postgres:'].includes(target.protocol) &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname) &&
      /^\/[a-z0-9_]+_test$/.test(target.pathname) &&
      !target.search && !target.hash,
    'TEST_DATABASE_URL debe usar PostgreSQL local, una base terminada en _test y ningún parámetro de conexión.',
  );

  const name = target.pathname.slice(1);
  for (const variable of ['DATABASE_URL', 'DIRECT_URL']) {
    const configured = environment[variable];
    if (!configured) continue;
    assert.ok(URL.canParse(configured), `Revisa el formato de ${variable} antes de ejecutar las pruebas.`);
    const connection = new URL(configured);
    const configuredNames = [
      connection.pathname.slice(1) || connection.username,
      ...connection.searchParams.getAll('dbname'),
      ...connection.searchParams.getAll('database'),
    ];
    assert.ok(
      !configuredNames.some((value) => decodeURIComponent(value) === name),
      `TEST_DATABASE_URL debe usar un nombre de base distinto al de ${variable}.`,
    );
  }
}

test('la base de integración debe ser local, exclusiva y distinta de las bases de la API', () => {
  const testUrl = 'postgresql://koin@127.0.0.1:5432/koin_test';
  assert.doesNotThrow(() => assertTestDatabase(testUrl, {
    DIRECT_URL: 'postgresql://koin@db.example.test/koin_dev',
  }));
  assert.throws(() => assertTestDatabase('postgresql://koin@db.example.test/koin_test', {}), /PostgreSQL local/);
  assert.throws(() => assertTestDatabase(`${testUrl}?host=db.example.test`, {}), /PostgreSQL local/);
  assert.throws(() => assertTestDatabase('postgresql://koin@127.0.0.1/koin', {}), /terminada en _test/);

  for (const variable of ['DATABASE_URL', 'DIRECT_URL']) {
    assert.throws(() => assertTestDatabase(testUrl, {
      [variable]: 'postgresql://otro@localhost/koin%5Ftest?sslmode=require',
    }), new RegExp(variable));
  }
});

function runMigrations(url) {
  const prismaCli = path.join(backendDirectory, 'node_modules', 'prisma', 'build', 'index.js');
  execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
    cwd: backendDirectory,
    env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    stdio: 'pipe',
  });
}

test('API de transacciones (integración)', {
  skip: databaseUrl ? false : 'Define TEST_DATABASE_URL para ejecutar las pruebas de integración.',
}, async (t) => {
  assertTestDatabase(databaseUrl, process.env);
  runMigrations(databaseUrl);

  const prisma = createPrismaClient(databaseUrl);
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "budgets", "transactions", "categories", "users" RESTART IDENTITY CASCADE',
  );

  const app = createApp({
    prisma,
    allowedOrigins: [],
    routes: createApiRouter({ jwtSecret: SECRET, jwtExpiresIn: '1h' }),
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
      server.closeAllConnections();
    });
    await prisma.$disconnect();
  });

  let accountSequence = 0;

  async function call(method, route, { token, body, headers = {}, rawBody } = {}) {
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

    const response = await fetch(`${base}${route}`, {
      method,
      headers: requestHeaders,
      body: payload,
    });

    const text = await response.text();
    let json = null;
    if (text.length > 0) {
      try {
        json = JSON.parse(text);
      } catch {
        json = text;
      }
    }

    return { status: response.status, headers: response.headers, body: json, text };
  }

  async function createAccount(label = 'persona') {
    accountSequence += 1;
    const email = `${label}.${accountSequence}@example.test`;
    const password = 'ClaveSegura123!';
    const response = await call('POST', '/api/v1/auth/register', {
      body: {
        email,
        name: `Persona ${accountSequence}`,
        password,
        currency: 'COP',
      },
    });

    assert.equal(response.status, 201, JSON.stringify(response.body));
    return {
      token: response.body.data.token,
      user: response.body.data.user,
      email,
      password,
    };
  }

  async function createCategory(account, name) {
    return prisma.category.create({
      data: { userId: account.user.id, name },
      select: { id: true, name: true },
    });
  }

  async function createTransaction(account, category, overrides = {}) {
    const payload = {
      type: 'EXPENSE',
      amount: '100.00',
      description: 'Movimiento de prueba',
      date: '2026-12-03',
      categoryId: category.id,
      ...overrides,
    };

    const response = await call('POST', '/api/v1/transactions', {
      token: account.token,
      body: payload,
    });

    assert.equal(response.status, 201, JSON.stringify(response.body));
    return response.body.data;
  }

  function assertError(response, status, code) {
    assert.equal(response.status, status, JSON.stringify(response.body));
    assert.equal(response.body.error.code, code);
    assert.equal(typeof response.body.error.message, 'string');
    assert.ok(response.body.error.message.length > 0);
  }

  await t.test('categorías respetan los UUID, la propiedad y las restricciones de PostgreSQL', async () => {
    const owner = await createAccount('categoria');
    const other = await createAccount('otra-categoria');
    const own = { token: owner.token };
    const create = (token) => call('POST', '/api/v1/categories', { token, body: { name: 'Mercado' } });
    const created = await create(owner.token);
    assert.equal(created.status, 201);
    const { id } = created.body.data;
    const categoryUrl = `/api/v1/categories/${id}`;
    assert.equal(created.headers.get('location'), categoryUrl);
    assert.equal((await create(other.token)).status, 201);
    assertError(await create(owner.token), 409, 'CONFLICT');
    assertError(await call('GET', '/api/v1/categories', {}), 401, 'AUTH_REQUIRED');
    assertError(await call('GET', '/api/v1/categories/invalido', own), 422, 'VALIDATION_ERROR');
    assertError(await call('GET', categoryUrl, { token: other.token }), 404, 'NOT_FOUND');
    assertError(await call('PATCH', categoryUrl, { token: other.token, body: { name: 'Otro' } }), 404, 'NOT_FOUND');
    assertError(await call('DELETE', categoryUrl, { token: other.token }), 404, 'NOT_FOUND');

    const updated = await call('PATCH', categoryUrl, { ...own, body: { name: 'Alimentos' } });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.name, 'Alimentos');
    assert.deepEqual((await call('GET', '/api/v1/categories', own)).body.data.map((row) => row.id), [id]);
    await createTransaction(owner, { id });
    assertError(await call('DELETE', categoryUrl, own), 409, 'CONFLICT');
  });

  await t.test('perfil propio protege los importes y elimina sus relaciones de forma transaccional', async () => {
    const owner = await createAccount('perfil');
    const other = await createAccount('otro-perfil');
    const own = { token: owner.token };
    const path = '/api/v1/users/me';
    const profile = await call('GET', path, own);
    assert.equal(profile.status, 200);
    assert.equal(profile.body.data.id, owner.user.id);
    assert.equal(profile.body.data.passwordHash, undefined);
    assertError(await call('PATCH', path, { ...own, body: { userId: other.user.id } }), 422, 'VALIDATION_ERROR');
    const changed = await call('PATCH', path, {
      ...own, body: { name: 'Nombre de prueba', currency: 'usd', baseBudget: '100.1250' },
    });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.data.currency, 'USD');
    assert.equal(changed.body.data.baseBudget, '100.125');
    assertError(await call('PATCH', path, { ...own, body: { currency: 'COP' } }), 409, 'CONFLICT');

    const category = await createCategory(owner, 'Prueba de perfil');
    await createTransaction(owner, category);
    await prisma.budget.create({
      data: { userId: owner.user.id, categoryId: category.id, month: new Date('2026-12-01'), limit: '10' },
    });
    assert.equal((await call('DELETE', path, own)).status, 204);
    assertError(await call('GET', path, own), 401, 'INVALID_TOKEN');
    assert.equal(await prisma.transaction.count({ where: { userId: owner.user.id } }), 0);
    assert.equal(await prisma.budget.count({ where: { userId: owner.user.id } }), 0);
    assert.equal(await prisma.category.count({ where: { userId: owner.user.id } }), 0);
    assert.equal((await call('GET', path, { token: other.token })).body.data.id, other.user.id);
  });

  await t.test('protege todas las rutas de transacciones', async (t) => {
    const account = await createAccount('auth');

    await t.test('exige la cabecera Authorization', async () => {
      const response = await call('GET', '/api/v1/transactions');
      assertError(response, 401, 'AUTH_REQUIRED');
      assert.match(response.headers.get('www-authenticate'), /Bearer/);
    });

    for (const [name, header] of [
      ['sin esquema', 'token'],
      ['esquema incorrecto', 'Token abc.def.ghi'],
      ['sin valor', 'Bearer'],
      ['valor vacío', 'Bearer   '],
      ['dos tokens', 'Bearer a b'],
      ['texto arbitrario', 'Bearer no-es-un-jwt'],
    ]) {
      await t.test(`rechaza la cabecera ${name}`, async () => {
        const response = await call('GET', '/api/v1/transactions', {
          headers: { Authorization: header },
        });
        assertError(response, 401, 'INVALID_TOKEN');
      });
    }

    await t.test('rechaza un token con firma inválida', async () => {
      const [header, payload] = account.token.split('.');
      const response = await call('GET', '/api/v1/transactions', {
        token: `${header}.${payload}.firma-invalida`,
      });
      assertError(response, 401, 'INVALID_TOKEN');
    });

    await t.test('rechaza un token expirado', async () => {
      const expired = await createToken(account.user.id, { secret: SECRET, expiresIn: '-1s' });
      const response = await call('GET', '/api/v1/transactions', { token: expired });
      assertError(response, 401, 'INVALID_TOKEN');
    });

    await t.test('rechaza un token de un usuario inexistente', async () => {
      const orphan = await createToken('00000000-0000-4000-8000-000000000000', {
        secret: SECRET,
        expiresIn: '1h',
      });
      const response = await call('GET', '/api/v1/transactions', { token: orphan });
      assertError(response, 401, 'INVALID_TOKEN');
    });

    await t.test('acepta el token del usuario autenticado', async () => {
      const response = await call('GET', '/api/v1/transactions', { token: account.token });
      assert.equal(response.status, 200);
      assert.deepEqual(response.body.data, []);
    });
  });

  await t.test('crea transacciones', async (t) => {
    const account = await createAccount('crear');
    const category = await createCategory(account, 'Mercado');
    const other = await createAccount('ajeno');

    await t.test('crea un egreso con la estructura esperada', async () => {
      const response = await call('POST', '/api/v1/transactions', {
        token: account.token,
        body: {
          type: 'EXPENSE',
          amount: '35000.00',
          description: 'Mercado',
          date: '2026-12-03',
          categoryId: category.id,
        },
      });

      assert.equal(response.status, 201);
      assert.equal(response.headers.get('location'), `/api/v1/transactions/${response.body.data.id}`);
      assert.deepEqual(Object.keys(response.body.data).sort(), [
        'amount',
        'category',
        'createdAt',
        'date',
        'description',
        'id',
        'type',
        'updatedAt',
      ]);
      assert.equal(response.body.data.type, 'EXPENSE');
      assert.equal(response.body.data.amount, '35000');
      assert.equal(response.body.data.description, 'Mercado');
      assert.equal(response.body.data.date, '2026-12-03');
      assert.deepEqual(response.body.data.category, { id: category.id, name: category.name });
      assert.equal('userId' in response.body.data, false);
      assert.ok(!Number.isNaN(Date.parse(response.body.data.createdAt)));
      assert.ok(!Number.isNaN(Date.parse(response.body.data.updatedAt)));
    });

    await t.test('crea un ingreso', async () => {
      const transaction = await createTransaction(account, category, {
        type: 'INCOME',
        amount: '1500000',
        description: 'Salario',
        date: '2026-12-01',
      });
      assert.equal(transaction.type, 'INCOME');
      assert.equal(transaction.amount, '1500000');
    });

    await t.test('recorta los espacios de la descripción', async () => {
      const transaction = await createTransaction(account, category, {
        description: '   Pan del barrio   ',
      });
      assert.equal(transaction.description, 'Pan del barrio');
    });

    await t.test('conserva la precisión de cuatro decimales', async () => {
      const transaction = await createTransaction(account, category, { amount: '0.0001' });
      assert.equal(transaction.amount, '0.0001');
    });

    await t.test('acepta el importe máximo del esquema', async () => {
      const transaction = await createTransaction(account, category, {
        amount: '999999999999999.9999',
      });
      assert.equal(transaction.amount, '999999999999999.9999');
    });

    await t.test('normaliza el UUID de la categoría', async () => {
      const transaction = await createTransaction(account, category, {
        categoryId: category.id.toUpperCase(),
      });
      assert.equal(transaction.category.id, category.id);
    });

    const invalidPayloads = [
      ['importe numérico', { amount: 10 }],
      ['importe cero', { amount: '0' }],
      ['importe negativo', { amount: '-5' }],
      ['importe con demasiados decimales', { amount: '1.23456' }],
      ['importe con ceros a la izquierda', { amount: '001' }],
      ['tipo inválido', { type: 'TRANSFER' }],
      ['tipo en minúsculas', { type: 'expense' }],
      ['fecha inválida', { date: '2026-02-30' }],
      ['fecha con hora', { date: '2026-12-03T00:00:00Z' }],
      ['descripción vacía', { description: '' }],
      ['descripción larga', { description: 'x'.repeat(301) }],
      ['categoría con formato inválido', { categoryId: 'abc' }],
      ['campo desconocido', { userId: '00000000-0000-4000-8000-000000000000' }],
    ];

    for (const [name, override] of invalidPayloads) {
      await t.test(`rechaza ${name}`, async () => {
        const response = await call('POST', '/api/v1/transactions', {
          token: account.token,
          body: {
            type: 'EXPENSE',
            amount: '10',
            description: 'Válido',
            date: '2026-12-03',
            categoryId: category.id,
            ...override,
          },
        });
        assertError(response, 422, 'VALIDATION_ERROR');
      });
    }

    await t.test('rechaza un cuerpo sin campos', async () => {
      const response = await call('POST', '/api/v1/transactions', {
        token: account.token,
        body: {},
      });
      assertError(response, 422, 'VALIDATION_ERROR');
      assert.deepEqual(
        response.body.error.details.map((detail) => detail.field).sort(),
        ['amount', 'categoryId', 'date', 'description', 'type'],
      );
    });

    await t.test('rechaza un cuerpo nulo', async () => {
      const response = await call('POST', '/api/v1/transactions', {
        token: account.token,
        rawBody: 'null',
      });
      // El analizador JSON estricto de Express solo acepta objetos y arreglos.
      assertError(response, 400, 'INVALID_JSON');
    });

    await t.test('rechaza JSON inválido', async () => {
      const response = await call('POST', '/api/v1/transactions', {
        token: account.token,
        rawBody: '{"amount":',
      });
      assertError(response, 400, 'INVALID_JSON');
    });

    await t.test('rechaza una categoría de otro usuario', async () => {
      const foreignCategory = await createCategory(other, 'Ajena');
      const before = await prisma.transaction.count({ where: { userId: account.user.id } });
      const response = await call('POST', '/api/v1/transactions', {
        token: account.token,
        body: {
          type: 'EXPENSE',
          amount: '10',
          description: 'Intento ajeno',
          date: '2026-12-03',
          categoryId: foreignCategory.id,
        },
      });
      assertError(response, 422, 'CATEGORY_NOT_FOUND');
      assert.equal(await prisma.transaction.count({ where: { userId: account.user.id } }), before);
    });

    await t.test('rechaza una categoría inexistente', async () => {
      const response = await call('POST', '/api/v1/transactions', {
        token: account.token,
        body: {
          type: 'EXPENSE',
          amount: '10',
          description: 'Categoría fantasma',
          date: '2026-12-03',
          categoryId: '00000000-0000-4000-8000-000000000000',
        },
      });
      assertError(response, 422, 'CATEGORY_NOT_FOUND');
    });

    await t.test('rechaza la creación sin autenticación', async () => {
      const response = await call('POST', '/api/v1/transactions', {
        body: {
          type: 'EXPENSE',
          amount: '10',
          description: 'Sin sesión',
          date: '2026-12-03',
          categoryId: category.id,
        },
      });
      assertError(response, 401, 'AUTH_REQUIRED');
    });
  });

  await t.test('lista, filtra y pagina transacciones', async (t) => {
    const account = await createAccount('lista');
    const other = await createAccount('lista-ajena');
    const food = await createCategory(account, 'Comida');
    const salary = await createCategory(account, 'Salario');
    const transport = await createCategory(account, 'Transporte');
    const otherCategory = await createCategory(other, 'Comida ajena');

    const fixtures = [
      { date: '2026-11-30', type: 'EXPENSE', amount: '10', description: 'Mercado noviembre', category: food },
      { date: '2026-12-01', type: 'EXPENSE', amount: '20', description: 'Mercado diciembre', category: food },
      { date: '2026-12-03', type: 'INCOME', amount: '100', description: 'Salario diciembre', category: salary },
      { date: '2026-12-31', type: 'EXPENSE', amount: '30', description: 'Bus fin de mes', category: transport },
      { date: '2027-01-01', type: 'EXPENSE', amount: '40', description: 'Mercado enero', category: food },
    ];

    for (const { category, ...fixture } of fixtures) {
      await createTransaction(account, category, fixture);
    }

    const foreign = await createTransaction(other, otherCategory, {
      description: 'Movimiento ajeno',
      date: '2026-12-15',
    });

    async function list(query = '') {
      return call('GET', `/api/v1/transactions${query}`, { token: account.token });
    }

    await t.test('devuelve todos los movimientos del usuario ordenados por fecha', async () => {
      const response = await list();
      assert.equal(response.status, 200);
      assert.equal(response.body.data.length, 5);
      assert.deepEqual(response.body.data.map((item) => item.date), [
        '2027-01-01',
        '2026-12-31',
        '2026-12-03',
        '2026-12-01',
        '2026-11-30',
      ]);
      assert.deepEqual(response.body.pagination, {
        page: 1,
        limit: 20,
        total: 5,
        totalPages: 1,
      });
      assert.equal(response.headers.get('cache-control'), 'no-store');
    });

    await t.test('no mezcla movimientos de otros usuarios', async () => {
      const response = await list();
      assert.equal(response.body.data.some((item) => item.id === foreign.id), false);
    });

    await t.test('incluye los límites del rango de fechas', async () => {
      const response = await list('?from=2026-12-01&to=2026-12-31');
      assert.equal(response.body.data.length, 3);
      assert.deepEqual(response.body.data.map((item) => item.date), [
        '2026-12-31',
        '2026-12-03',
        '2026-12-01',
      ]);
    });

    await t.test('aplica solo la fecha inicial', async () => {
      const response = await list('?from=2026-12-01');
      assert.equal(response.body.data.length, 4);
    });

    await t.test('aplica solo la fecha final', async () => {
      const response = await list('?to=2026-12-01');
      assert.equal(response.body.data.length, 2);
      assert.deepEqual(response.body.data.map((item) => item.date), ['2026-12-01', '2026-11-30']);
    });

    await t.test('filtra por tipo INCOME', async () => {
      const response = await list('?type=INCOME');
      assert.equal(response.body.data.length, 1);
      assert.equal(response.body.data[0].type, 'INCOME');
    });

    await t.test('filtra por tipo EXPENSE', async () => {
      const response = await list('?type=EXPENSE');
      assert.equal(response.body.data.length, 4);
    });

    await t.test('filtra por categoría', async () => {
      const response = await list(`?categoryId=${food.id}`);
      assert.equal(response.body.data.length, 3);
      assert.ok(response.body.data.every((item) => item.category.id === food.id));
    });

    await t.test('combina fecha, tipo y categoría', async () => {
      const response = await list(
        `?from=2026-12-01&to=2026-12-31&type=EXPENSE&categoryId=${food.id}`,
      );
      assert.equal(response.body.data.length, 1);
      assert.equal(response.body.data[0].description, 'Mercado diciembre');
    });

    await t.test('busca por texto sin distinguir mayúsculas', async () => {
      const response = await list('?q=MERCADO');
      assert.equal(response.body.data.length, 3);
    });

    await t.test('busca coincidencias parciales', async () => {
      const response = await list('?q=diciembre');
      assert.equal(response.body.data.length, 2);
    });

    await t.test('combina búsqueda y categoría', async () => {
      const response = await list(`?q=mercado&categoryId=${food.id}`);
      assert.equal(response.body.data.length, 3);
    });

    await t.test('devuelve una lista vacía cuando no hay coincidencias', async () => {
      const response = await list('?q=inexistente');
      assert.equal(response.status, 200);
      assert.deepEqual(response.body.data, []);
      assert.deepEqual(response.body.pagination, { page: 1, limit: 20, total: 0, totalPages: 0 });
    });

    await t.test('filtra por una categoría ajena sin exponer datos', async () => {
      const response = await list(`?categoryId=${otherCategory.id}`);
      assert.equal(response.status, 200);
      assert.deepEqual(response.body.data, []);
    });

    await t.test('pagina con límite y página', async () => {
      const response = await list('?limit=2&page=2');
      assert.equal(response.body.data.length, 2);
      assert.deepEqual(response.body.pagination, {
        page: 2,
        limit: 2,
        total: 5,
        totalPages: 3,
      });
      assert.deepEqual(response.body.data.map((item) => item.date), ['2026-12-03', '2026-12-01']);
    });

    await t.test('devuelve una página vacía fuera del rango', async () => {
      const response = await list('?page=10&limit=2');
      assert.deepEqual(response.body.data, []);
      assert.deepEqual(response.body.pagination, {
        page: 10,
        limit: 2,
        total: 5,
        totalPages: 3,
      });
    });

    await t.test('acepta el límite máximo', async () => {
      const response = await list('?limit=100');
      assert.equal(response.status, 200);
      assert.equal(response.body.pagination.limit, 100);
    });

    await t.test('ignora los filtros vacíos', async () => {
      const response = await list('?q=&type=&from=&to=&categoryId=');
      assert.equal(response.body.data.length, 5);
    });

    const invalidQueries = [
      ['fecha inicial inválida', '?from=2026-02-30', 'VALIDATION_ERROR'],
      ['fecha final inválida', '?to=ayer', 'VALIDATION_ERROR'],
      ['rango invertido', '?from=2026-12-31&to=2026-12-01', 'VALIDATION_ERROR'],
      ['tipo inválido', '?type=TRANSFER', 'VALIDATION_ERROR'],
      ['categoría inválida', '?categoryId=123', 'VALIDATION_ERROR'],
      ['búsqueda larga', `?q=${'x'.repeat(101)}`, 'VALIDATION_ERROR'],
      ['página cero', '?page=0', 'VALIDATION_ERROR'],
      ['página no numérica', '?page=abc', 'VALIDATION_ERROR'],
      ['límite cero', '?limit=0', 'VALIDATION_ERROR'],
      ['límite superior', '?limit=101', 'VALIDATION_ERROR'],
      ['filtro desconocido', '?sort=amount', 'VALIDATION_ERROR'],
      ['parámetro repetido', '?type=INCOME&type=EXPENSE', 'VALIDATION_ERROR'],
    ];

    for (const [name, query] of invalidQueries) {
      await t.test(`rechaza ${name}`, async () => {
        const response = await list(query);
        assertError(response, 422, 'VALIDATION_ERROR');
      });
    }

    await t.test('exige autenticación en el listado', async () => {
      const response = await call('GET', '/api/v1/transactions');
      assertError(response, 401, 'AUTH_REQUIRED');
    });
  });

  await t.test('busca texto literal sin interpretar comodines SQL', async (t) => {
    const account = await createAccount('comodines');
    const category = await createCategory(account, 'Búsqueda');
    for (const description of ['Descuento 50%', 'Archivo_final', 'Archivo-final', 'Normal', 'Ruta C:\\datos']) {
      await createTransaction(account, category, { description });
    }

    async function search(q) {
      const response = await call('GET', `/api/v1/transactions?q=${encodeURIComponent(q)}`, {
        token: account.token,
      });
      assert.equal(response.status, 200, JSON.stringify(response.body));
      return response.body.data.map((item) => item.description).sort();
    }

    await t.test('el porcentaje solo coincide con porcentajes', async () => {
      assert.deepEqual(await search('%'), ['Descuento 50%']);
    });

    await t.test('el guion bajo solo coincide con guiones bajos', async () => {
      assert.deepEqual(await search('_'), ['Archivo_final']);
      assert.deepEqual(await search('archivo_'), ['Archivo_final']);
    });

    await t.test('la barra invertida se busca de forma literal', async () => {
      assert.deepEqual(await search('\\'), ['Ruta C:\\datos']);
    });

    await t.test('sigue sin distinguir mayúsculas', async () => {
      assert.deepEqual(await search('NORMAL'), ['Normal']);
    });
  });

  await t.test('consulta transacciones individuales', async (t) => {
    const account = await createAccount('detalle');
    const other = await createAccount('detalle-ajeno');
    const category = await createCategory(account, 'Hogar');
    const transaction = await createTransaction(account, category, {
      description: 'Arriendo',
      amount: '800000',
    });

    await t.test('devuelve el movimiento propio', async () => {
      const response = await call('GET', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
      });
      assert.equal(response.status, 200);
      assert.deepEqual(response.body.data, transaction);
    });

    await t.test('acepta el identificador en mayúsculas', async () => {
      const response = await call('GET', `/api/v1/transactions/${transaction.id.toUpperCase()}`, {
        token: account.token,
      });
      assert.equal(response.status, 200);
      assert.equal(response.body.data.id, transaction.id);
    });

    await t.test('oculta el movimiento de otro usuario', async () => {
      const response = await call('GET', `/api/v1/transactions/${transaction.id}`, {
        token: other.token,
      });
      assertError(response, 404, 'TRANSACTION_NOT_FOUND');
    });

    await t.test('devuelve 404 para un identificador inexistente', async () => {
      const response = await call('GET', '/api/v1/transactions/00000000-0000-4000-8000-000000000000', {
        token: account.token,
      });
      assertError(response, 404, 'TRANSACTION_NOT_FOUND');
    });

    for (const [name, id] of [
      ['mal formado', 'abc'],
      ['corto', 'f85e154b-641c-4bcd-81dc-ee45dd91a4d'],
      ['con caracteres inválidos', 'z85e154b-641c-4bcd-81dc-ee45dd91a4de'],
    ]) {
      await t.test(`rechaza un identificador ${name}`, async () => {
        const response = await call('GET', `/api/v1/transactions/${id}`, {
          token: account.token,
        });
        assertError(response, 422, 'VALIDATION_ERROR');
      });
    }

    await t.test('exige autenticación', async () => {
      const response = await call('GET', `/api/v1/transactions/${transaction.id}`);
      assertError(response, 401, 'AUTH_REQUIRED');
    });
  });

  await t.test('actualiza transacciones', async (t) => {
    const account = await createAccount('editar');
    const other = await createAccount('editar-ajeno');
    const category = await createCategory(account, 'Ocio');
    const replacement = await createCategory(account, 'Educación');
    const foreignCategory = await createCategory(other, 'Ocio ajeno');

    async function fresh(overrides = {}) {
      return createTransaction(account, category, {
        description: 'Cine',
        amount: '25000',
        date: '2026-12-05',
        ...overrides,
      });
    }

    const singleFieldCases = [
      ['tipo', { type: 'INCOME' }, (data) => assert.equal(data.type, 'INCOME')],
      ['importe', { amount: '0.5000' }, (data) => assert.equal(data.amount, '0.5')],
      ['descripción', { description: '  Teatro  ' }, (data) => assert.equal(data.description, 'Teatro')],
      ['fecha', { date: '2027-02-28' }, (data) => assert.equal(data.date, '2027-02-28')],
      ['categoría', { categoryId: replacement.id }, (data) => assert.equal(data.category.id, replacement.id)],
    ];

    for (const [name, change, verify] of singleFieldCases) {
      await t.test(`actualiza solo ${name}`, async () => {
        const transaction = await fresh();
        const response = await call('PATCH', `/api/v1/transactions/${transaction.id}`, {
          token: account.token,
          body: change,
        });
        assert.equal(response.status, 200);
        verify(response.body.data);

        if (!('description' in change)) {
          assert.equal(response.body.data.description, transaction.description);
        }
        if (!('amount' in change)) {
          assert.equal(response.body.data.amount, transaction.amount);
        }
        if (!('date' in change)) {
          assert.equal(response.body.data.date, transaction.date);
        }
        if (!('type' in change)) {
          assert.equal(response.body.data.type, transaction.type);
        }
        if (!('categoryId' in change)) {
          assert.deepEqual(response.body.data.category, transaction.category);
        }
      });
    }

    await t.test('actualiza varios campos a la vez', async () => {
      const transaction = await fresh();
      const response = await call('PATCH', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
        body: {
          type: 'INCOME',
          amount: '123.4567',
          description: 'Reembolso',
          date: '2026-12-31',
          categoryId: replacement.id,
        },
      });
      assert.equal(response.status, 200);
      assert.equal(response.body.data.type, 'INCOME');
      assert.equal(response.body.data.amount, '123.4567');
      assert.equal(response.body.data.description, 'Reembolso');
      assert.equal(response.body.data.date, '2026-12-31');
      assert.equal(response.body.data.category.id, replacement.id);
      assert.equal(response.body.data.id, transaction.id);
      assert.ok(Date.parse(response.body.data.updatedAt) >= Date.parse(transaction.updatedAt));
    });

    await t.test('refleja el cambio en la consulta posterior', async () => {
      const transaction = await fresh();
      await call('PATCH', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
        body: { description: 'Cine actualizado' },
      });

      const response = await call('GET', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
      });
      assert.equal(response.body.data.description, 'Cine actualizado');
    });

    await t.test('rechaza un cuerpo vacío', async () => {
      const transaction = await fresh();
      const response = await call('PATCH', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
        body: {},
      });
      assertError(response, 422, 'VALIDATION_ERROR');
    });

    const invalidUpdates = [
      ['campo desconocido', { userId: '00000000-0000-4000-8000-000000000000' }],
      ['importe nulo', { amount: null }],
      ['importe numérico', { amount: 10 }],
      ['importe cero', { amount: '0' }],
      ['tipo inválido', { type: 'X' }],
      ['fecha inválida', { date: '2026-02-30' }],
      ['descripción vacía', { description: '  ' }],
      ['categoría inválida', { categoryId: 'abc' }],
    ];

    for (const [name, body] of invalidUpdates) {
      await t.test(`rechaza ${name}`, async () => {
        const transaction = await fresh();
        const response = await call('PATCH', `/api/v1/transactions/${transaction.id}`, {
          token: account.token,
          body,
        });
        assertError(response, 422, 'VALIDATION_ERROR');
      });
    }

    await t.test('rechaza una categoría de otro usuario', async () => {
      const transaction = await fresh();
      const response = await call('PATCH', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
        body: { categoryId: foreignCategory.id },
      });
      assertError(response, 422, 'CATEGORY_NOT_FOUND');
    });

    await t.test('oculta el movimiento de otro usuario', async () => {
      const transaction = await fresh();
      const response = await call('PATCH', `/api/v1/transactions/${transaction.id}`, {
        token: other.token,
        body: { description: 'Ajeno' },
      });
      assertError(response, 404, 'TRANSACTION_NOT_FOUND');
    });

    await t.test('devuelve 404 para un movimiento inexistente', async () => {
      const response = await call('PATCH', '/api/v1/transactions/00000000-0000-4000-8000-000000000000', {
        token: account.token,
        body: { description: 'Fantasma' },
      });
      assertError(response, 404, 'TRANSACTION_NOT_FOUND');
    });

    await t.test('rechaza un identificador mal formado', async () => {
      const response = await call('PATCH', '/api/v1/transactions/abc', {
        token: account.token,
        body: { description: 'X' },
      });
      assertError(response, 422, 'VALIDATION_ERROR');
    });

    await t.test('exige autenticación', async () => {
      const transaction = await fresh();
      const response = await call('PATCH', `/api/v1/transactions/${transaction.id}`, {
        body: { description: 'Sin sesión' },
      });
      assertError(response, 401, 'AUTH_REQUIRED');
    });
  });

  await t.test('elimina transacciones', async (t) => {
    const account = await createAccount('eliminar');
    const other = await createAccount('eliminar-ajeno');
    const category = await createCategory(account, 'Varios');

    await t.test('elimina un movimiento propio y devuelve 204', async () => {
      const transaction = await createTransaction(account, category);
      const response = await call('DELETE', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
      });
      assert.equal(response.status, 204);
      assert.equal(response.text, '');

      const after = await call('GET', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
      });
      assertError(after, 404, 'TRANSACTION_NOT_FOUND');
    });

    await t.test('devuelve 404 al repetir la eliminación', async () => {
      const transaction = await createTransaction(account, category);
      const first = await call('DELETE', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
      });
      assert.equal(first.status, 204);

      const second = await call('DELETE', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
      });
      assertError(second, 404, 'TRANSACTION_NOT_FOUND');
    });

    await t.test('no permite eliminar movimientos de otro usuario', async () => {
      const transaction = await createTransaction(account, category);
      const response = await call('DELETE', `/api/v1/transactions/${transaction.id}`, {
        token: other.token,
      });
      assertError(response, 404, 'TRANSACTION_NOT_FOUND');

      const stillThere = await call('GET', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
      });
      assert.equal(stillThere.status, 200);
    });

    await t.test('devuelve 404 para un identificador inexistente', async () => {
      const response = await call('DELETE', '/api/v1/transactions/00000000-0000-4000-8000-000000000000', {
        token: account.token,
      });
      assertError(response, 404, 'TRANSACTION_NOT_FOUND');
    });

    await t.test('rechaza un identificador mal formado', async () => {
      const response = await call('DELETE', '/api/v1/transactions/abc', {
        token: account.token,
      });
      assertError(response, 422, 'VALIDATION_ERROR');
    });

    await t.test('reduce el total del listado', async () => {
      const before = await call('GET', '/api/v1/transactions?limit=100', { token: account.token });
      const transaction = await createTransaction(account, category);
      const during = await call('GET', '/api/v1/transactions?limit=100', { token: account.token });
      await call('DELETE', `/api/v1/transactions/${transaction.id}`, { token: account.token });
      const after = await call('GET', '/api/v1/transactions?limit=100', { token: account.token });

      assert.equal(during.body.pagination.total, before.body.pagination.total + 1);
      assert.equal(after.body.pagination.total, before.body.pagination.total);
    });

    await t.test('exige autenticación', async () => {
      const transaction = await createTransaction(account, category);
      const response = await call('DELETE', `/api/v1/transactions/${transaction.id}`);
      assertError(response, 401, 'AUTH_REQUIRED');
    });
  });

  await t.test('precisiones y aislamiento de datos', async (t) => {
    const account = await createAccount('precision');
    const other = await createAccount('precision-ajena');
    const category = await createCategory(account, 'Precisión');
    const foreignCategory = await createCategory(other, 'Precisión ajena');

    const preciseAmounts = [
      '0.0001',
      '0.1',
      '0.2',
      '1.0001',
      '10.9999',
      '123456789012345.6789',
      '999999999999999.9999',
    ];

    for (const amount of preciseAmounts) {
      await t.test(`conserva exactamente el importe ${amount}`, async () => {
        const transaction = await createTransaction(account, category, { amount });
        assert.equal(transaction.amount, amount);

        const row = await prisma.transaction.findUnique({
          where: { id: transaction.id },
          select: { amount: true },
        });
        assert.equal(row.amount.toString(), amount);
      });
    }

    await t.test('guarda descripciones con contenido SQL sin ejecutarlo', async () => {
      const description = "'; DROP TABLE transactions; --";
      const transaction = await createTransaction(account, category, { description });
      assert.equal(transaction.description, description);

      const response = await call('GET', '/api/v1/transactions?q=DROP%20TABLE', {
        token: account.token,
      });
      assert.equal(response.status, 200);
      assert.equal(response.body.data.length, 1);

      const stillExists = await prisma.transaction.count({ where: { id: transaction.id } });
      assert.equal(stillExists, 1);
    });

    await t.test('guarda contenido HTML como texto', async () => {
      const description = '<img src=x onerror="alert(1)">';
      const transaction = await createTransaction(account, category, { description });
      assert.equal(transaction.description, description);
    });

    await t.test('no permite mezclar la categoría de otro usuario en una edición', async () => {
      const transaction = await createTransaction(account, category);
      const response = await call('PATCH', `/api/v1/transactions/${transaction.id}`, {
        token: account.token,
        body: { categoryId: foreignCategory.id },
      });
      assertError(response, 422, 'CATEGORY_NOT_FOUND');

      const stored = await prisma.transaction.findUnique({
        where: { id: transaction.id },
        select: { categoryId: true },
      });
      assert.equal(stored.categoryId, category.id);
    });

    await t.test('la base de datos rechaza una categoría de otro usuario', async () => {
      await assert.rejects(() => prisma.transaction.create({
        data: {
          userId: account.user.id,
          categoryId: foreignCategory.id,
          type: 'EXPENSE',
          amount: '10',
          description: 'Intento directo',
          date: new Date('2026-12-03T00:00:00.000Z'),
        },
      }));
    });

    await t.test('mantiene aislados los listados entre usuarios', async () => {
      const own = await call('GET', '/api/v1/transactions?limit=100', { token: account.token });
      const foreign = await call('GET', '/api/v1/transactions?limit=100', { token: other.token });
      const ownIds = new Set(own.body.data.map((item) => item.id));

      assert.ok(foreign.body.data.every((item) => !ownIds.has(item.id)));
    });
  });

  await t.test('flujo de autenticación requerido por transacciones', async (t) => {
    accountSequence += 1;
    const email = `flujo.${accountSequence}@example.test`;
    const password = 'ClaveSegura123!';

    await t.test('registra una cuenta y entrega un token utilizable', async () => {
      const response = await call('POST', '/api/v1/auth/register', {
        body: {
          email,
          name: 'Persona del flujo',
          password,
          currency: 'cop',
          baseBudget: '0',
        },
      });

      assert.equal(response.status, 201);
      assert.equal(response.body.data.user.email, email);
      assert.equal(response.body.data.user.currency, 'COP');
      assert.equal(response.body.data.user.baseBudget, '0');
      assert.equal('passwordHash' in response.body.data.user, false);
      assert.equal(response.body.data.token.split('.').length, 3);

      const list = await call('GET', '/api/v1/transactions', {
        token: response.body.data.token,
      });
      assert.equal(list.status, 200);
    });

    await t.test('rechaza un correo duplicado sin distinguir mayúsculas', async () => {
      const response = await call('POST', '/api/v1/auth/register', {
        body: {
          email: email.toUpperCase(),
          name: 'Otra persona',
          password,
          currency: 'COP',
        },
      });
      assertError(response, 409, 'EMAIL_TAKEN');
    });

    await t.test('rechaza un registro inválido', async () => {
      const response = await call('POST', '/api/v1/auth/register', {
        body: { email: 'roto', name: '', password: '123', currency: 'X' },
      });
      assertError(response, 422, 'VALIDATION_ERROR');
    });

    await t.test('inicia sesión con las credenciales correctas', async () => {
      const response = await call('POST', '/api/v1/auth/login', {
        body: { email: email.toUpperCase(), password },
      });
      assert.equal(response.status, 200);
      assert.equal(response.body.data.user.email, email);

      const list = await call('GET', '/api/v1/transactions', {
        token: response.body.data.token,
      });
      assert.equal(list.status, 200);
    });

    for (const [name, body] of [
      ['contraseña incorrecta', { email, password: 'OtraClave123!' }],
      ['contraseña corta incorrecta', { email, password: 'abc' }],
      ['correo inexistente', { email: 'nadie@example.test', password }],
    ]) {
      await t.test(`rechaza el inicio de sesión con ${name}`, async () => {
        const response = await call('POST', '/api/v1/auth/login', { body });
        assertError(response, 401, 'INVALID_CREDENTIALS');
      });
    }

    await t.test('rechaza un inicio de sesión mal formado', async () => {
      const response = await call('POST', '/api/v1/auth/login', {
        body: { email: 'roto' },
      });
      assertError(response, 422, 'VALIDATION_ERROR');
    });
  });

  await t.test('responde 404 en rutas desconocidas del módulo', async (t) => {
    const account = await createAccount('rutas');

    await t.test('sin autenticación devuelve 401 antes del 404', async () => {
      const response = await call('GET', '/api/v1/transactions/abc/extra');
      assertError(response, 401, 'AUTH_REQUIRED');
    });

    await t.test('con autenticación devuelve 404', async () => {
      const response = await call('GET', '/api/v1/transactions/abc/extra', {
        token: account.token,
      });
      assertError(response, 404, 'NOT_FOUND');
    });
  });
});
