module.exports = ({ env }) => ({
  auth: {
    secret: env('ADMIN_JWT_SECRET', 'fusteka-admin-secret-key-dev'),
  },
  apiToken: {
    salt: env('API_TOKEN_SALT', 'fusteka-token-salt-dev'),
  },
  transfer: {
    token: {
      salt: env('TRANSFER_TOKEN_SALT', 'fusteka-transfer-salt-dev'),
    },
  },
  flags: {
    nps: env.bool('FLAG_NPS', true),
    promoteEE: env.bool('FLAG_PROMOTE_EE', true),
  },
});
