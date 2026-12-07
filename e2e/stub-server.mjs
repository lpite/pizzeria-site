// Minimal stub backend for the Selenium E2E demo.
// Serves the production build from dist/ and stubs the /api/* endpoints
// so the full order-creation flow can be clicked through in a real browser
// without touching the real database.
//
// Run: node e2e/stub-server.mjs  (serves http://localhost:4200)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = 4200;
const DIST = new URL('../dist/lab-project/', import.meta.url);

const PIZZAS = [
  { id: 1, name: 'Маргарита', price: 250, imageUrl: 'margarita.jpg', categoryId: 1 },
  { id: 2, name: 'Пепероні', price: 300, imageUrl: 'peperoni.jpg', categoryId: 1 },
];

const CITIES = [
  { id: 1, name: 'Київ', pizzerias_quantity: '3' },
  { id: 2, name: 'Львів', pizzerias_quantity: '2' },
];

const PIZZERIAS = [{ id: 1, city_id: 1, address: 'вул. Хрещатик, 1' }];

const STUB_SESSION = {
  session: {
    id: 'stub-session',
    userId: 'stub-user',
    expiresAt: new Date(Date.now() + 3600_1000).toISOString(),
  },
  user: { id: 'stub-user', email: 'demo@test.com', name: 'Demo' },
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function serveStatic(req, res) {
  const urlPath = new URL(req.url, 'http://localhost').pathname;
  let filePath = path.join(DIST.pathname, decodeURIComponent(urlPath));
  // SPA fallback: extensionless routes serve index.html
  if (!path.extname(filePath)) {
    filePath = path.join(DIST.pathname, 'index.html');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
    });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/api/pizza/') return json(res, PIZZAS);
  if (url.pathname === '/api/city/')
    return json(res, { big_cities: CITIES, cities: CITIES });
  if (url.pathname === '/api/pizzerias-number/')
    return json(res, { pizzeriasNumber: 5 });
  if (url.pathname === '/api/pizzeria/') return json(res, PIZZERIAS);
  if (url.pathname === '/api/promocode/') {
    const code = url.searchParams.get('promocode');
    if (code === 'SALE10') return json(res, { valid: true, percentage: 10 });
    return json(res, { valid: false, percentage: 0 });
  }
  if (url.pathname === '/api/order/' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      console.log('[stub] POST /api/order/ payload:', body);
      json(res, { success: true });
    });
    return;
  }
  if (url.pathname === '/api/subscribe/') return json(res, { success: true });
  if (url.pathname === '/api/orders/') return json(res, []);
  if (url.pathname === '/api/auth/get-session') return json(res, STUB_SESSION);

  if (url.pathname.startsWith('/api/')) {
    return json(res, { error: 'stub: not implemented' }, 404);
  }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`[stub] demo server at http://localhost:${PORT}`);
});
