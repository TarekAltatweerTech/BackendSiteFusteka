'use strict';

module.exports = {
  routes: [
    {
      method: 'GET',
      path: '/site-setting',
      handler: 'site-setting.find',
      config: { policies: [], auth: false },
    },
    {
      method: 'PUT',
      path: '/site-setting',
      handler: 'site-setting.update',
      config: { policies: [], auth: false },
    },
  ],
};
