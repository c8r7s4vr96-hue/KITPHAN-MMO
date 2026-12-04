'use strict';

const DEFAULT_BASE_URL = 'http://163.61.182.18:8080';
<<<<<<< HEAD
const DEFAULT_ADMIN_PASSWORD = 'kitphan1011';

const getBaseUrl = () => (process.env.LOCKET_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
const getAdminPassword = () =>
  process.env.LOCKET_API_KEY ||
  process.env.LOCKET_SECRET_KEY ||
  process.env.LOCKET_ADMIN_PASSWORD ||
  DEFAULT_ADMIN_PASSWORD;

const DEFAULT_LOCKET_PACKAGES = [
  { packageId: 1, code: 'LKG1M', name: 'Locket Gold 1 Tháng', ctvPrice: 20000, durationDays: 30, lifetime: false, videoMode: 'hd', aiQuota: 20, isTrial: false, minRetailPrice: 20000 },
  { packageId: 2, code: 'LKG3M', name: 'Locket Gold 3 Tháng', ctvPrice: 30000, durationDays: 90, lifetime: false, videoMode: 'hd', aiQuota: 40, isTrial: false, minRetailPrice: 30000 },
  { packageId: 3, code: 'LKG6M', name: 'Locket Gold 6 Tháng', ctvPrice: 40000, durationDays: 180, lifetime: false, videoMode: 'hd', aiQuota: 60, isTrial: false, minRetailPrice: 40000 },
  { packageId: 4, code: 'LKG1Y', name: 'Locket Gold 1 Năm', ctvPrice: 50000, durationDays: 365, lifetime: false, videoMode: '4k', aiQuota: 120, isTrial: false, minRetailPrice: 50000 },
  { packageId: 5, code: 'LKGVV', name: 'Locket Gold Vĩnh Viễn', ctvPrice: 60000, durationDays: null, lifetime: true, videoMode: '4k', aiQuota: 999, isTrial: false, minRetailPrice: 60000 },
];
=======
const DEFAULT_API_KEY = 'kitphan-locket-2026';

const getBaseUrl = () => (process.env.LOCKET_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
const getApiKey = () => process.env.LOCKET_API_KEY || process.env.LOCKET_SECRET_KEY || DEFAULT_API_KEY;
>>>>>>> c3d2328a5e0bacd0383db76717643c400eb6f773

function authHeaders() {
  const password = getAdminPassword();
  return {
    'X-Admin-Password': password,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

async function callAdminApi(path, { method = 'POST', body = null, auth = true, timeoutMs = 15000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${getBaseUrl()}${path}`, {
      method,
      headers: auth ? authHeaders() : { Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: controller.signal,
    });
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      const err = new Error(`Invalid JSON (${res.status}): ${text.slice(0, 200)}`);
      err.status = res.status || 502;
      throw err;
    }
    if (!res.ok || json?.ok === false || json?.success === false) {
      const err = new Error(json?.detail || json?.error || json?.message || `HTTP ${res.status}`);
      err.status = res.status || 502;
      err.payload = json;
      throw err;
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLocketPackages() {
  return DEFAULT_LOCKET_PACKAGES.map((pkg) => ({ ...pkg }));
}

function cleanLocketIdentifier(identifier) {
  let raw = String(identifier || '').trim();
  if (!raw) return '';
  if (/^(?:https?:\/\/)?(?:www\.)?locket\.cam\//i.test(raw)) {
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const u = new URL(normalized);
      const seg = u.pathname.split('/').filter(Boolean)[0] || '';
      raw = seg;
    } catch {
      raw = raw.replace(/^(?:https?:\/\/)?(?:www\.)?locket\.cam\//i, '').split(/[/?#]/)[0];
    }
  }
  return raw.trim().replace(/^@/, '');
}

function pickAvatarUrl(d) {
  if (!d || typeof d !== 'object') return '';
  const candidates = [
    d.avatarUrl,
    d.avatar,
    d.profile_picture_url,
    d.profilePictureUrl,
    d.photoUrl,
    d.photo_url,
    d.profilePic,
    d.profile_pic,
    d.picture,
    d.image,
    d.user?.avatar,
    d.user?.avatarUrl,
    d.user?.profile_picture_url,
  ];
  for (const val of candidates) {
    if (typeof val === 'string' && /^https?:\/\/\S+$/i.test(val.trim())) {
      return val.trim();
    }
  }
  return '';
}

function normalizeAdminUserPayload(json, fallbackUsername) {
  const u = (json && typeof json.user === 'object' && json.user) ? json.user : (json || {});
  const isGold = Boolean(u.is_gold ?? u.active ?? u.isGold);
  const rawExpires = u.expires_date || u.expiresAt || u.expiredAt || null;
  const expiresAt = rawExpires && rawExpires !== 'Unknown' ? rawExpires : null;
  return {
    uid: u.uid ?? u.uidString ?? null,
    username: u.username || fallbackUsername,
    avatarUrl: pickAvatarUrl(u),
    active: isGold,
    expiresAt,
    packageName: isGold ? 'Locket Gold' : null,
    activationCode: null,
    installUrl: `${getBaseUrl()}/install`,
  };
}

async function fetchLocketCamAvatar(username, timeoutMs = 4000) {
  const clean = cleanLocketIdentifier(username);
  if (!clean) return '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`https://locket.cam/${encodeURIComponent(clean)}`, {
      method: 'GET',
      headers: {
        Accept: 'text/html,application/xhtml+xml',
        'User-Agent': 'Mozilla/5.0 (compatible; KitPhanMMO/1.0)',
      },
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!res || !res.ok) return '';
    const html = await res.text();
    if (typeof html !== 'string' || !html) return '';
    const cdnMatch =
      html.match(/https:\/\/(?:cdn\d*\.locketcamera\.com|firebasestorage\.googleapis\.com)\/v0\/b\/locket-img\/o\/users[^"'\s<>]+profile_pic[^"'\s<>]*/i) ||
      html.match(/https:\/\/cdn\d*\.locketcamera\.com\/[^"'\s<>]+profile_pic[^"'\s<>]*/i);
    if (cdnMatch && cdnMatch[0]) {
      return cdnMatch[0].replace(/&amp;/g, '&').trim();
    }
    const ogMatch =
      html.match(/<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["']/i);
    if (ogMatch && ogMatch[1]) {
      const candidate = ogMatch[1].replace(/&amp;/g, '&').trim();
      if (/^https?:\/\//i.test(candidate) && !/app_icon\.png|locket-public-assets|invites%2F|\/invites\//i.test(candidate)) {
        return candidate;
      }
    }
    return '';
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

async function lookupLocketDns(identifier) {
  const clean = cleanLocketIdentifier(identifier);
  if (!clean) {
    const err = new Error('Username Locket is required');
    err.status = 422;
    throw err;
  }
  const json = await callAdminApi('/api/admin/check-user', {
    method: 'POST',
    body: { target: clean },
  });
  const info = normalizeAdminUserPayload(json, clean);
  if (!info.avatarUrl) {
    info.avatarUrl = await fetchLocketCamAvatar(info.username || clean);
  }
  return info;
}

async function resolveLocketUsername(identifier) {
  return lookupLocketDns(identifier);
}

async function checkLocketUid(username) {
  const info = await lookupLocketDns(username);
  return {
    avatarUrl: info.avatarUrl || '',
    active: info.active,
    expiresAt: info.expiresAt,
    package: info.packageName,
    packageName: info.packageName,
    tier: info.packageName,
    activationCode: info.activationCode,
    installUrl: info.installUrl,
  };
}

function computeExpiresAtIso(durationDays, lifetime) {
  if (lifetime || !Number.isFinite(Number(durationDays)) || Number(durationDays) <= 0) {
    return '9999-09-09T09:09:09Z';
  }
  const dt = new Date(Date.now() + Number(durationDays) * 86400 * 1000);
  return dt.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

async function createLocketOrder({ username, packageId = null, packageCode = '' }) {
  const cleanUser = cleanLocketIdentifier(username);
  const cleanCode = String(packageCode || '').trim();
  if (!cleanUser) {
    const err = new Error('username is required');
    err.status = 422;
    throw err;
  }

  const packages = await fetchLocketPackages();
  const match = packages.find(
    (p) =>
      (cleanCode && p.code === cleanCode) ||
      (packageId != null && p.packageId != null && String(p.packageId) === String(packageId))
  );
  if (!match) {
    const err = new Error(`Package not found: ${cleanCode || packageId}`);
    err.status = 404;
    throw err;
  }

  const resolved = await lookupLocketDns(cleanUser);
  if (!resolved.uid) {
    const err = new Error(`Không tìm thấy UID Locket cho '${cleanUser}'`);
    err.status = 404;
    throw err;
  }

  const expiresAt = computeExpiresAtIso(match.durationDays, match.lifetime);
  const resolvedUsername = resolved.username || cleanUser;

  await callAdminApi('/api/admin/users/add', {
    method: 'POST',
    body: {
      uid: resolved.uid,
      name: `@${resolvedUsername}`,
      status: 'active',
      package_id: match.code,
      package_name: match.name,
      expires_at: expiresAt,
      created_by: 'kitphan_web',
      created_by_name: 'KitPhan Shop',
      note: `Mua gói ${match.name} (${match.code}) qua web`,
    },
  });

  // Best-effort RevenueCat alias upgrade if source exists on Admin server
  try {
    await callAdminApi('/api/admin/upgrade-gold', {
      method: 'POST',
      body: { target: cleanUser },
      timeoutMs: 10000,
    });
  } catch {}

  return {
    data: { uid: resolved.uid, username: resolvedUsername, expires_at: expiresAt },
    uid: resolved.uid,
    username: resolvedUsername,
    packageId: match.packageId,
    packageCode: match.code,
    packageName: match.name,
    activationCode: null,
    expiresAt,
    dnsUrl: `${getBaseUrl()}/install`,
    reused: false,
  };
}

module.exports = {
  fetchLocketPackages,
  resolveLocketUsername,
  checkLocketUid,
  createLocketOrder,
};
