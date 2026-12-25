const assert = require('assert');
const fs = require('fs');
const path = require('path');

const openapiFile = path.join(__dirname, '..', 'docs', 'openapi.json');
assert.ok(fs.existsSync(openapiFile), 'File docs/openapi.json harus tersedia');

const rawContent = fs.readFileSync(openapiFile, 'utf8');
let spec;
try {
  spec = JSON.parse(rawContent);
} catch (err) {
  assert.fail(`docs/openapi.json bukan JSON valid: ${err.message}`);
}

// 1. Validasi versi OpenAPI 3.0.x & metadata dasar
assert.ok(
  typeof spec.openapi === 'string' && spec.openapi.startsWith('3.0.'),
  `Versi OpenAPI harus 3.0.x, ditemukan: ${spec.openapi}`
);
assert.ok(spec.info && spec.info.title, 'info.title wajib terisi di openapi.json');
assert.ok(spec.info && spec.info.version, 'info.version wajib terisi di openapi.json');

// 2. Validasi skema keamanan JWT BearerAuth
const bearerScheme =
  spec.components &&
  spec.components.securitySchemes &&
  spec.components.securitySchemes.BearerAuth;

assert.ok(bearerScheme, 'Skema keamanan BearerAuth wajib ada pada components.securitySchemes');
assert.strictEqual(bearerScheme.type, 'http', 'BearerAuth.type harus bernilai "http"');
assert.strictEqual(bearerScheme.scheme, 'bearer', 'BearerAuth.scheme harus bernilai "bearer"');

// 3. Validasi seluruh path inti SRS + Bonus Chatbot terdokumentasi beserta metodenya
const expectedEndpoints = {
  '/health': ['get'],
  '/auth/register': ['post'],
  '/auth/login': ['post'],
  '/auth/refresh': ['post'],
  '/auth/me': ['get'],
  '/petani': ['get', 'post'],
  '/petani/{id}': ['get', 'put', 'delete'],
  '/pelanggan': ['get', 'post'],
  '/pelanggan/{id}': ['get', 'put', 'delete'],
  '/produk': ['get', 'post'],
  '/produk/{id}': ['get', 'put', 'delete'],
  '/pembelian': ['get', 'post'],
  '/pembelian/{id}': ['get', 'put', 'delete'],
  '/penjualan': ['get', 'post'],
  '/penjualan/{id}': ['get', 'put', 'delete'],
  '/stok': ['get'],
  '/pengeluaran': ['get', 'post'],
  '/pengeluaran/{id}': ['get', 'put', 'delete'],
  '/laporan': ['get'],
  '/laporan/transaksi': ['get'],
  '/chat': ['post'],
  '/chat/history': ['get', 'delete'],
};

assert.ok(spec.paths && typeof spec.paths === 'object', 'Objek paths wajib ada di openapi.json');

for (const [routePath, methods] of Object.entries(expectedEndpoints)) {
  const pathItem = spec.paths[routePath];
  assert.ok(pathItem, `Path "${routePath}" belum terdokumentasi di docs/openapi.json`);
  for (const method of methods) {
    assert.ok(
      pathItem[method],
      `Metode ${method.toUpperCase()} pada "${routePath}" belum terdokumentasi di docs/openapi.json`
    );
  }
}

// 4. Sinkronisasi dengan rute Express di routes/api.js
const apiRouter = require('../routes/api');
const expressRoutes = new Map();
for (const layer of apiRouter.stack) {
  if (layer.route) {
    const openApiStylePath = layer.route.path.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
    const methods = Object.keys(layer.route.methods).filter((m) => layer.route.methods[m]);
    const existing = expressRoutes.get(openApiStylePath) || new Set();
    methods.forEach((m) => existing.add(m));
    expressRoutes.set(openApiStylePath, existing);
  }
}

for (const [routePath, methods] of Object.entries(expectedEndpoints)) {
  const mounted = expressRoutes.get(routePath);
  assert.ok(mounted, `Path "${routePath}" belum terdaftar di routes/api.js`);
  for (const method of methods) {
    assert.ok(
      mounted.has(method),
      `Metode ${method.toUpperCase()} "${routePath}" belum terdaftar di routes/api.js`
    );
  }
}

// 5. Pastikan aset UI Web Chatbot (/chatbot) lengkap
const chatbotFiles = ['index.html', 'style.css', 'app.js'];
for (const fileName of chatbotFiles) {
  const fullPath = path.join(__dirname, '..', 'public', 'chatbot', fileName);
  assert.ok(fs.existsSync(fullPath), `File UI chatbot public/chatbot/${fileName} wajib tersedia`);
}

// eslint-disable-next-line no-console
console.log(
  `PASS: docs/openapi.json valid (${spec.openapi}), BearerAuth lengkap, ${Object.keys(expectedEndpoints).length} path API (termasuk Chatbot) sinkron dengan routes/api.js, dan UI /chatbot tersedia.`
);
