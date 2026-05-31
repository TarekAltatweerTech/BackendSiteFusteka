'use strict';

/**
 * Private storage for sensitive uploads (CVs, portfolios, user documents).
 *
 * Files live OUTSIDE `public/` so Strapi's static-serve middleware
 * (`strapi::public`) can never expose them, regardless of any future
 * misconfiguration. The on-disk layout is:
 *
 *   backend/
 *     public/             <-- served at /  (the default Strapi upload root)
 *     storage/
 *       private/
 *         cvs/            <-- this module's domain. NEVER served as static.
 *
 * Every public surface (controllers, etc.) speaks in *storage keys*, not
 * filesystem paths. A storage key is an opaque, cryptographically random
 * identifier — never derived from the original filename and never exposed
 * outside the admin panel.
 */

const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

// Resolve relative to this file's location, not process.cwd(). Strapi is
// sometimes started from a parent directory (CI, pm2, Docker entrypoints),
// and cwd-relative paths silently land in the wrong place.
const PRIVATE_ROOT = path.resolve(__dirname, '..', '..', 'storage', 'private');
const CV_DIR = path.join(PRIVATE_ROOT, 'cvs');

// 10 MB. Mirrors the plugin-level cap in config/plugins.js so a single
// constant change here is not enough to relax the limit by accident.
const MAX_BYTES = 10 * 1024 * 1024;

// Allow-list, keyed by lowercased extension.
//   - mime  : the Content-Type we'll serve back (NOT trusted from the upload).
//   - sniff : magic-byte check applied to the first bytes of the file.
//
// MIME headers and extensions are user-controlled and easy to lie about,
// so we additionally verify the file's actual content signature.
const ALLOWED = {
  '.pdf': {
    mime: 'application/pdf',
    sniff: (b) => b.length >= 5 && b.slice(0, 5).toString('ascii') === '%PDF-',
  },
  '.doc': {
    mime: 'application/msword',
    // OLE2 Compound Document — the legacy Word binary format.
    sniff: (b) => b.length >= 8 && b.slice(0, 8).toString('hex') === 'd0cf11e0a1b11ae1',
  },
  '.docx': {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    // ZIP container (PK\x03\x04) — the OOXML envelope.
    sniff: (b) => b.length >= 4 && b.slice(0, 4).toString('hex') === '504b0304',
  },
};

const ALLOWED_EXTENSIONS = Object.keys(ALLOWED);

// `^[a-f0-9]{64}\.(pdf|doc|docx)$` — the only shape a legitimate storage key
// can take. Used as a defense-in-depth check in resolvePath() so that even
// if a corrupt row sneaks in, we can't be tricked into reading an arbitrary
// path on disk.
const STORAGE_KEY_RE = /^[a-f0-9]{64}\.(pdf|doc|docx)$/i;

async function ensureDir() {
  await fsp.mkdir(CV_DIR, { recursive: true });
}

function readMagicBytes(filepath, n = 16) {
  const fd = fs.openSync(filepath, 'r');
  try {
    const buf = Buffer.alloc(n);
    fs.readSync(fd, buf, 0, n, 0);
    return buf;
  } finally {
    fs.closeSync(fd);
  }
}

class PrivateStorageError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'PrivateStorageError';
    this.code = code;
  }
}

/**
 * Validate a tmp upload (formidable-style: { filepath, size, ... }).
 * Throws PrivateStorageError on any rejection. Returns { ext, mime, size }.
 */
function validateOrThrow(tmpFile, originalName) {
  if (!tmpFile || !tmpFile.filepath || !fs.existsSync(tmpFile.filepath)) {
    throw new PrivateStorageError('NO_FILE', 'missing upload');
  }
  const stat = fs.statSync(tmpFile.filepath);
  if (stat.size === 0) {
    throw new PrivateStorageError('EMPTY', 'empty file');
  }
  if (stat.size > MAX_BYTES) {
    throw new PrivateStorageError('TOO_LARGE', 'file too large (max 10MB)');
  }

  const ext = path.extname(originalName || '').toLowerCase();
  const rule = ALLOWED[ext];
  if (!rule) {
    throw new PrivateStorageError(
      'BAD_EXT',
      `extension not allowed (got "${ext || 'unknown'}", expected one of ${ALLOWED_EXTENSIONS.join(', ')})`
    );
  }

  const head = readMagicBytes(tmpFile.filepath);
  if (!rule.sniff(head)) {
    throw new PrivateStorageError('MAGIC_MISMATCH', 'file content does not match its declared type');
  }

  return { ext, mime: rule.mime, size: stat.size };
}

