module.exports = ({ env }) => [
  'strapi::logger',
  'strapi::errors',
  {
    name: 'strapi::security',
    config: {
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'connect-src': ["'self'", 'https:'],
          'img-src': ["'self'", 'data:', 'blob:', 'market-assets.strapi.io'],
          'media-src': ["'self'", 'data:', 'blob:', 'market-assets.strapi.io'],
          // X-Frame-Options is set by helmet's default 'frame-ancestors'
        },
      },
      // CV downloads no longer rely on Referer for auth — they use a
      // short-lived HMAC-signed URL minted by an authenticated endpoint
      // (see src/utils/download-token.js). Keep `same-origin` anyway so
      // that admin-panel navigations don't leak full URLs (including the
      // exp/sig parameters) to third-party sites via cross-origin Referer.
      referrerPolicy: { policy: 'same-origin' },
    },
  },
  {
    name: 'strapi::cors',
    config: {
      // Lock to explicit, environment-driven origins. Avoid wildcards in production.
      // FRONTEND_ORIGINS in .env should be a comma-separated list of fully-qualified origins.
      origin: env.array('FRONTEND_ORIGINS', [
        'http://localhost:3000',
        'http://localhost:1337',
      ]),
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
      headers: ['Content-Type', 'Authorization', 'Origin', 'Accept'],
      credentials: false,
      keepHeaderOnError: true,
    },
  },
  'strapi::poweredBy',
  'strapi::query',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  // Gate /uploads/<hash> for CV/portfolio files BEFORE the static serve middleware.
  { name: 'global::protect-resume-uploads' },
  'strapi::public',
];
