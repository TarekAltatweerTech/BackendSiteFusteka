'use strict';

/**
 * Public route surface for career applications.
 *
 *   POST /api/career-applications/submit
 *     Visitor-facing submission. Multipart/form-data. No default `create`
 *     is exposed — visitors can only call this hardened endpoint.
 *
 *   POST /api/career-applications/:id/cv/sign
 *   POST /api/career-applications/:id/portfolio/sign
 *     Admin-only. Verifies an admin JWT (Authorization: Bearer or admin
 *     cookie) and mints a 5-minute HMAC-signed download URL. The admin
 *     JWT is NEVER placed in the returned URL.
 *
 *   GET  /api/career-applications/:id/cv?exp=&sig=
 *   GET  /api/career-applications/:id/portfolio?exp=&sig=
 *     Authenticated by EITHER the HMAC signature on the URL or a real
 *     admin JWT in the Authorization header. The signed-URL path is the
 *     one used by plain browser navigations (window.open) which strip
 *     Authorization headers.
 *
 *   `auth: false` here only means the route layer's users-permissions
 *   guard does not apply — admin auth is enforced inside the controller.
 *   The endpoints are NOT public.
 *
 *   `state.fileField` is set per-route so a single controller method
 *   handles both resume and portfolio without parsing the URL again.
 */

const setField = (field) => (ctx, next) => {
  ctx.state.fileField = field;
  return next();
};

module.exports = {
  routes: [
    {
      method: 'POST',
      path: '/career-applications/submit',
      handler: 'career-application.submit',
      config: {
        auth: false,
        policies: [],
        middlewares: [],
      },
    },

    {
      method: 'POST',
      path: '/career-applications/:id/cv/sign',
      handler: 'career-application.signDownload',
      config: {
        auth: false,
        policies: [],
        middlewares: [setField('resume')],
      },
    },
    {
      method: 'POST',
      path: '/career-applications/:id/portfolio/sign',
      handler: 'career-application.signDownload',
      config: {
        auth: false,
        policies: [],
        middlewares: [setField('portfolio')],
      },
    },

    {
      method: 'GET',
      path: '/career-applications/:id/cv',
      handler: 'career-application.downloadFile',
      config: {
        auth: false,
        policies: [],
        middlewares: [setField('resume')],
      },
    },
    {
      method: 'GET',
      path: '/career-applications/:id/portfolio',
      handler: 'career-application.downloadFile',
      config: {
        auth: false,
        policies: [],
        middlewares: [setField('portfolio')],
      },
    },
  ],
};
