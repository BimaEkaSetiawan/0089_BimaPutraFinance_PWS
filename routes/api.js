const express = require('express');
const sequelize = require('../config/db');
const authController = require('../controller/authController');

const router = express.Router();

// 1. Healthcheck API & Koneksi Supabase PostgreSQL (Publik)
router.get('/health', async (req, res) => {
  try {
    await sequelize.authenticate();
    return res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({
      status: 'error',
      database: 'disconnected',
      message: 'Koneksi database gagal',
      timestamp: new Date().toISOString(),
    });
  }
});

// 2. Autentikasi (Register & Login)
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);

module.exports = router;
