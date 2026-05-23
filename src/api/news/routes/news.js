'use strict';

module.exports = {
  routes: [
    {
      method: 'GET',
      path: '/news',
      handler: 'news.find',
      config: { policies: [], auth: false },
    },
    {
      method: 'GET',
      path: '/news/:id',
      handler: 'news.findOne',
      config: { policies: [], auth: false },
    },
    {
      method: 'POST',
      path: '/news',
      handler: 'news.create',
      config: { policies: [], auth: false },
    },
    {
      method: 'PUT',
      path: '/news/:id',
      handler: 'news.update',
      config: { policies: [], auth: false },
    },
    {
      method: 'DELETE',
      path: '/news/:id',
      handler: 'news.delete',
      config: { policies: [], auth: false },
    },
  ],
};
