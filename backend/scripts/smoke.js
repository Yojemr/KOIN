// Smoke test de punta a punta. Requiere la API corriendo y migraciones aplicadas.
// Uso: pnpm smoke   (BASE_URL opcional, por defecto http://127.0.0.1:3000)
import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:3000';
let passed = 0;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ok   ${name}`);
  } catch (err) {
    console.error(`  FAIL ${name}\n       ${err.message}`);
    process.exitCode = 1;
  }
}

const stamp = Date.now();
const pw = 'Clave-demo-123';
const A = { email: `a.${stamp}@koin.test`, name: 'Ana Demo', password: pw };
const B = { email: `b.${stamp}@koin.test`, name: 'Beto Demo', password: pw };
let tokenA, tokenB, catA, tx1, tx2;

console.log(`Smoke test contra ${BASE}`);

await check('health: API y BD conectadas', async () => {
  const r = await call('GET', '/health');
  assert.equal(r.status, 200);
});

await check('swagger: /openapi.json y /docs responden', async () => {
  assert.equal((await call('GET', '/openapi.json')).status, 200);
  assert.equal((await fetch(`${BASE}/docs/`)).status, 200);
});

await check('auth: registro devuelve JWT y no filtra passwordHash', async () => {
  const r = await call('POST', '/auth/register', { body: A });
  assert.equal(r.status, 201);
  assert.ok(r.body.token);
  assert.equal(r.body.user.passwordHash, undefined);
  tokenA = r.body.token;
  tokenB = (await call('POST', '/auth/register', { body: B })).body.token;
});

await check('auth: email duplicado -> 409, password corta -> 400', async () => {
  assert.equal((await call('POST', '/auth/register', { body: A })).status, 409);
  assert.equal((await call('POST', '/auth/register', { body: { ...B, email: 'x@koin.test', password: '123' } })).status, 400);
});

await check('auth: login ok y credenciales malas -> 401', async () => {
  const ok = await call('POST', '/auth/login', { body: { email: A.email, password: pw } });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);
  assert.equal((await call('POST', '/auth/login', { body: { email: A.email, password: 'incorrecta1' } })).status, 401);
});

await check('jwt: sin token o token falso -> 401', async () => {
  assert.equal((await call('GET', '/transactions')).status, 401);
  assert.equal((await call('GET', '/users/me', { token: 'abc.def.ghi' })).status, 401);
});

await check('users: GET y PATCH /users/me', async () => {
  const me = await call('GET', '/users/me', { token: tokenA });
  assert.equal(me.body.email, A.email);
  const up = await call('PATCH', '/users/me', { token: tokenA, body: { currency: 'cop', baseBudget: '2500000.50' } });
  assert.equal(up.status, 200);
  assert.equal(up.body.currency, 'COP');
  assert.equal(up.body.baseBudget, '2500000.5');
});

await check('categories: CRUD + duplicado 409', async () => {
  const c = await call('POST', '/categories', { token: tokenA, body: { name: 'Comida' } });
  assert.equal(c.status, 201);
  catA = c.body.id;
  assert.equal((await call('POST', '/categories', { token: tokenA, body: { name: 'Comida' } })).status, 409);
  assert.equal((await call('PATCH', `/categories/${catA}`, { token: tokenA, body: { name: 'Mercado' } })).body.name, 'Mercado');
  assert.equal((await call('GET', '/categories', { token: tokenA })).body.data.length, 1);
});

await check('transactions: crear con decimales exactos', async () => {
  const a = await call('POST', '/transactions', {
    token: tokenA, body: { type: 'EXPENSE', amount: '0.10', description: 'Pan', date: '2026-12-03', categoryId: catA },
  });
  const b = await call('POST', '/transactions', {
    token: tokenA, body: { type: 'INCOME', amount: 0.2, description: 'Venta usada', date: '2026-11-30', categoryId: catA },
  });
  assert.equal(a.status, 201);
  assert.equal(b.status, 201);
  assert.equal(a.body.amount, '0.1');
  assert.equal(b.body.amount, '0.2');
  tx1 = a.body.id;
  tx2 = b.body.id;
});

await check('transactions: validación (monto negativo, 3 decimales, float sucio, fecha mala)', async () => {
  const base = { type: 'EXPENSE', description: 'x', date: '2026-12-03', categoryId: catA };
  for (const amount of ['-5', '1.234', 0.1 + 0.2, '0'])
    assert.equal((await call('POST', '/transactions', { token: tokenA, body: { ...base, amount } })).status, 400, `amount ${amount}`);
  assert.equal((await call('POST', '/transactions', { token: tokenA, body: { ...base, amount: '5', date: 'no-es-fecha' } })).status, 400);
});

await check('transactions: filtros combinables (tipo, texto, fechas, categoría)', async () => {
  const q = async (qs) => (await call('GET', `/transactions?${qs}`, { token: tokenA })).body;
  assert.equal((await q('')).total, 2);
  assert.equal((await q('type=INCOME')).total, 1);
  assert.equal((await q('q=pan')).total, 1);
  assert.equal((await q('from=2026-12-01&to=2026-12-03')).total, 1); // "to" inclusivo
  assert.equal((await q('from=2026-11-01&to=2026-11-30')).total, 1); // cierre de mes
  assert.equal((await q(`categoryId=${catA}&type=EXPENSE&q=pan&from=2026-12-01`)).total, 1);
  assert.equal((await q('type=INCOME&q=pan')).total, 0);
});

await check('aislamiento: B no ve ni toca datos de A', async () => {
  assert.equal((await call('GET', `/transactions/${tx1}`, { token: tokenB })).status, 404);
  assert.equal((await call('PATCH', `/transactions/${tx1}`, { token: tokenB, body: { description: 'hack' } })).status, 404);
  assert.equal((await call('DELETE', `/transactions/${tx1}`, { token: tokenB })).status, 404);
  assert.equal((await call('GET', `/categories/${catA}`, { token: tokenB })).status, 404);
  assert.equal((await call('DELETE', `/categories/${catA}`, { token: tokenB })).status, 404);
  assert.equal((await call('GET', '/transactions', { token: tokenB })).body.total, 0);
});

await check('integridad: B no puede usar la categoría de A', async () => {
  const r = await call('POST', '/transactions', {
    token: tokenB, body: { type: 'EXPENSE', amount: '1', description: 'x', date: '2026-12-03', categoryId: catA },
  });
  assert.equal(r.status, 404);
  const own = await call('POST', '/categories', { token: tokenB, body: { name: 'Propia' } });
  const mv = await call('PATCH', `/transactions/${tx1}`, { token: tokenA, body: { categoryId: own.body.id } });
  assert.equal(mv.status, 404); // A tampoco puede mover su tx a una categoría ajena
});

await check('transactions: PATCH y relación categoría', async () => {
  const r = await call('PATCH', `/transactions/${tx1}`, { token: tokenA, body: { amount: '19.99', description: 'Pan y leche' } });
  assert.equal(r.status, 200);
  assert.equal(r.body.amount, '19.99');
  assert.equal(r.body.category.name, 'Mercado');
});

await check('integridad: no se borra categoría con transacciones (409)', async () => {
  assert.equal((await call('DELETE', `/categories/${catA}`, { token: tokenA })).status, 409);
});

await check('delete: transacciones, luego categoría -> 204; ya no existen -> 404', async () => {
  assert.equal((await call('DELETE', `/transactions/${tx1}`, { token: tokenA })).status, 204);
  assert.equal((await call('DELETE', `/transactions/${tx2}`, { token: tokenA })).status, 204);
  assert.equal((await call('DELETE', `/categories/${catA}`, { token: tokenA })).status, 204);
  assert.equal((await call('GET', `/transactions/${tx1}`, { token: tokenA })).status, 404);
});

await check('users: DELETE /users/me limpia y el token deja de servir', async () => {
  assert.equal((await call('DELETE', '/users/me', { token: tokenA })).status, 204);
  assert.equal((await call('DELETE', '/users/me', { token: tokenB })).status, 204);
  assert.equal((await call('GET', '/users/me', { token: tokenA })).status, 401);
});

console.log(process.exitCode ? `\nCon fallos (${passed} ok)` : `\nTodo OK (${passed} checks)`);
