'use strict';

module.exports = {
  routes: [
    {
      method: 'GET',
      path: '/capabilities',
      handler: 'capability.find',
      config: { policies: [], auth: false },
    },
    {
      method: 'GET',
      path: '/capabilities/:id',
      handler: 'capability.findOne',
      config: { policies: [], auth: false },
    },
    {
      method: 'POST',
      path: '/capabilities',
      handler: 'capability.create',
      config: { policies: [], auth: false },
    },
    {
      method: 'PUT',
      path: '/capabilities/:id',
      handler: 'capability.update',
      config: { policies: [], auth: false },
    },
    {
      method: 'DELETE',
      path: '/capabilities/:id',
      handler: 'capability.delete',
      config: { policies: [], auth: false },
    },
  ],
};
