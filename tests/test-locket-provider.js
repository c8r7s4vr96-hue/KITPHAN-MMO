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
  const prevBase = process.env.LOCKET_API_BASE_URL;
  const prevMarkup = process.env.LOCKET_MARKUP_VND;
  process.env.LOCKET_API_KEY = 'kitphan1011';
  process.env.LOCKET_API_BASE_URL = 'http://163.61.182.18:8080';
  process.env.LOCKET_MARKUP_VND = '0';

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

  try {
    await products(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.packages.length, 5);
    assert.deepEqual(
      res.body.packages.map((p) => [p.code, p.priceVnd, p.available]),
      [
        ['LKG1M', 20000, true],
        ['LKG3M', 30000, true],
        ['LKG6M', 40000, true],
        ['LKG1Y', 50000, true],
        ['LKGVV', 60000, true],
      ]
    );

    await products({ ...req, method: 'POST' }, res);
    assert.equal(res.statusCode, 405);

    const { resolveLocketUsername } = require('../lib/locket-provider');

    // Test /api/admin/check-user + locket.cam URL parsing
    global.fetch = async (url, opts) => {
      assert.equal(url, 'http://163.61.182.18:8080/api/admin/check-user');
      assert.equal(opts.method, 'POST');
      assert.equal(opts.headers['X-Admin-Password'], 'kitphan1011');
      assert.equal(JSON.parse(opts.body).target, 'kitphannn');
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({
          success: true,
          user: {
            uid: 'uid_abc_1',
            username: 'kitphannn',
            avatar: 'https://cdn2.locketcamera.com/avatar1.webp',
            is_gold: false,
            expires_date: 'Unknown',
          },
        }),
      };
    };
    const r1 = await resolveLocketUsername('https://locket.cam/kitphannn?ref=share');
    assert.equal(r1.uid, 'uid_abc_1');
    assert.equal(r1.username, 'kitphannn');
    assert.equal(r1.avatarUrl, 'https://cdn2.locketcamera.com/avatar1.webp');
    assert.equal(r1.active, false);
    assert.equal(r1.installUrl, 'http://163.61.182.18:8080/install');

    // Test fallback to locket.cam real HTML
    global.fetch = async (url) => {
      if (url === 'http://163.61.182.18:8080/api/admin/check-user') {
        return {
          ok: true,
          status: 200,
          text: async () => JSON.stringify({
            success: true,
            user: { uid: 'uid_abc_2', username: 'kitphannn', avatar: '', is_gold: true, expires_date: '2027-01-01T00:00:00Z' },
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
    assert.equal(r2.active, true);
  } finally {
    if (prevKey === undefined) delete process.env.LOCKET_API_KEY;
    else process.env.LOCKET_API_KEY = prevKey;
    if (prevBase === undefined) delete process.env.LOCKET_API_BASE_URL;
    else process.env.LOCKET_API_BASE_URL = prevBase;
    if (prevMarkup === undefined) delete process.env.LOCKET_MARKUP_VND;
    else process.env.LOCKET_MARKUP_VND = prevMarkup;
  }
}

const originalFetch = global.fetch;
run().finally(() => { global.fetch = originalFetch; })
  .then(() => console.log('PASS: public Locket catalog & provider (Admin API mocked)'))
  .catch(error => { console.error(error); process.exitCode = 1; });
