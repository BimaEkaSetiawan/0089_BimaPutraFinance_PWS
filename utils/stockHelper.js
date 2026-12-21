const { Op, QueryTypes } = require('sequelize');
const { sequelize } = require('../models');

function normalizeStockNumber(val) {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return 0;
  return Number(parseFloat(num.toFixed(2)));
}

/**
 * Hitung stok dinamis untuk satu produk (grade):
 * SUM(pembelian.jumlah) - SUM(penjualan.jumlah)
 * Mendukung opsi { transaction, upToDate } untuk transaksi DB & laporan akhir periode.
 */
async function getStockByProdukId(produkId, options = {}) {
  const { transaction, upToDate } = options;
  const dateFilter = upToDate ? 'AND tanggal <= :upToDate' : '';

  const rows = await sequelize.query(
    `
    SELECT
      COALESCE((SELECT SUM(jumlah) FROM pembelian WHERE produk_id = :produkId ${dateFilter}), 0)
      - COALESCE((SELECT SUM(jumlah) FROM penjualan WHERE produk_id = :produkId ${dateFilter}), 0)
      AS stok
    `,
    {
      replacements: { produkId: Number(produkId), upToDate },
      type: QueryTypes.SELECT,
      transaction,
    }
  );

  return normalizeStockNumber(rows[0] ? rows[0].stok : 0);
}

/**
 * Hitung peta stok dinamis { [produkId]: stokNumber } untuk seluruh produk sekaligus (1 query).
 */
async function getAllStockMap(options = {}) {
  const { transaction, upToDate } = options;
  const dateWhere = upToDate ? 'WHERE tanggal <= :upToDate' : '';

  const rows = await sequelize.query(
    `
    SELECT
      p.id AS produk_id,
      COALESCE(b.total_beli, 0) - COALESCE(j.total_jual, 0) AS stok
    FROM produk p
    LEFT JOIN (
      SELECT produk_id, SUM(jumlah) AS total_beli
      FROM pembelian
      ${dateWhere}
      GROUP BY produk_id
    ) b ON b.produk_id = p.id
    LEFT JOIN (
      SELECT produk_id, SUM(jumlah) AS total_jual
      FROM penjualan
      ${dateWhere}
      GROUP BY produk_id
    ) j ON j.produk_id = p.id
    ORDER BY p.id ASC
    `,
    {
      replacements: { upToDate },
      type: QueryTypes.SELECT,
      transaction,
    }
  );

  const stockMap = new Map();
  rows.forEach((row) => {
    stockMap.set(Number(row.produk_id), normalizeStockNumber(row.stok));
  });
  return stockMap;
}

module.exports = {
  normalizeStockNumber,
  getStockByProdukId,
  getAllStockMap,
  Op,
};
