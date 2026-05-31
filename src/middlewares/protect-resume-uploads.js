'use strict';

const jwt = require('jsonwebtoken');

function normalizeJwt(raw) {
  if (!raw || typeof raw !== 'string') return null;
  let v = raw.trim();
  try {
    const parsed = JSON.parse(v);
    if (typeof parsed === 'string') v = parsed;
  } catch {
    /* not JSON */
  }
  v = v.replace(/^"|"$/g, '').trim();
  return v || null;
}

async function verifyAdminJwt(strapi, rawToken) {
  const token = normalizeJwt(rawToken);
  if (!token) return false;
  try {
    const tokenService =
      strapi.service && (strapi.service('admin::token') || strapi.service('admin::auth'));
    if (tokenService && typeof tokenService.decodeJwtToken === 'function') {
      const decoded = tokenService.decodeJwtToken(token);
      const payload = decoded?.payload ?? decoded;
      if (decoded?.isValid !== false && payload?.id) return true;
    }
  } catch {
    /* fall through */
  }
  try {
    const secret = strapi.config.get('admin.auth.secret');
    if (!secret) return false;
    const decoded = jwt.verify(token, secret);
    return !!(decoded?.payload?.id || decoded?.id);
  } catch {
    return false;
  }
}

/**
 * Defense-in-depth gate over /uploads/ for any legacy CV/portfolio file.
 *
 * In the current architecture, new CV/portfolio uploads land in
 * `storage/private/cvs/` — outside `public/` — so the Strapi static-serve
 * middleware can never reach them. This middleware exists for two reasons:
 *
 *   1. LEGACY DATA. Career applications submitted before the redesign may
 *      still have resume/portfolio files in /public/uploads/. If any
 *      `plugin::upload.file` row is still linked to a career-application,
 *      we keep gating it.
 *
 *   2. MISCONFIGURATION SAFETY. If a future change ever re-introduces a
 *      `media` attribute on career-application by mistake, this gate
 *      catches it before the file goes public.
 *
 * Admin-protected download lives at:
 *   GET /api/career-applications/:id/cv
 *   GET /api/career-applications/:id/portfolio
 *
 * Unauthorized callers get 404, not 403, to avoid confirming the file
 * exists.
 */
module.exports = (_config, { strapi }) => {
  const RESUME_FIELDS = new Set(['resume', 'portfolio']);

  // tiny in-memory negative cache so the DB isn't hit on every public asset request
  const cache = new Map();
  const CACHE_MS = 60_000;

  const isProtected = async (urlPath) => {
    const cached = cache.get(urlPath);
    const now = Date.now();
    if (cached && cached.expires > now) return cached.value;

    // Strapi stores file URLs with a leading slash, matching ctx.path for /uploads/<hash>.<ext>
    const file = await strapi.db.query('plugin::upload.file').findOne({
      where: { url: urlPath },
      populate: { related: true },
    });

    let value = false;
    if (file && Array.isArray(file.related)) {
      value = file.related.some(
        (r) =>
          r.__type === 'api::career-application.career-application' &&
          (!r.field || RESUME_FIELDS.has(r.field))
      );
    }
    cache.set(urlPath, { value, expires: now + CACHE_MS });
    return value;
  };

  // Auth here is intentionally strict: a verified admin JWT (Authorization
  // header or admin session cookie) is the ONLY accepted credential.
  //
  // We deliberately do NOT accept:
  //   - Same-origin /admin Referer — the login page itself carries that
  //     Referer for unauthenticated visitors. It does not prove auth.
  //   - `?token=<jwt>` query string — putting a bearer in a URL writes
  //     it to access logs, browser history, and Referer headers.
  //
  // New CV downloads go through the signed-URL flow at
  // /api/career-applications/:id/cv. This middleware is legacy
  // defense-in-depth for any pre-redesign file still on disk.
  const hasAdminAuth = async (ctx) => {
    let token = null;
    const authHeader = ctx.request.header.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7);
    } else {
      try {
        const cookieToken = ctx.cookies?.get?.('jwtToken');
        if (cookieToken) token = String(cookieToken);
      } catch {
        /* no cookie */
      }
    }
    if (!token) return false;
    return verifyAdminJwt(strapi, token);
  };

  return async (ctx, next) => {
    // Only inspect GETs to /uploads/<file>.<ext>
    if (ctx.method !== 'GET' && ctx.method !== 'HEAD') return next();
    if (!ctx.path.startsWith('/uploads/')) return next();
    // Ignore Strapi's resized image variants (small_, medium_, etc.) of resumes — they shouldn't exist,
    // but if they ever do we still want to gate them.
    const filePath = ctx.path;

    let protectedFile = false;
    try {
      protectedFile = await isProtected(filePath);
    } catch (err) {
      strapi.log.error(`[protect-resume-uploads] lookup failed: ${err.message}`);
      // Fail closed on the suspect path
      ctx.status = 503;
      ctx.body = '';
      return;
    }

    if (!protectedFile) return next();

    const authorized = await hasAdminAuth(ctx);
    if (!authorized) {
      // Pretend the file doesn't exist; do not leak metadata.
      ctx.status = 404;
      ctx.body = '';
      return;
    }

    return next();
  };
};
