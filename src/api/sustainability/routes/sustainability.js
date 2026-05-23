'use strict';

module.exports = {
  routes: [
    {
      method: 'GET',
      path: '/sustainabilities',
      handler: 'sustainability.find',
      config: { policies: [], auth: false },
    },
    {
      method: 'GET',
      path: '/sustainabilities/:id',
      handler: 'sustainability.findOne',
      config: { policies: [], auth: false },
    },
    {
      method: 'POST',
      path: '/sustainabilities',
      handler: 'sustainability.create',
      config: { policies: [], auth: false },
    },
    {
      method: 'PUT',
      path: '/sustainabilities/:id',
      handler: 'sustainability.update',
      config: { policies: [], auth: false },
    },
    {
      method: 'DELETE',
      path: '/sustainabilities/:id',
      handler: 'sustainability.delete',
      config: { policies: [], auth: false },
    },
  ],
};
