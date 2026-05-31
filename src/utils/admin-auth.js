'use strict';

/**
 * Centralized admin authentication for protected API routes that live
 * outside the Strapi admin-router (e.g. our private file endpoints).
 * Keeping this in one module means there is exactly one place to audit
 * the rules that decide whether a request can read a CV.
 *
 * Accepted credentials:
 *   1. `Authorization: Bearer <admin JWT>`  -- programmatic / fetch-based
 *      callers, AND the admin SPA's fetch() calls (which read the JWT
 *      from cookie/localStorage and attach it).
 *   2. `jwtToken` cookie  -- Strapi admin session cookie when present.
 *      (Strapi sets it non-httpOnly, so it overlaps with #1 for the SPA,
 *      but server-side it's the same verification path.)
 *
 * Things we DELIBERATELY DO NOT ACCEPT and why:
 *
 *   - Same-origin `Referer: <host>/admin/*`. The header proves the
 *     navigation started on a same-origin /admin page, NOT that the user
 *     is authenticated. The /admin/auth/login page itself carries that
 *     Referer for any unauthenticated visitor. Treating it as auth would
 *     hand CV access to anyone who can lure a victim to follow a link.
 *
 *   - `?token=<jwt>` query parameter. Putting a long-lived bearer in a
 *     URL writes it into access logs, browser history, the HTTP Referer
 *     header, and any analytics that sample query strings. Use the
 *     short-lived HMAC signed-URL flow (`utils/download-token.js`)
 *     instead.
 */

const jwt = require('jsonwebtoken');

function normalizeJwt(raw) {
  if (!raw || typeof raw !== 'string') return null;
  let v = raw.trim();
  // Strapi's admin storage sometimes JSON-encodes the token (e.g. `"abc..."`).
  try {
    const parsed = JSON.parse(v);
    if (typeof parsed === 'string') v = parsed;
  } catch { /* not JSON */ }
  return v.replace(/^"|"$/g, '').trim() || null;
}

/**
 * Decode + verify a Strapi admin JWT. Returns the admin user id (number)
 * on success, null otherwise. Two verification paths because Strapi's
 * admin token service location has moved between v5 minors:
 *   1. The dedicated admin::token / admin::auth service (preferred).
 *   2. Direct jsonwebtoken.verify() against the configured admin secret.
 */
async function decodeAdminJwt(strapi, rawToken) {
  const token = normalizeJwt(rawToken);
  if (!token) return null;

  try {
    const tokenService =
      (strapi.service && (strapi.service('admin::token') || strapi.service('admin::auth')));
    if (tokenService && typeof tokenService.decodeJwtToken === 'function') {
      const decoded = tokenService.decodeJwtToken(token);
      const payload = decoded?.payload ?? decoded;
      if (decoded?.isValid !== false && payload?.id) return Number(payload.id);
    }
  } catch { /* fall through */ }

  try {
    const secret = strapi.config.get('admin.auth.secret');
    if (!secret) return null;
    const decoded = jwt.verify(token, secret);
    const id = decoded?.payload?.id ?? decoded?.id;
    if (id) return Number(id);
  } catch { /* invalid token */ }

  return null;
}

function extractToken(ctx) {
  const authHeader = ctx.request.header.authorization || '';
  if (authHeader.startsWith('Bearer ')) return authHeader.slice(7).trim();
  try {
    const cookieToken = ctx.cookies?.get?.('jwtToken');
    if (cookieToken) return String(cookieToken);
  } catch { /* no cookies */ }
  return null;
}

/**
 * Authenticate the request as a Strapi admin.
 *
 * Returns { ok: true, source, adminId, adminUser } on success or
 *         { ok: false, reason } on failure.
 *
 * The caller decides which HTTP status to return — for endpoints that
 * leak existence we prefer 404 over 401 to avoid confirming the
 * underlying resource exists to unauthenticated callers.
 */
async function requireAdmin(ctx, strapi) {
  const token = extractToken(ctx);
  if (!token) return { ok: false, reason: 'missing-token' };

  const adminId = await decodeAdminJwt(strapi, token);
  if (!adminId) return { ok: false, reason: 'invalid-token' };

  const adminUser = await strapi.db.query('admin::user').findOne({
    where: { id: adminId, isActive: true },
  });
  if (!adminUser) return { ok: false, reason: 'user-inactive' };

  return { ok: true, source: 'jwt', adminId, adminUser };
}

module.exports = { requireAdmin, decodeAdminJwt };
