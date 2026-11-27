import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile, access } from 'node:fs/promises';
import { pt, en } from '../i18n.mjs';
import { STATUSES, TYPES, POWERTRAINS } from '../domain.mjs';

const root = new URL('../', import.meta.url);
const source = await readFile(new URL('sw.js', root), 'utf8');
const scope = 'https://4u.ia.br/app/motor/';
const liveResponse = (body, extra = {}) => {
  const response = new Response(body, extra);
  Object.defineProperty(response, 'type', { value: 'basic' });
  return response;
};
function worker({ offline = false, quota = false, response = () => liveResponse('online') } = {}) {
  const handlers = new Map(), stored = new Map(), removed = [], precached = [];
  const cache = {
    async addAll(paths) { precached.push(...paths); },
    async match(key) { return stored.get(typeof key === 'string' ? key : key.url)?.clone(); },
    async put(key, value) {
      if (quota) throw new Error('quota');
      stored.set(typeof key === 'string' ? key : key.url, value.clone());
    }
  };
  let networkCalls = 0;
  const context = {
    URL, Response,
    self: {
      registration: { scope }, location: { origin: new URL(scope).origin },
      addEventListener(type, handler) { handlers.set(type, handler); },
      clients: { async claim() {} }, skipWaiting() {}
    },
    caches: {
      async open() { return cache; },
      async keys() { return ['motorlink-shell-v0', 'motorlink-shell-v1', 'office-v7', 'cortefacil-v3']; },
      async delete(name) { removed.push(name); return true; }
    },
    async fetch(request) {
      networkCalls++;
      if (offline) throw new TypeError('offline');
      return response(request);
    }
  };
  vm.runInNewContext(source, context, { filename: 'sw.js' });
  return {
    handlers, stored, removed, precached,
    networkCalls: () => networkCalls,
    fetch(path, options) {
      const request = new Request(new URL(path, scope), options);
      let result;
      handlers.get('fetch')({ request, respondWith(promise) { result = promise; } });
      return result;
    },
    async lifecycle(name) {
      let pending;
      handlers.get(name)({ waitUntil(promise) { pending = promise; } });
      await pending;
    }
  };
}

test('PT/EN dictionaries cover the same keys and all domain labels', () => {
  assert.deepEqual(Object.keys(pt).sort(), Object.keys(en).sort());
  for (const key of [...STATUSES, ...TYPES, ...POWERTRAINS]) {
    assert.equal(typeof pt[key], 'string', `Missing PT label: ${key}`);
    assert.equal(typeof en[key], 'string', `Missing EN label: ${key}`);
  }
  for (const [lang, dictionary] of Object.entries({pt,en})) {
    for (const [key,value] of Object.entries(dictionary)) assert.ok(value.trim(), `${lang}:${key} is empty`);
  }
});

test('literal UI translations and shell labels exist in both languages', async () => {
  const app = await readFile(new URL('app.js', root), 'utf8');
  const shell = await readFile(new URL('index.html', root), 'utf8');
  const keys = new Set([
    ...[...app.matchAll(/\bt\('([^']+)'\)/g)].map(match => match[1]),
    ...[...shell.matchAll(/data-(?:t|placeholder)="([^"]+)"/g)].map(match => match[1])
  ]);
  for (const key of keys) {
    assert.ok(Object.hasOwn(pt, key), `Missing PT key ${key}`);
    assert.ok(Object.hasOwn(en, key), `Missing EN key ${key}`);
  }
});

test('every offline shell resource exists, including every imported app module', async () => {
  const sw = worker();
  await sw.lifecycle('install');
  for (const path of sw.precached) await access(new URL(path, root));
  const app = await readFile(new URL('app.js', root), 'utf8');
  for (const match of app.matchAll(/from\s+'(\.\/[^']+)'/g)) {
    assert.ok(sw.precached.includes(match[1]), `Missing offline module ${match[1]}`);
  }
});

test('service worker excludes private APIs, requests with query strings and other origins', () => {
  const sw = worker();
  for (const [path,options] of [
    ['api/session.php'], ['api/workspace.php'], ['api/workspace.php', {method:'PUT',body:'{}'}],
    ['index.html?token=private'], ['index.html?anything=1'],
    ['https://accounts.google.com/gsi/client'],
    ['index.html',{headers:{Authorization:'Bearer example'}}],
    ['index.html',{method:'POST',body:'private'}]
  ]) assert.equal(sw.fetch(path,options), undefined, `Must not intercept ${path}`);
  assert.equal(sw.networkCalls(),0);
});

test('network-first returns the current shell and updates only the public cache', async () => {
  const sw = worker();
  sw.stored.set(`${scope}index.html`,new Response('old'));
  assert.equal(await (await sw.fetch('index.html')).text(),'online');
  assert.equal(await sw.stored.get(`${scope}index.html`).text(),'online');
  assert.equal(sw.networkCalls(),1);
});

test('offline public shell loads from cache', async () => {
  const sw = worker({offline:true});
  sw.stored.set(`${scope}index.html`,new Response('offline-shell'));
  assert.equal(await (await sw.fetch('index.html')).text(),'offline-shell');
});

test('private or failed responses cannot enter public shell cache', async () => {
  for (const response of [
    () => liveResponse('private',{headers:{'Cache-Control':'no-store'}}),
    () => liveResponse('private',{headers:{'Cache-Control':'private, max-age=60'}}),
    () => liveResponse('unauthorized',{status:401})
  ]) {
    const sw = worker({response});
    await sw.fetch('index.html');
    assert.equal(sw.stored.size,0);
  }
});

test('a cache quota error never hides a successful live response', async () => {
  const sw = worker({quota:true});
  assert.equal(await (await sw.fetch('index.html')).text(),'online');
});

test('activation deletes only obsolete MotorLink caches', async () => {
  const sw = worker();
  await sw.lifecycle('activate');
  assert.deepEqual(sw.removed,['motorlink-shell-v0']);
});

test('manifest scope, launch URL and icon sizes are installable under the app folder', async () => {
  const manifest = JSON.parse(await readFile(new URL('manifest.webmanifest',root),'utf8'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  assert.equal(manifest.display,'standalone');
  for (const size of ['192x192','512x512']) {
    const icon = manifest.icons.find(icon => icon.sizes === size);
    assert.ok(icon, `Missing icon ${size}`);
    await access(new URL(icon.src,root));
  }
});
