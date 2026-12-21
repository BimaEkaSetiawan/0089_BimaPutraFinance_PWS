require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const apiRoutes = require('./routes/api');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Sajian statis Web UI Chatbot (Bonus PWS 5%-7%, diselesaikan pada Tahap 3)
app.use('/chatbot', express.static(path.join(__dirname, 'public', 'chatbot')));

// Halaman info singkat API (Publik)
app.get('/', (req, res) => {
  return res.status(200).json({
    name: 'Backend REST API Sistem Pencatatan Keuangan pada UD. Bima Putra (PWS 2026)',
    version: '1.0.0',
    author: 'Bima Eka Setiawan (20240140089)',
    documentation: '/api-docs',
    chatbot: '/chatbot',
    health: '/api/health',
  });
});

// Rute REST API terpusat di prefix /api
app.use('/api', apiRoutes);

// Penanganan 404 & Error Global
app.use(notFoundHandler);
app.use(errorHandler);

// Hanya jalankan app.listen di lokal (Vercel Serverless memakai module.exports = app)
if (process.env.VERCEL !== '1' && require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Server UD. Bima Putra berjalan di http://localhost:${PORT}`);
  });
}

module.exports = app;
