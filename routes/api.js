const express = require('express');
const sequelize = require('../config/db');
const authController = require('../controller/authController');
const petaniController = require('../controller/petaniController');
const pelangganController = require('../controller/pelangganController');
const produkController = require('../controller/produkController');
const pembelianController = require('../controller/pembelianController');
const penjualanController = require('../controller/penjualanController');
const stokController = require('../controller/stokController');
const pengeluaranController = require('../controller/pengeluaranController');
const laporanController = require('../controller/laporanController');
const chatController = require('../controller/chatController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();
const ownerGuard = [authMiddleware, requireRole('Owner')];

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

// 2. Autentikasi JWT
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/refresh', authController.refresh);
router.get('/auth/me', ...ownerGuard, authController.me);

// 3. CRUDS Data Master: Petani
router.get('/petani', ...ownerGuard, petaniController.listPetani);
router.get('/petani/:id', ...ownerGuard, petaniController.getPetaniById);
router.post('/petani', ...ownerGuard, petaniController.createPetani);
router.put('/petani/:id', ...ownerGuard, petaniController.updatePetani);
router.delete('/petani/:id', ...ownerGuard, petaniController.deletePetani);

// 4. CRUDS Data Master: Pelanggan / Pasar
router.get('/pelanggan', ...ownerGuard, pelangganController.listPelanggan);
router.get('/pelanggan/:id', ...ownerGuard, pelangganController.getPelangganById);
router.post('/pelanggan', ...ownerGuard, pelangganController.createPelanggan);
router.put('/pelanggan/:id', ...ownerGuard, pelangganController.updatePelanggan);
router.delete('/pelanggan/:id', ...ownerGuard, pelangganController.deletePelanggan);

// 5. CRUDS Data Master: Produk / Grade (stok dihitung dinamis)
router.get('/produk', ...ownerGuard, produkController.listProduk);
router.get('/produk/:id', ...ownerGuard, produkController.getProdukById);
router.post('/produk', ...ownerGuard, produkController.createProduk);
router.put('/produk/:id', ...ownerGuard, produkController.updateProduk);
router.delete('/produk/:id', ...ownerGuard, produkController.deleteProduk);

// 6. CRUDS Transaksi Pembelian
router.get('/pembelian', ...ownerGuard, pembelianController.listPembelian);
router.get('/pembelian/:id', ...ownerGuard, pembelianController.getPembelianById);
router.post('/pembelian', ...ownerGuard, pembelianController.createPembelian);
router.put('/pembelian/:id', ...ownerGuard, pembelianController.updatePembelian);
router.delete('/pembelian/:id', ...ownerGuard, pembelianController.deletePembelian);

// 7. CRUDS Transaksi Penjualan
router.get('/penjualan', ...ownerGuard, penjualanController.listPenjualan);
router.get('/penjualan/:id', ...ownerGuard, penjualanController.getPenjualanById);
router.post('/penjualan', ...ownerGuard, penjualanController.createPenjualan);
router.put('/penjualan/:id', ...ownerGuard, penjualanController.updatePenjualan);
router.delete('/penjualan/:id', ...ownerGuard, penjualanController.deletePenjualan);

// 8. Ringkasan Stok Otomatis per Grade
router.get('/stok', ...ownerGuard, stokController.getStokSummary);

// 9. CRUD Pengeluaran Operasional
router.get('/pengeluaran', ...ownerGuard, pengeluaranController.listPengeluaran);
router.get('/pengeluaran/:id', ...ownerGuard, pengeluaranController.getPengeluaranById);
router.post('/pengeluaran', ...ownerGuard, pengeluaranController.createPengeluaran);
router.put('/pengeluaran/:id', ...ownerGuard, pengeluaranController.updatePengeluaran);
router.delete('/pengeluaran/:id', ...ownerGuard, pengeluaranController.deletePengeluaran);

// 10. Laporan Laba Rugi (HPP Rata-Rata) & Transaksi Gabungan CSV
router.get('/laporan', ...ownerGuard, laporanController.getLaporan);
router.get('/laporan/transaksi', ...ownerGuard, laporanController.getLaporanTransaksi);

// 11. Bonus PWS (5%-7%): Chatbot Keuangan Hybrid
router.post('/chat', ...ownerGuard, chatController.postChat);
router.get('/chat/history', ...ownerGuard, chatController.getChatHistory);
router.delete('/chat/history', ...ownerGuard, chatController.deleteChatHistory);

module.exports = router;
