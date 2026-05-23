'use strict';

module.exports = {
  routes: [
    {
      method: 'POST',
      path: '/career-applications',
      handler: 'career-application.create',
      config: { policies: [], auth: false },
    },
  ],
};
