import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import { createApp } from '../src/app.js';

test('infraestructura HTTP de KOIN', async (t) => {
  const origin = 'http://localhost:5173';
  let databaseAvailable = true;
  const prisma = {
    $queryRaw: async () => {
      if (!databaseAvailable) throw new Error('Conexión interrumpida');
      return [{ '?column?': 1 }];
    },
  };
  const routes = express.Router();
  routes.post('/fixture', (request, response) => response.json(request.body));
  routes.get('/fixture/error', () => {
    throw Object.assign(new Error('Descripción ficticia y valor de prueba'), {
      meta: { amount: '125.75' },
    });
  });
  const app = createApp({ prisma, allowedOrigins: [origin], routes });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;

  await t.test('estado de PostgreSQL y versión de la API', async () => {
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok', database: 'connected' });

    databaseAvailable = false;
    const unavailable = await fetch(`${base}/health`);
    assert.equal(unavailable.status, 503);
    assert.deepEqual(await unavailable.json(), { status: 'unavailable', database: 'unreachable' });

    const version = await fetch(`${base}/api/v1`);
    assert.equal(version.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await version.json(), { name: 'KOIN API', version: 'v1' });
  });

  await t.test('CORS respeta los orígenes permitidos y la solicitud previa', async () => {
    const preflight = await fetch(`${base}/api/v1/fixture`, {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
    assert.match(preflight.headers.get('access-control-allow-headers'), /authorization/i);

    const denied = await fetch(`${base}/api/v1`, { headers: { Origin: 'https://example.test' } });
    assert.equal(denied.headers.get('access-control-allow-origin'), null);
    await denied.text();
  });

  await t.test('rutas, JSON inválido y límite de tamaño devuelven respuestas coherentes', async () => {
    const post = (body) => fetch(`${base}/api/v1/fixture`, {
      method: 'POST',
      body,
      headers: { 'Content-Type': 'application/json' },
    });

    const valid = await post('{"amount":"0.30"}');
    assert.deepEqual(await valid.json(), { amount: '0.30' });

    const broken = await post('{"amount":');
    assert.equal(broken.status, 400);
    assert.equal((await broken.json()).error.code, 'INVALID_JSON');

    const oversized = await post(JSON.stringify({ text: 'x'.repeat(70000) }));
    assert.equal(oversized.status, 413);
    assert.equal((await oversized.json()).error.code, 'PAYLOAD_TOO_LARGE');

    const missing = await fetch(`${base}/api/v1/unknown`);
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).error.code, 'NOT_FOUND');
  });

  await t.test('Swagger expone el documento OpenAPI y sus recursos locales', async () => {
    const docs = await fetch(`${base}/docs/`);
    assert.equal(docs.status, 200);
    assert.match(await docs.text(), /KOIN API/);
    const bundle = await fetch(`${base}/docs/swagger-ui-bundle.js`);
    assert.equal(bundle.status, 200);
    assert.match(bundle.headers.get('content-type'), /javascript/);
    await bundle.arrayBuffer();

    const specification = await fetch(`${base}/openapi.json`);
    assert.equal(specification.status, 200);
    const document = await specification.json();
    assert.deepEqual(Object.keys(document.paths).sort(), [
      '/api/v1',
      '/api/v1/admin/users',
      '/api/v1/admin/users/{id}/role',
      '/api/v1/auth/login',
      '/api/v1/auth/register',
      '/api/v1/budgets',
      '/api/v1/budgets/{id}',
      '/api/v1/categories',
      '/api/v1/categories/{id}',
      '/api/v1/dashboard',
      '/api/v1/transactions',
      '/api/v1/transactions/{id}',
      '/api/v1/users/me',
      '/health',
    ]);
    assert.equal(document.components.securitySchemes.bearerAuth.scheme, 'bearer');
  });

  await t.test('los fallos de base de datos mantienen diagnósticos privados', async (t) => {
    const logged = t.mock.method(console, 'error', () => {});
    const response = await fetch(`${base}/api/v1/fixture/error`);
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
      error: { code: 'INTERNAL_ERROR', message: 'Ocurrió un error interno.' },
    });
    assert.deepEqual(logged.mock.calls.map(({ arguments: args }) => args), [
      ['Error inesperado en la API de KOIN.'],
    ]);
  });
});
