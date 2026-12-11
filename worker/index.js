// The raina-learning Worker.
// Pages and files (index.html, Science/..., shared.js ...) are served straight from the repository as static assets.
// Only the two addresses below run code; they save answers to GitHub and read them back,
// so devices that cannot reach GitHub (school iPad filter) still work.
import * as save from './save.js';
import * as read from './read.js';

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/api/save') {
      if (request.method === 'POST') return save.onRequestPost({ request, env });
      if (request.method === 'GET') return save.onRequestGet({ request, env });
      return new Response('Method not allowed', { status: 405 });
    }
    if (path === '/api/read') {
      if (request.method === 'GET') return read.onRequestGet({ request, env });
      return new Response('Method not allowed', { status: 405 });
    }
    return env.ASSETS.fetch(request);
  }
};
