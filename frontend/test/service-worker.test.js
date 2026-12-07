import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const origin = 'https://koin.example.test';
const script = await readFile(new URL('../public/service-worker.js', import.meta.url), 'utf8');

function fixture({ cached, network, cacheNames = [] } = {}) {
  const listeners = new Map();
  const written = [];
  const deleted = [];
  runInNewContext(script, {
    URL, fetch: network, caches: {
      keys: async () => cacheNames,
      delete: async (name) => deleted.push(name),
      open: async () => ({
        match: async () => cached,
        put: async (request, response) => written.push([request.url, response]),
      }),
    },
    self: {
      location: { origin },
      clients: { claim: async () => {} },
      addEventListener: (name, handler) => listeners.set(name, handler),
    },
  });
  return {
    written, deleted,
    request(path, options) {
      let response;
      listeners.get('fetch')({
        request: new Request(new URL(path, origin), options),
        respondWith: (result) => { response = result; },
      });
      return response;
    },
    activate() {
      let completed;
      listeners.get('activate')({ waitUntil: (operation) => { completed = operation; } });
      return completed;
    },
  };
}

test('mantiene fuera de la caché las peticiones de API, otros orígenes y las autenticadas', () => {
  const { request } = fixture();
  assert.equal(request('/api/v1/transactions'), undefined);
  assert.equal(request('https://api.example.test/assets/fichero.js'), undefined);
  assert.equal(request('/assets/fichero.js', { headers: { Authorization: 'Bearer ficticio' } }), undefined);
  assert.equal(request('/assets/fichero.js', { method: 'POST' }), undefined);
});

test('revalida el manifiesto y reutiliza los recursos compilados en caché', async () => {
  const cached = { label: 'anterior' };
  const fresh = { ok: true, type: 'basic', headers: new Headers(), clone: () => fresh };
  const { request, written } = fixture({ cached, network: async () => fresh });
  assert.equal(await request('/assets/index-abc123.js'), cached);
  assert.equal(await request('/manifest.webmanifest'), fresh);
  assert.deepEqual(written.map(([url]) => url), [origin + '/manifest.webmanifest']);
});

test('conserva el ícono disponible sin conexión y borra solo cachés antiguas de KOIN', async () => {
  const offline = new Error('Sin conexión');
  const cached = { label: 'ícono' };
  const { request, activate, deleted } = fixture({
    cached, network: async () => { throw offline; },
    cacheNames: ['koin-static-v1', 'koin-static-v2', 'otra-app'],
  });
  assert.equal(await request('/icons/koin-192.png'), cached);
  await activate();
  assert.deepEqual(deleted, ['koin-static-v1']);
});
