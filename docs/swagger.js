const fs = require('fs');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const swaggerDistPkg = require('swagger-ui-dist/package.json');

const openapiPath = path.join(__dirname, 'openapi.json');
const openapiDocument = JSON.parse(fs.readFileSync(openapiPath, 'utf8'));

const SWAGGER_CDN_BASE = `https://unpkg.com/swagger-ui-dist@${swaggerDistPkg.version}`;

const swaggerUiOptions = {
  customSiteTitle: 'Swagger UI — UD. Bima Putra API (PWS 2026)',
  customCssUrl: `${SWAGGER_CDN_BASE}/swagger-ui.css`,
  customJs: [
    `${SWAGGER_CDN_BASE}/swagger-ui-bundle.js`,
    `${SWAGGER_CDN_BASE}/swagger-ui-standalone-preset.js`,
  ],
  swaggerOptions: {
    persistAuthorization: true,
    docExpansion: 'list',
  },
};

/**
 * Memasang rute spesifikasi /api-docs.json dan Swagger UI /api-docs yang ramah Vercel Serverless.
 */
function setupSwagger(app) {
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json(openapiDocument);
  });

  // Redirect /api-docs (tanpa slash akhir) ke /api-docs/ agar ./swagger-ui-init.js selalu valid di Vercel
  app.use('/api-docs', (req, res, next) => {
    const [pathname, query] = req.originalUrl.split('?');
    if (pathname === '/api-docs') {
      const suffix = query ? `?${query}` : '';
      return res.redirect(301, `/api-docs/${suffix}`);
    }
    return next();
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDocument, swaggerUiOptions));
}

module.exports = {
  setupSwagger,
  openapiDocument,
};
