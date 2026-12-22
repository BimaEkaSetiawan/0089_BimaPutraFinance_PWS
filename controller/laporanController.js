const { Op } = require('sequelize');
const {
  Produk,
  Petani,
  Pelanggan,
  Pembelian,
  Penjualan,
  Pengeluaran,
} = require('../models');
const { sendError, getTodayWIB, isValidDateString } = require('../utils/response');
const { normalizeStockNumber } = require('../utils/stockHelper');

/**
 * Validasi dan tentukan rentang periode [mulai..akhir] (default bulan berjalan WIB).
 */
function resolvePeriodeRange(query = {}) {
  const todayWIB = getTodayWIB();
  const [year, month] = todayWIB.split('-').map(Number);
  const mm = String(month).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  let mulai = `${year}-${mm}-01`;
  let akhir = `${year}-${mm}-${String(lastDay).padStart(2, '0')}`;
  const errors = {};

  if (query.mulai !== undefined && query.mulai !== null && String(query.mulai).trim() !== '') {
    const rawMulai = String(query.mulai).trim();
    if (!isValidDateString(rawMulai)) {
      errors.mulai = 'Format tanggal mulai harus yyyy-MM-dd yang valid';
    } else {
      mulai = rawMulai;
    }
  }

  if (query.akhir !== undefined && query.akhir !== null && String(query.akhir).trim() !== '') {
    const rawAkhir = String(query.akhir).trim();
    if (!isValidDateString(rawAkhir)) {
      errors.akhir = 'Format tanggal akhir harus yyyy-MM-dd yang valid';
    } else {
      akhir = rawAkhir;
    }
  }

  if (Object.keys(errors).length === 0 && akhir < mulai) {
    errors.akhir = 'Tanggal akhir tidak boleh lebih kecil dari tanggal mulai';
  }

  return { errors, mulai, akhir };
}

/**
 * Hitung ringkasan Laporan Laba Rugi (HPP Rata-Rata), Stok Akhir, Piutang & Utang.
 * Dapat digunakan ulang oleh endpoint /api/laporan maupun konteks Chatbot Keuangan (Tahap 3).
 */
async function buildLaporanData(mulai, akhir) {
  const [produkRows, pembelianRows, penjualanRows, pengeluaranRows] = await Promise.all([
    Produk.findAll({
      attributes: ['id', 'nama'],
      order: [['id', 'ASC']],
      raw: true,
    }),
    Pembelian.findAll({
      where: { tanggal: { [Op.lte]: akhir } },
      attributes: ['produk_id', 'tanggal', 'jumlah', 'total', 'status_bayar'],
      raw: true,
    }),
    Penjualan.findAll({
      where: { tanggal: { [Op.lte]: akhir } },
      attributes: ['produk_id', 'tanggal', 'jumlah', 'total', 'status_bayar'],
      raw: true,
    }),
    Pengeluaran.findAll({
      where: { tanggal: { [Op.between]: [mulai, akhir] } },
      attributes: ['kategori', 'nominal'],
      raw: true,
    }),
  ]);

  // Akumulasi pembelian kumulatif s.d. akhir (untuk harga beli rata-rata, stok akhir, dan utang)
  const beliAgg = new Map();
  let utangFloat = 0;
  for (const row of pembelianRows) {
    const pid = Number(row.produk_id);
    const qty = Number(row.jumlah || 0);
    const tot = Number(row.total || 0);

    const prev = beliAgg.get(pid) || { qty: 0, total: 0 };
    prev.qty += qty;
    prev.total += tot;
    beliAgg.set(pid, prev);

    if (row.status_bayar === 'BELUM_LUNAS') {
      utangFloat += tot;
    }
  }

  // Akumulasi penjualan s.d. akhir & penjualan khusus dalam periode [mulai..akhir]
  const jualTotalUpToAkhir = new Map();
  const jualPeriodeQty = new Map();
  let penjualanPeriodeFloat = 0;
  let piutangFloat = 0;

  for (const row of penjualanRows) {
    const pid = Number(row.produk_id);
    const qty = Number(row.jumlah || 0);
    const tot = Number(row.total || 0);

    jualTotalUpToAkhir.set(pid, (jualTotalUpToAkhir.get(pid) || 0) + qty);

    if (row.tanggal >= mulai && row.tanggal <= akhir) {
      penjualanPeriodeFloat += tot;
      jualPeriodeQty.set(pid, (jualPeriodeQty.get(pid) || 0) + qty);
    }

    if (row.status_bayar === 'BELUM_LUNAS') {
      piutangFloat += tot;
    }
  }

  // Hitung HPP rata-rata tertimbang per grade yang terjual pada periode [mulai..akhir]
  const produkNameMap = new Map(produkRows.map((p) => [Number(p.id), p.nama]));
  const unpurchasedSoldGrades = [];
  let hppFloat = 0;

  for (const [pid, kgTerjual] of jualPeriodeQty.entries()) {
    if (kgTerjual <= 0) continue;
    const beli = beliAgg.get(pid);
    if (!beli || beli.qty <= 0) {
      unpurchasedSoldGrades.push(produkNameMap.get(pid) || `ID ${pid}`);
    } else {
      const hargaBeliRata2 = beli.total / beli.qty;
      hppFloat += kgTerjual * hargaBeliRata2;
    }
  }

  const penjualan = Math.round(penjualanPeriodeFloat);
  const hpp = Math.round(hppFloat);
  const labaKotor = penjualan - hpp;

  // Akumulasi pengeluaran operasional dalam [mulai..akhir]
  const pengeluaranMap = new Map();
  for (const row of pengeluaranRows) {
    const kat = row.kategori;
    pengeluaranMap.set(kat, (pengeluaranMap.get(kat) || 0) + Number(row.nominal || 0));
  }

  const pengeluaranPerKategori = Array.from(pengeluaranMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([kategori, tot]) => ({
      kategori,
      total: Math.round(tot),
    }));

  const pengeluaranTotal = pengeluaranPerKategori.reduce((acc, item) => acc + item.total, 0);
  const labaBersih = labaKotor - pengeluaranTotal;

  // Stok akhir tiap produk s.d. tanggal <= akhir
  const stokAkhir = produkRows.map((p) => {
    const pid = Number(p.id);
    const totalBeliKg = (beliAgg.get(pid) && beliAgg.get(pid).qty) || 0;
    const totalJualKg = jualTotalUpToAkhir.get(pid) || 0;
    return {
      produkId: pid,
      nama: p.nama,
      stok: normalizeStockNumber(totalBeliKg - totalJualKg),
    };
  });

  const catatan =
    unpurchasedSoldGrades.length > 0
      ? `Grade (${unpurchasedSoldGrades.join(', ')}) terjual pada periode ini namun belum memiliki riwayat pembelian s.d. ${akhir}, sehingga HPP grade tersebut dihitung 0.`
      : null;

  return {
    periode: { mulai, akhir },
    penjualan,
    hpp,
    labaKotor,
    pengeluaranTotal,
    pengeluaranPerKategori,
    labaBersih,
    stokAkhir,
    piutang: Math.round(piutangFloat),
    utang: Math.round(utangFloat),
    catatan,
  };
}

