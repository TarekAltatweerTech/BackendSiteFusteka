'use strict';

/**
 * Career-application controller.
 *
 * ARCHITECTURE
 * ============
 *  - Visitors POST to `/api/career-applications/submit` (multipart). The
 *    handler validates text fields, validates each uploaded file by both
 *    extension AND magic bytes, then hands the file to the private-storage
 *    utility which moves it OUTSIDE `public/` into `storage/private/cvs/`.
 *    Only the resulting storage key + metadata are persisted on the row.
 *
 *  - Admins GET `/api/career-applications/:id/cv` or `/portfolio`. The
 *    handler verifies admin credentials, looks up the row, resolves the
 *    storage key back to a disk path, and streams the file with
 *    Content-Disposition + nosniff. The filesystem path is NEVER exposed
 *    to the client (the URL is `:id/cv`, not `:storageKey`).
 *
 * HTTP STATUS CONTRACT
 * ====================
 *  - 400 Bad Request   : malformed input (bad id, missing file, bad type)
 *  - 401 Unauthorized  : no/invalid admin credentials supplied
 *  - 403 Forbidden     : valid credentials but caller lacks permission
 *                        (reserved for future per-role checks)
 *  - 404 Not Found     : application doesn't exist, OR the caller is
 *                        unauthenticated and we don't want to confirm
 *                        existence (the protect-from-enumeration case)
 */

const fs = require('fs');
const path = require('path');
const { createCoreController } = require('@strapi/strapi').factories;

const privateStorage = require('../../../utils/private-storage');
const { requireAdmin } = require('../../../utils/admin-auth');
const downloadToken = require('../../../utils/download-token');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s\-().]{7,20}$/;

const FILE_FIELDS = {
  resume:    { dbColumn: 'resumeFile',    required: true,  label: 'resume' },
  portfolio: { dbColumn: 'portfolioFile', required: false, label: 'portfolio' },
};

// Map a single multipart field (possibly an array because of how the body
// parser handles repeated names) to a single file or null.
function pickFile(files, fieldName) {
  const v = files?.[fieldName];
  if (!v) return null;
  return Array.isArray(v) ? v[0] : v;
}

// Parse a route `:id` param into a DB `where` clause.
//   - numeric string → look up by `id`
//   - 20–32 alphanumeric chars → Strapi v5 documentId
// Anything else → null, which the caller maps to 400 Bad Request.
function resolveLookup(idParam) {
  const s = String(idParam || '');
  if (/^\d+$/.test(s)) {
    const n = Number(s);
    if (n > 0) return { id: n };
  } else if (/^[a-z0-9]{20,32}$/i.test(s)) {
    return { documentId: s };
  }
  return null;
}

