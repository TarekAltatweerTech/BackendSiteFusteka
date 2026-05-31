module.exports = ({ env }) => ({
  auth: {
    // No dev default — Strapi will refuse to start without ADMIN_JWT_SECRET set.
    // Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
    secret: env('ADMIN_JWT_SECRET'),
  },
  apiToken: {
    salt: env('API_TOKEN_SALT'),
  },
  transfer: {
    token: {
      salt: env('TRANSFER_TOKEN_SALT'),
    },
  },
  flags: {
    // Suppress Strapi marketing/EE prompts in the admin UI (also part of the Festeka rebrand).
    nps: false,
    promoteEE: false,
  },
});