async function getLaporan(req, res, next) {
  try {
    const { errors, mulai, akhir } = resolvePeriodeRange(req.query);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Parameter periode laporan tidak valid', 'VALIDATION_ERROR', errors);
    }

    const report = await buildLaporanData(mulai, akhir);
    return res.status(200).json(report);
  } catch (err) {
    return next(err);
  }
}

async function getLaporanTransaksi(req, res, next) {
  try {
    const { errors, mulai, akhir } = resolvePeriodeRange(req.query);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Parameter periode laporan tidak valid', 'VALIDATION_ERROR', errors);
    }

    const dateWhere = { tanggal: { [Op.between]: [mulai, akhir] } };

    const [pembelianList, penjualanList, pengeluaranList] = await Promise.all([
      Pembelian.findAll({
        where: dateWhere,
        include: [
          { model: Petani, as: 'petani', attributes: ['id', 'nama'] },
          { model: Produk, as: 'produk', attributes: ['id', 'nama'] },
        ],
        order: [
          ['tanggal', 'ASC'],
          ['id', 'ASC'],
        ],
      }),
      Penjualan.findAll({
        where: dateWhere,
        include: [
          { model: Pelanggan, as: 'pelanggan', attributes: ['id', 'nama'] },
          { model: Produk, as: 'produk', attributes: ['id', 'nama'] },
        ],
        order: [
          ['tanggal', 'ASC'],
          ['id', 'ASC'],
        ],
      }),
      Pengeluaran.findAll({
        where: dateWhere,
        order: [
          ['tanggal', 'ASC'],
          ['id', 'ASC'],
        ],
      }),
    ]);

    const merged = [];

    for (const row of pembelianList) {
      merged.push({
        _order: 1,
        _id: Number(row.id),
        tanggal: row.tanggal,
        jenis: 'PEMBELIAN',
        pihak: row.petani ? row.petani.nama : '',
        produk: row.produk ? row.produk.nama : '',
        jumlah: normalizeStockNumber(row.jumlah),
        harga: Math.round(Number(row.harga || 0)),
        total: Math.round(Number(row.total || 0)),
        statusBayar: row.status_bayar,
      });
    }

    for (const row of penjualanList) {
      merged.push({
        _order: 2,
        _id: Number(row.id),
        tanggal: row.tanggal,
        jenis: 'PENJUALAN',
        pihak: row.pelanggan ? row.pelanggan.nama : '',
        produk: row.produk ? row.produk.nama : '',
        jumlah: normalizeStockNumber(row.jumlah),
        harga: Math.round(Number(row.harga || 0)),
        total: Math.round(Number(row.total || 0)),
        statusBayar: row.status_bayar,
      });
    }

    for (const row of pengeluaranList) {
      merged.push({
        _order: 3,
        _id: Number(row.id),
        tanggal: row.tanggal,
        jenis: 'PENGELUARAN',
        pihak: row.kategori,
        produk: '',
        jumlah: 0,
        harga: 0,
        total: Math.round(Number(row.nominal || 0)),
        statusBayar: 'LUNAS',
      });
    }

    merged.sort((a, b) => {
      if (a.tanggal !== b.tanggal) return a.tanggal.localeCompare(b.tanggal);
      if (a._order !== b._order) return a._order - b._order;
      return a._id - b._id;
    });

    const formatted = merged.map(({ _order, _id, ...item }) => item);
    return res.status(200).json(formatted);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  resolvePeriodeRange,
  buildLaporanData,
  getLaporan,
  getLaporanTransaksi,
};
