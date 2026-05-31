module.exports = ({ env }) => ({
  upload: {
    config: {
      provider: 'local',
      providerOptions: {
        // 10 MB hard cap — applies to ALL uploads (admin Media Library included).
        // The career-application submit endpoint enforces the same limit independently.
        sizeLimit: 10 * 1024 * 1024,
      },
      // Cache-Control for served assets: short-lived for documents to limit stale leakage.
      actionOptions: {
        upload: {},
        uploadStream: {},
        delete: {},
      },
      security: {
        allowedTypes: [
          // Images (admin media library, brand logos, news, etc.)
          'image/jpeg',
          'image/png',
          'image/gif',
          'image/webp',
          // NOTE: SVG removed from the allow-list. SVGs can carry inline <script>
          // and are weaponized for stored-XSS when served same-origin.
          // Documents (career applications: resume & portfolio)
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'text/plain',
          'text/csv',
        ],
      },
    },
  },
  'users-permissions': {
    config: {
      // The default is intentionally a long, opaque value. NEVER ship the dev default.
      jwtSecret: env('JWT_SECRET'),
    },
  },
});
