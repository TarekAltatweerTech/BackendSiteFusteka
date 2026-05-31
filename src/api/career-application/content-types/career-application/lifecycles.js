'use strict';

/**
 * Lifecycle hooks for career-application:
 *
 *  1. READ-ONLY ENFORCEMENT.
 *     Career applications are an immutable audit trail of what a candidate
 *     submitted. HR needs to view them and download attachments, but must
 *     NOT be able to edit fields or delete rows from the Strapi admin — even
 *     with super-admin rights. We block update/delete for any call that
 *     originates from an HTTP request (the admin Content Manager always
 *     does). Background scripts that run outside a request context can
 *     still mutate if ever needed — they intentionally bypass this guard.
 *
 *  2. PRIVATE-STORAGE CLEANUP.
 *     When a row IS legitimately deleted (e.g. by a retention script
 *     running without a request context), the resume / portfolio files in
 *     `storage/private/cvs/` must go with it. Otherwise files linger on
 *     disk: their storage keys are non-guessable, so nobody can find them
 *     again, but they still consume space AND represent a data-retention
 *     liability if disks are ever cloned/restored.
 *
 *     File-deletion failures are logged, not thrown — refusing to commit
 *     the DB delete because of an fs hiccup would leave the row AND the
 *     file in place, which is worse than the orphaned-file alternative.
 */

const { errors } = require('@strapi/utils');
const privateStorage = require('../../../../utils/private-storage');

const READ_ONLY_MESSAGE =
  'Career applications are read-only. Use the "Download CV" button on the entry view to retrieve the attached file.';

const FILE_FIELDS = ['resumeFile', 'portfolioFile'];

function isExternalEdit() {
  // `strapi.requestContext` exposes the current Koa context in Strapi v5.
  // No context → background script / bootstrap / cron → allow.
  let ctx;
  try {
    ctx = strapi.requestContext?.get?.();
  } catch {
    return false;
  }
  if (!ctx) return false;

  // The public `submit` endpoint creates the entry and then writes file
  // metadata back to it. That is the ONE legitimate write path; everything
  // else (admin Content Manager, direct API PUT/DELETE) is denied.
  const url = ctx.request?.url || '';
  if (url.startsWith('/api/career-applications/submit')) return false;

  return true;
}

function deny() {
  throw new errors.ApplicationError(READ_ONLY_MESSAGE);
}

async function gatherKeysToDelete(where) {
  const rows = await strapi.db
    .query('api::career-application.career-application')
    .findMany({ where, select: ['id', ...FILE_FIELDS] });

  const keys = [];
  for (const row of rows) {
    for (const field of FILE_FIELDS) {
      const meta = row[field];
      if (meta && typeof meta === 'object' && meta.storageKey) {
        keys.push({ rowId: row.id, field, storageKey: meta.storageKey });
      }
    }
  }
  return keys;
}

async function purgeKeys(keys) {
  for (const { rowId, field, storageKey } of keys) {
    try {
      const removed = await privateStorage.deleteCv(storageKey);
      if (!removed) {
        strapi.log.warn(
          `[career-application#${rowId}] ${field}: storage key ${storageKey} was already gone`
        );
      }
    } catch (err) {
      strapi.log.error(
        `[career-application#${rowId}] failed to delete ${field} (${storageKey}): ${err.message}`
      );
    }
  }
}

module.exports = {
  async beforeUpdate() {
    if (isExternalEdit()) deny();
  },
  async beforeUpdateMany() {
    if (isExternalEdit()) deny();
  },

  async beforeDelete(event) {
    if (isExternalEdit()) deny();
    event.state = event.state || {};
    event.state.privateFilesToDelete = await gatherKeysToDelete(event.params.where);
  },
  async afterDelete(event) {
    await purgeKeys(event.state?.privateFilesToDelete || []);
  },

  async beforeDeleteMany(event) {
    if (isExternalEdit()) deny();
    event.state = event.state || {};
    event.state.privateFilesToDelete = await gatherKeysToDelete(event.params.where);
  },
  async afterDeleteMany(event) {
    await purgeKeys(event.state?.privateFilesToDelete || []);
  },
};
