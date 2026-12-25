const { Produk, Petani, Pelanggan, Pembelian, Penjualan } = require('../models');
const { getTodayWIB } = require('./response');
const { getAllStockMap, normalizeStockNumber } = require('./stockHelper');
const { resolvePeriodeRange, buildLaporanData } = require('../controller/laporanController');

/**
 * Format bilangan bulat menjadi Rupiah Indonesia (contoh: Rp 1.200.000).
 */
function formatRupiah(nominal) {
  const num = Math.round(Number(nominal || 0));
  const absFormatted = Math.abs(num).toLocaleString('id-ID');
  return num < 0 ? `-Rp ${absFormatted}` : `Rp ${absFormatted}`;
}

/**
 * Format angka berat kg (contoh: 1.200 kg atau 400,5 kg).
 */
function formatKg(val) {
  const num = normalizeStockNumber(val);
  return `${num.toLocaleString('id-ID')} kg`;
}

/**
 * Rakit konteks data keuangan & stok real-time dari database Supabase
 * untuk kebutuhan Chatbot Keuangan Hybrid (LLM Gemini maupun Fallback DB lokal).
 */
async function buildFinanceContext() {
  const todayWIB = getTodayWIB();
  const { mulai, akhir } = resolvePeriodeRange({});

  const [produkRows, stockMap, laporanBulanIni, jumlahPetani, jumlahPelanggan, jmlBeli, jmlJual] =
    await Promise.all([
      Produk.findAll({ order: [['id', 'ASC']], raw: true }),
      getAllStockMap(),
      buildLaporanData(mulai, akhir),
      Petani.count(),
      Pelanggan.count(),
      Pembelian.count(),
      Penjualan.count(),
    ]);

  const perGrade = produkRows.map((p) => {
    const pid = Number(p.id);
    return {
      produkId: pid,
      nama: p.nama,
      satuan: p.satuan || 'kg',
      hargaBeliAcuan: Math.round(Number(p.harga_beli || 0)),
      hargaJualAcuan: Math.round(Number(p.harga_jual || 0)),
      stok: stockMap.get(pid) || 0,
    };
  });

  const totalStokKg = normalizeStockNumber(
    perGrade.reduce((acc, item) => acc + Number(item.stok || 0), 0)
  );

  return {
    tanggalHariIni: todayWIB,
    periodeBulanIni: laporanBulanIni.periode,
    stok: {
      totalKg: totalStokKg,
      perGrade,
    },
    laporanBulanIni: {
      penjualan: laporanBulanIni.penjualan,
      hpp: laporanBulanIni.hpp,
      labaKotor: laporanBulanIni.labaKotor,
      pengeluaranTotal: laporanBulanIni.pengeluaranTotal,
      pengeluaranPerKategori: laporanBulanIni.pengeluaranPerKategori,
      labaBersih: laporanBulanIni.labaBersih,
      catatan: laporanBulanIni.catatan,
    },
    tagihan: {
      piutang: laporanBulanIni.piutang,
      utang: laporanBulanIni.utang,
    },
    mitra: {
      jumlahPetani: Number(jumlahPetani || 0),
      jumlahPelanggan: Number(jumlahPelanggan || 0),
      totalTransaksiPembelian: Number(jmlBeli || 0),
      totalTransaksiPenjualan: Number(jmlJual || 0),
    },
  };
}

module.exports = {
  formatRupiah,
  formatKg,
  buildFinanceContext,
};
