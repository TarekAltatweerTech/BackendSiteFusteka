'use strict';

module.exports = {
  routes: [
    {
      method: 'GET',
      path: '/careers',
      handler: 'career.find',
      config: { policies: [], auth: false },
    },
    {
      method: 'GET',
      path: '/careers/:id',
      handler: 'career.findOne',
      config: { policies: [], auth: false },
    },
    {
      method: 'POST',
      path: '/careers',
      handler: 'career.create',
      config: { policies: [], auth: false },
    },
    {
      method: 'PUT',
      path: '/careers/:id',
      handler: 'career.update',
      config: { policies: [], auth: false },
    },
    {
      method: 'DELETE',
      path: '/careers/:id',
      handler: 'career.delete',
      config: { policies: [], auth: false },
    },
  ],
};