/**
 * Move a validated tmp upload into private storage.
 *
 * Returns the metadata blob that should be persisted on the owning row.
 * The blob deliberately contains NO absolute paths — only an opaque
 * storage key. That way, dumping the DB never leaks the on-disk layout.
 */
async function storeCv(tmpFile, originalName) {
  const meta = validateOrThrow(tmpFile, originalName);
  await ensureDir();

  // 32 random bytes → 64 hex chars. ~256 bits of entropy: brute-forcing
  // by guessing the URL is computationally infeasible even if the directory
  // were somehow exposed.
  const storageKey = `${crypto.randomBytes(32).toString('hex')}${meta.ext}`;
  const destPath = path.join(CV_DIR, storageKey);

  // Belt-and-braces: refuse to write outside CV_DIR. Today storageKey is
  // generated by us, but if this helper ever gets called with a caller-
  // supplied key we still won't escape the sandbox.
  const normalized = path.resolve(destPath);
  const cvDirResolved = path.resolve(CV_DIR) + path.sep;
  if (!normalized.startsWith(cvDirResolved)) {
    throw new PrivateStorageError('TRAVERSAL', 'computed path escapes private storage');
  }

  // `rename` is atomic on the same volume. On Windows, formidable's tmp dir
  // is often on the system volume (C:), which may differ from the project
  // volume — that throws EXDEV, and we fall back to copy + unlink.
  try {
    await fsp.rename(tmpFile.filepath, normalized);
  } catch (err) {
    if (err.code === 'EXDEV') {
      await fsp.copyFile(tmpFile.filepath, normalized);
      await fsp.unlink(tmpFile.filepath).catch(() => {});
    } else {
      throw err;
    }
  }

  // Tight file mode: owner-read-write only. On Windows this is mostly
  // advisory (NTFS uses ACLs), but it's the right signal on Linux/macOS
  // in production.
  try { await fsp.chmod(normalized, 0o600); } catch { /* best-effort */ }

  return {
    storageKey,
    originalName: sanitizeOriginalName(originalName),
    mime: meta.mime,
    size: meta.size,
    uploadedAt: new Date().toISOString(),
  };
}

/**
 * Sanitize an original filename for storage in the DB and for use in
 * Content-Disposition. Strips path separators, NULs, and control chars,
 * then trims length. The result is *display-only*; it is never used to
 * compute filesystem paths.
 */
function sanitizeOriginalName(name) {
  return String(name || 'file')
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/\x00-\x1f\x7f]/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 200);
}

/**
 * Translate a storage key back to its on-disk path.
 * Returns null for any key that doesn't match our format. Callers MUST
 * treat null as "file does not exist" and respond 404 — never log a hint
 * about why the key was rejected.
 */
function resolvePath(storageKey) {
  if (typeof storageKey !== 'string' || !STORAGE_KEY_RE.test(storageKey)) {
    return null;
  }
  const full = path.resolve(CV_DIR, storageKey);
  const cvDirResolved = path.resolve(CV_DIR) + path.sep;
  if (!full.startsWith(cvDirResolved)) return null;
  return full;
}

async function deleteCv(storageKey) {
  const full = resolvePath(storageKey);
  if (!full) return false;
  try {
    await fsp.unlink(full);
    return true;
  } catch (err) {
    if (err.code === 'ENOENT') return false;
    throw err;
  }
}

function fileExists(storageKey) {
  const full = resolvePath(storageKey);
  if (!full) return false;
  try {
    return fs.statSync(full).isFile();
  } catch {
    return false;
  }
}

module.exports = {
  CV_DIR,
  MAX_BYTES,
  ALLOWED_EXTENSIONS,
  PrivateStorageError,
  storeCv,
  resolvePath,
  fileExists,
  deleteCv,
  validateOrThrow,
};
