const { Produk } = require('../models');
const { getAllStockMap, normalizeStockNumber } = require('../utils/stockHelper');

/**
 * GET /api/stok
 * Mengembalikan ringkasan stok dinamis per grade serta total stok gudang (kg).
 */
async function getStokSummary(req, res, next) {
  try {
    const [produkRows, stockMap] = await Promise.all([
      Produk.findAll({ order: [['id', 'ASC']] }),
      getAllStockMap(),
    ]);

    const items = produkRows.map((p) => ({
      produkId: Number(p.id),
      nama: p.nama,
      stok: stockMap.get(Number(p.id)) || 0,
    }));

    const total = normalizeStockNumber(
      items.reduce((acc, item) => acc + Number(item.stok || 0), 0)
    );

    return res.status(200).json({
      total,
      items,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getStokSummary,
};
