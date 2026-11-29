'use strict';

const assert = require('node:assert/strict');
const Module = require('node:module');
const load = Module._load;
Module._load = function (id, ...args) {
  if (id === 'firebase-admin') return { apps: [] };
  return load.call(this, id, ...args);
};
const products = require('../api/shop-products');
Module._load = load;

async function run() {
  const prevKey = process.env.LOCKET_API_KEY;
  const prevMarkup = process.env.LOCKET_MARKUP_VND;
  process.env.LOCKET_API_KEY = 'test-ctv-key';
  process.env.LOCKET_MARKUP_VND = '0';

  const calls = [];
  const req = {
    method: 'GET',
    query: { action: 'locket_catalog', service: 'other' },
    headers: { authorization: 'Bearer private-customer-value' },
  };
  const res = {
    headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(s) { this.statusCode = s; return this; },
    json(body) { this.body = body; },
  };
  const packages = [
    { packageId: 1, code: 'LKG1Y', name: 'Annual', ctvPrice: 70000, minRetailPrice: 89000, durationDays: 365, lifetime: false, videoMode: '4k', aiQuota: 100, isTrial: false },
    { packageId: 2, code: 'LKG6M', name: 'Half year', ctvPrice: 49000, minRetailPrice: 49000, durationDays: 180, lifetime: false, videoMode: 'hd', aiQuota: 50, isTrial: false },
    { packageId: 3, code: 'LKGVV', name: 'Lifetime', ctvPrice: 100000, minRetailPrice: 0, durationDays: null, lifetime: true, videoMode: '4k', aiQuota: 999, isTrial: false },
    { packageId: 4, code: 'LKG1M', name: '1 month', ctvPrice: 15000, minRetailPrice: 0, durationDays: 30, lifetime: false, videoMode: 'hd', aiQuota: 20, isTrial: false },
    { packageId: 5, code: 'LKG3M', name: '3 months', ctvPrice: 35000, minRetailPrice: 0, durationDays: 90, lifetime: false, videoMode: 'hd', aiQuota: 40, isTrial: false },
    { packageId: 6, code: 'NEW1', name: 'New', ctvPrice: 0, minRetailPrice: 0, durationDays: 3, lifetime: false, isTrial: true },
    { packageId: 1, code: 'LKG1Y', name: 'Duplicate', ctvPrice: 70000 },
    { packageId: 7, code: 'BAD', name: '<script>', ctvPrice: 10000 },
    null,
  ];
  let body = { ok: true, packages };
  let okStatus = true;

  try {
    global.fetch = async (url, opts) => {
      calls.push(url);
      assert.equal(url, 'https://uplocket.io.vn/api/v1/packages');
      assert.equal(opts.method, 'GET');
      assert.equal(opts.headers['X-API-KEY'], 'test-ctv-key');
      assert.equal(opts.redirect, 'error');
      assert.ok(opts.signal instanceof AbortSignal);
      return {
        ok: okStatus,
        status: okStatus ? 200 : 500,
        text: async () => JSON.stringify(body),
      };
    };

    await products(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, {
      ok: true,
      packages: [
        { packageId: 1, code: 'LKG1Y', name: 'Annual', priceVnd: 50000, durationDays: 365, lifetime: false, videoMode: '4k', aiQuota: 100, isTrial: false, available: true },
        { packageId: 2, code: 'LKG6M', name: 'Half year', priceVnd: 40000, durationDays: 180, lifetime: false, videoMode: 'hd', aiQuota: 50, isTrial: false, available: true },
        { packageId: 3, code: 'LKGVV', name: 'Lifetime', priceVnd: 60000, durationDays: null, lifetime: true, videoMode: '4k', aiQuota: 999, isTrial: false, available: true },
        { packageId: 4, code: 'LKG1M', name: '1 month', priceVnd: 20000, durationDays: 30, lifetime: false, videoMode: 'hd', aiQuota: 20, isTrial: false, available: true },
        { packageId: 5, code: 'LKG3M', name: '3 months', priceVnd: 30000, durationDays: 90, lifetime: false, videoMode: 'hd', aiQuota: 40, isTrial: false, available: true },
        { packageId: 6, code: 'NEW1', name: 'New', priceVnd: null, durationDays: 3, lifetime: false, videoMode: null, aiQuota: null, isTrial: true, available: false },
      ],
    });

    await products({ ...req, method: 'POST' }, res);
    assert.equal(res.statusCode, 405);
    assert.equal(calls.length, 1);

    body = { ok: true, packages: [] };
    await products(req, res);
    assert.deepEqual(res.body, { ok: true, packages: [] });

    for (const bad of [null, { ok: false, error: 'bad' }]) {
      body = bad;
      await products(req, res);
      assert.equal(res.statusCode, 502);
      assert.equal(res.headers['Cache-Control'], 'no-store');
    }

    for (const failure of [
      async () => ({ ok: false, status: 500, text: async () => JSON.stringify({ error: 'down' }) }),
      async () => { throw Error('timeout/private value'); },
      async () => ({ ok: true, status: 200, text: async () => 'invalid-json' }),
    ]) {
      global.fetch = failure;
      await products(req, res);
      assert.equal(res.statusCode, 502);
      assert.deepEqual(res.body, { ok: false, error: 'LOCKET_CATALOG_UNAVAILABLE' });
    }
    const { resolveLocketUsername } = require('../lib/locket-provider');

    // Test profile_picture_url + locket.cam URL parsing
    global.fetch = async (url, opts) => {
      assert.equal(url, 'https://uplocket.io.vn/api/v1/dns/lookup');
      assert.equal(JSON.parse(opts.body).username, 'kitphannn');
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          ok: true,
          data: {
            uid: null,
            username: 'kitphannn',
            profile_picture_url: 'https://cdn2.locketcamera.com/avatar1.webp',
            active: false,
          },
        }),
      };
    };
    const r1 = await resolveLocketUsername('https://locket.cam/kitphannn?ref=share');
    assert.equal(r1.username, 'kitphannn');
    assert.equal(r1.avatarUrl, 'https://cdn2.locketcamera.com/avatar1.webp');
    assert.equal(r1.active, false);

    // Test fallback to locket.cam real HTML: generic og:image banner must be ignored in favor of cdn2 profile_pic
    global.fetch = async (url) => {
      if (url === 'https://uplocket.io.vn/api/v1/dns/lookup') {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({
            ok: true,
            data: { uid: null, username: 'kitphannn', avatarUrl: '', active: false },
          }),
        };
      }
      if (url === 'https://locket.cam/kitphannn') {
        return {
          ok: true,
          status: 200,
          text: async () => '<html><head><meta property="og:image" content="https://firebasestorage.googleapis.com/v0/b/locket-public-assets/o/invites%2Fen.png?alt=media"></head><body><img src="https://cdn2.locketcamera.com/v0/b/locket-img/o/users%2Fabc%2Fpublic%2Fprofile_pic.webp?alt=media&amp;token=123"></body></html>',
        };
      }
      throw new Error('Unexpected URL: ' + url);
    };
    const r2 = await resolveLocketUsername('@kitphannn');
    assert.equal(r2.username, 'kitphannn');
    assert.equal(r2.avatarUrl, 'https://cdn2.locketcamera.com/v0/b/locket-img/o/users%2Fabc%2Fpublic%2Fprofile_pic.webp?alt=media&token=123');
    assert.equal(r2.active, false);

    // Test when only generic og:image banner is present (must return empty string, not banner)
    global.fetch = async (url) => {
      if (url === 'https://uplocket.io.vn/api/v1/dns/lookup') {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({ ok: true, data: { uid: null, username: 'noavatar', avatarUrl: '', active: false } }),
        };
      }
      if (url === 'https://locket.cam/noavatar') {
        return {
          ok: true,
          status: 200,
          text: async () => '<html><head><meta property="og:image" content="https://firebasestorage.googleapis.com/v0/b/locket-public-assets/o/invites%2Fen.png?alt=media"></head></html>',
        };
      }
      throw new Error('Unexpected URL: ' + url);
    };
    const r3 = await resolveLocketUsername('noavatar');
    assert.equal(r3.username, 'noavatar');
    assert.equal(r3.avatarUrl, '');
  } finally {
    if (prevKey === undefined) delete process.env.LOCKET_API_KEY;
    else process.env.LOCKET_API_KEY = prevKey;
    if (prevMarkup === undefined) delete process.env.LOCKET_MARKUP_VND;
    else process.env.LOCKET_MARKUP_VND = prevMarkup;
  }
}

const originalFetch = global.fetch;
run().finally(() => { global.fetch = originalFetch; })
  .then(() => console.log('PASS: public Locket catalog route (uplocket.io.vn mocked)'))
  .catch(error => { console.error(error); process.exitCode = 1; });
