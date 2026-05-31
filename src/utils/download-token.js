'use strict';

/**
 * Short-lived HMAC-signed download URLs for sensitive files.
 *
 * WHY THIS EXISTS
 * ===============
 * The /admin "Download CV" button opens the file in a new tab via
 * `window.open(url)`. Browser navigations strip Authorization headers, so
 * a plain link click cannot present an admin JWT. Earlier iterations of
 * this codebase used same-origin `Referer: /admin/*` as a fallback signal
 * of admin-ness, but that is unsafe: any unauthenticated visitor sitting
 * on `/admin/auth/login` carries that same Referer, and an attacker who
 * can get a victim to send a request from any /admin page would be
 * granted CV-download rights.
 *
 * The proper pattern is to mint a server-side signed URL on demand:
 *   1. /admin JS calls POST /api/career-applications/:id/cv/sign with the
 *      admin JWT in Authorization. The handler verifies the admin, then
 *      returns a single-use signed URL bound to that document and field
 *      with a 5-minute expiry.
 *   2. The browser navigates to that URL. The handler validates the
 *      HMAC, then streams the file.
 *
 * Properties of the signed URL:
 *   - HMAC-SHA256 over the admin secret. Forging a URL requires the
 *     secret; the secret never leaves the server.
 *   - Bound to (field, docId, exp). A URL minted for application A's CV
 *     cannot be replayed against application B's CV or portfolio.
 *   - Time-limited (5 min). Captures the window between minting and the
 *     click without leaving a long-lived bearer-equivalent in URL history.
 *   - Constant-time comparison on verify (`crypto.timingSafeEqual`).
 *
 * The admin JWT itself is NEVER placed in a URL — it stays in the
 * Authorization header on the /sign call, and the URL carries only an
 * opaque HMAC. That keeps the JWT out of access logs, browser history,
 * and HTTP Referer headers.
 */

const crypto = require('crypto');

const DEFAULT_TTL_SECONDS = 5 * 60;
const MAX_TTL_SECONDS = 15 * 60;

function getSecret(strapi) {
  const secret = strapi.config.get('admin.auth.secret');
  if (!secret) {
    throw new Error('admin.auth.secret is not configured; cannot sign download URLs');
  }
  return secret;
}

function buildPayload(field, docId, exp) {
  // Newline-delimited tuple. Newlines are illegal in any of the three
  // components (field is a fixed identifier; docId is alphanumeric;
  // exp is a number), so there's no risk of one tuple colliding with
  // another by varying the boundaries.
  return `${field}\n${String(docId)}\n${Number(exp)}`;
}

function computeHmac(secret, payload) {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

/**
 * Mint a signed-URL token for (field, docId).
 * Returns { exp, sig } — the caller appends both as query params.
 */
function sign(strapi, { field, docId, ttlSeconds = DEFAULT_TTL_SECONDS }) {
  if (!field || !docId) throw new Error('sign(): field and docId are required');
  const ttl = Math.min(Math.max(Number(ttlSeconds) || DEFAULT_TTL_SECONDS, 60), MAX_TTL_SECONDS);
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const sig = computeHmac(getSecret(strapi), buildPayload(field, docId, exp));
  return { exp, sig };
}

/**
 * Verify a signed-URL token for (field, docId).
 * Returns true if the signature is valid and the token hasn't expired.
 *
 * IMPORTANT: callers must treat any falsy return as "no auth" and fall
 * through to other auth methods or 401 — never log the reason for the
 * rejection back to the client.
 */
function verify(strapi, { field, docId, exp, sig }) {
  if (!field || !docId || !exp || !sig) return false;

  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || expNum <= 0) return false;
  if (expNum < Math.floor(Date.now() / 1000)) return false;

  let secret;
  try {
    secret = getSecret(strapi);
  } catch {
    return false;
  }

  const expected = computeHmac(secret, buildPayload(field, docId, expNum));

  // Constant-time compare. Buffers must be equal length OR timingSafeEqual
  // throws — wrap defensively.
  let givenBuf;
  let expectedBuf;
  try {
    givenBuf = Buffer.from(String(sig), 'hex');
    expectedBuf = Buffer.from(expected, 'hex');
  } catch {
    return false;
  }
  if (givenBuf.length === 0 || givenBuf.length !== expectedBuf.length) return false;

  try {
    return crypto.timingSafeEqual(givenBuf, expectedBuf);
  } catch {
    return false;
  }
}

module.exports = { sign, verify, DEFAULT_TTL_SECONDS, MAX_TTL_SECONDS };
