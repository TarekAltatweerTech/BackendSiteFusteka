'use strict';

module.exports = {
  routes: [
    {
      method: 'GET',
      path: '/brands',
      handler: 'brand.find',
      config: { policies: [], auth: false },
    },
    {
      method: 'GET',
      path: '/brands/:id',
      handler: 'brand.findOne',
      config: { policies: [], auth: false },
    },
    {
      method: 'POST',
      path: '/brands',
      handler: 'brand.create',
      config: { policies: [], auth: false },
    },
    {
      method: 'PUT',
      path: '/brands/:id',
      handler: 'brand.update',
      config: { policies: [], auth: false },
    },
    {
      method: 'DELETE',
      path: '/brands/:id',
      handler: 'brand.delete',
      config: { policies: [], auth: false },
    },
  ],
};