module.exports = createCoreController('api::career-application.career-application', ({ strapi }) => ({

  // The default `create` is disabled at the route level — visitors must use
  // `submit`. Admins keep full access via the Content Manager.

  /**
   * POST /api/career-applications/submit  (multipart/form-data)
   *
   * Required fields: firstName, lastName, email, phone, position, resume
   * Optional:        coverLetter, portfolio
   *
   * Files are validated BEFORE the DB row is created. The row is written
   * first, then files are committed to private storage, then the row is
   * patched with the storage metadata. If file commit fails, we roll back
   * the row to avoid orphan applications with no attachments.
   */
  async submit(ctx) {
    const body = ctx.request.body || {};
    const files = ctx.request.files || {};

    // ------- text-field validation -------------------------------------
    const firstName = String(body.firstName || '').trim();
    const lastName  = String(body.lastName  || '').trim();
    const email     = String(body.email     || '').trim().toLowerCase();
    const phone     = String(body.phone     || '').trim();
    const coverLetterRaw = String(body.coverLetter || '').trim();
    // coverLetter is a richtext field, but visitors submit plain text.
    // Strip HTML server-side to defang any stored-XSS attempt.
    const coverLetter = coverLetterRaw.replace(/<[^>]*>/g, '').slice(0, 5000);
    const positionRaw = body.position;

    if (!firstName || firstName.length > 80) return ctx.badRequest('Invalid firstName');
    if (!lastName  || lastName.length  > 80) return ctx.badRequest('Invalid lastName');
    if (!EMAIL_RE.test(email) || email.length > 160) return ctx.badRequest('Invalid email');
    if (!PHONE_RE.test(phone)) return ctx.badRequest('Invalid phone');
    if (!positionRaw) return ctx.badRequest('Missing position');

    // Position accepts numeric id, slug, or documentId.
    let positionId = null;
    if (/^\d+$/.test(String(positionRaw))) {
      positionId = Number(positionRaw);
    } else {
      const found = await strapi.db.query('api::career.career').findOne({
        where: { $or: [{ slug: String(positionRaw) }, { documentId: String(positionRaw) }] },
      });
      if (found) positionId = found.id;
    }
    if (!positionId) return ctx.badRequest('Unknown position');

    // ------- file validation (BEFORE creating the row) -----------------
    const resumeTmp    = pickFile(files, 'resume');
    const portfolioTmp = pickFile(files, 'portfolio');

    if (!resumeTmp) return ctx.badRequest('Resume file is required');

    try {
      privateStorage.validateOrThrow(resumeTmp, resumeTmp.originalFilename || resumeTmp.newFilename);
      if (portfolioTmp) {
        privateStorage.validateOrThrow(portfolioTmp, portfolioTmp.originalFilename || portfolioTmp.newFilename);
      }
    } catch (err) {
      strapi.log.warn(`[career-application/submit] validation: ${err.message}`);
      return ctx.badRequest(err.message);
    }

    // ------- create the row --------------------------------------------
    const entry = await strapi.db.query('api::career-application.career-application').create({
      data: { firstName, lastName, email, phone, coverLetter, position: positionId },
    });

    // ------- commit files to private storage ---------------------------
    let resumeMeta = null;
    let portfolioMeta = null;
    try {
      resumeMeta = await privateStorage.storeCv(
        resumeTmp,
        resumeTmp.originalFilename || resumeTmp.newFilename
      );
      if (portfolioTmp) {
        portfolioMeta = await privateStorage.storeCv(
          portfolioTmp,
          portfolioTmp.originalFilename || portfolioTmp.newFilename
        );
      }
    } catch (err) {
      strapi.log.error(
        `[career-application/submit] storage failed for entry ${entry.id}: ${err.message}`
      );
      // Roll back the half-created row. Also clean up any file that DID
      // get written (resume may have succeeded before portfolio failed).
      if (resumeMeta?.storageKey) {
        await privateStorage.deleteCv(resumeMeta.storageKey).catch(() => {});
      }
      try {
        await strapi.db
          .query('api::career-application.career-application')
          .delete({ where: { id: entry.id } });
      } catch (rbErr) {
        strapi.log.error(`[career-application/submit] rollback failed: ${rbErr.message}`);
      }
      return ctx.internalServerError('Failed to store uploaded files');
    }

    // ------- attach metadata to the row --------------------------------
    // We patch in a second step (rather than passing files into the
    // initial create) so the validation/store/rollback flow above stays
    // linear and readable.
    try {
      await strapi.db.query('api::career-application.career-application').update({
        where: { id: entry.id },
        data: {
          resumeFile: resumeMeta,
          portfolioFile: portfolioMeta || null,
        },
      });
    } catch (err) {
      strapi.log.error(
        `[career-application/submit] metadata patch failed for ${entry.id}: ${err.message}`
      );
      if (resumeMeta?.storageKey)    await privateStorage.deleteCv(resumeMeta.storageKey).catch(() => {});
      if (portfolioMeta?.storageKey) await privateStorage.deleteCv(portfolioMeta.storageKey).catch(() => {});
      try {
        await strapi.db
          .query('api::career-application.career-application')
          .delete({ where: { id: entry.id } });
      } catch { /* best-effort rollback */ }
      return ctx.internalServerError('Failed to persist file metadata');
    }

    // Deliberately do NOT leak the DB id back. Confirm receipt; nothing else.
    return ctx.send({ ok: true });
  },

  /**
   * POST /api/career-applications/:id/cv/sign
   * POST /api/career-applications/:id/portfolio/sign
   *
   * Mint a short-lived (5-minute) HMAC-signed download URL.
   * Requires a real admin JWT in `Authorization: Bearer` (or the admin
   * session cookie). The minted URL carries the HMAC; it does NOT carry
   * the admin JWT, so admin credentials never end up in URLs, browser
   * history, or access logs.
   */
  async signDownload(ctx) {
    const field = ctx.state.fileField;
    if (!field || !FILE_FIELDS[field]) {
      return ctx.internalServerError('Invalid file field');
    }
    const { dbColumn } = FILE_FIELDS[field];

    const auth = await requireAdmin(ctx, strapi);
    if (!auth.ok) {
      strapi.log.warn(`[career-application/sign] auth rejected (reason=${auth.reason})`);
      ctx.set('WWW-Authenticate', 'Bearer realm="strapi-admin"');
      return ctx.unauthorized('Admin authentication required');
    }

    const lookupWhere = resolveLookup(ctx.params.id);
    if (!lookupWhere) return ctx.badRequest('Invalid application id');

    // Confirm the row exists AND the requested file is attached BEFORE
    // minting a signature. Minting blind would let any admin probe for
    // arbitrary row ids by observing whether `/download` later 404s.
    const row = await strapi.db
      .query('api::career-application.career-application')
      .findOne({ where: lookupWhere, select: ['id', 'documentId', dbColumn] });
    if (!row) return ctx.notFound();
    const meta = row[dbColumn];
    if (!meta || typeof meta !== 'object' || !meta.storageKey) return ctx.notFound();

    // Bind the signature to the same id form that will appear in the URL.
    // We use documentId in URLs because that's what the admin SPA already
    // knows; signing over the same identifier means a numeric-id URL and a
    // documentId URL are not interchangeable, which is a feature not a bug
    // (the signer/verifier must agree).
    const urlId = row.documentId || String(row.id);

    const { exp, sig } = downloadToken.sign(strapi, { field, docId: urlId });

    const url = `/api/career-applications/${encodeURIComponent(urlId)}/${field === 'resume' ? 'cv' : 'portfolio'}` +
                `?exp=${exp}&sig=${sig}`;

    strapi.log.info(
      `[career-application/sign] admin ${auth.adminId} minted ${field} URL for row ${row.id} (exp=${exp})`
    );

    return ctx.send({ url, expiresAt: exp });
  },

  /**
   * GET /api/career-applications/:id/cv
   * GET /api/career-applications/:id/portfolio
   *
   * Admin-only. Two ways to authenticate:
   *   1. `?exp=&sig=` HMAC-signed URL (minted via the matching `/sign`
   *      endpoint). This is the only path that survives a plain browser
   *      navigation (no Authorization header attached).
   *   2. `Authorization: Bearer <admin JWT>` (programmatic / fetch).
   *
   * Streams the file from private storage with Content-Disposition:
   * attachment (override with `?inline=1`).
   */
  async downloadFile(ctx) {
    const field = ctx.state.fileField;
    if (!field || !FILE_FIELDS[field]) {
      return ctx.internalServerError('Invalid file field');
    }
    const { dbColumn } = FILE_FIELDS[field];

    // -------- authenticate (signed URL OR admin JWT) --------
    const idParam = String(ctx.params.id || '');

    const hasSig = !!(ctx.query && ctx.query.sig && ctx.query.exp);
    let authedBy = null;

    if (hasSig) {
      const ok = downloadToken.verify(strapi, {
        field,
        docId: idParam,
        exp: ctx.query.exp,
        sig: ctx.query.sig,
      });
      if (ok) authedBy = 'signed-url';
    }

    if (!authedBy) {
      const auth = await requireAdmin(ctx, strapi);
      if (auth.ok) authedBy = 'admin-jwt';
      else {
        strapi.log.warn(
          `[career-application/download] auth rejected (reason=${auth.reason}, ` +
          `hasSig=${hasSig}, hasAuthHeader=${!!ctx.request.header.authorization})`
        );
        ctx.set('WWW-Authenticate', 'Bearer realm="strapi-admin"');
        return ctx.unauthorized('Admin authentication required');
      }
    }

    // -------- validate id --------
    const lookupWhere = resolveLookup(idParam);
    if (!lookupWhere) return ctx.badRequest('Invalid application id');

    // -------- look up the row --------
    const row = await strapi.db
      .query('api::career-application.career-application')
      .findOne({ where: lookupWhere, select: ['id', dbColumn] });

    if (!row) return ctx.notFound();

    const meta = row[dbColumn];
    if (!meta || typeof meta !== 'object' || !meta.storageKey) {
      return ctx.notFound();
    }

    // -------- resolve disk path (NEVER trust meta.storageKey directly) --------
    const diskPath = privateStorage.resolvePath(meta.storageKey);
    if (!diskPath) {
      // Corrupt metadata — treat as not-found rather than 500 so we don't
      // hand the caller a useful signal about internal state.
      strapi.log.error(
        `[career-application/download] invalid storage key on row ${id}: ${meta.storageKey}`
      );
      return ctx.notFound();
    }

    let stat;
    try {
      stat = fs.statSync(diskPath);
    } catch {
      return ctx.notFound();
    }
    if (!stat.isFile()) return ctx.notFound();

    // -------- stream the file --------
    // `?inline=1` opens in the browser tab (preview); default forces a
    // download via Content-Disposition: attachment.
    const inline = ctx.query?.inline === '1' || ctx.query?.inline === 'true';
    const disposition = inline ? 'inline' : 'attachment';

    // Display name uses the sanitized original filename if available, but
    // FALLS BACK to a generic name based on the application id — never
    // reveals the storage key.
    const displayName =
      meta.originalName ||
      `application-${id}-${field}${path.extname(meta.storageKey)}`;
    const safeDisplayName = displayName.replace(/"/g, '');

    ctx.set('Content-Type', meta.mime || 'application/octet-stream');
    ctx.set('Content-Length', String(stat.size));
    ctx.set('Content-Disposition', `${disposition}; filename="${safeDisplayName}"`);
    // Defense-in-depth headers:
    //   - nosniff stops the browser from inferring an executable type from
    //     content sniffing.
    //   - no-store keeps sensitive documents out of intermediary caches.
    //   - frame-ancestors 'none' prevents the response from being embedded
    //     in an attacker-controlled iframe (clickjacking).
    ctx.set('X-Content-Type-Options', 'nosniff');
    ctx.set('Cache-Control', 'no-store');
    ctx.set('Content-Security-Policy', "frame-ancestors 'none'");

    ctx.status = 200;
    ctx.body = fs.createReadStream(diskPath);
  },
}));
