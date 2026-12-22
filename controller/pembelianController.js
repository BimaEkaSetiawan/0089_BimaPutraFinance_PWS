const { Op } = require('sequelize');
const { Pembelian, Petani, Produk } = require('../models');
const {
  sendError,
  getTodayWIB,
  isValidDateString,
  parseIdParam,
} = require('../utils/response');
const { normalizeStockNumber } = require('../utils/stockHelper');

const VALID_STATUS_BAYAR = ['LUNAS', 'BELUM_LUNAS'];

const PEMBELIAN_INCLUDE = [
  { model: Petani, as: 'petani', attributes: ['id', 'nama'] },
  { model: Produk, as: 'produk', attributes: ['id', 'nama'] },
];

function mapPembelian(row, fallbackNames = {}) {
  return {
    id: Number(row.id),
    tanggal: row.tanggal,
    petaniId: Number(row.petani_id),
    petaniNama: (row.petani && row.petani.nama) || fallbackNames.petaniNama || null,
    produkId: Number(row.produk_id),
    produkNama: (row.produk && row.produk.nama) || fallbackNames.produkNama || null,
    jumlah: normalizeStockNumber(row.jumlah),
    harga: Math.round(Number(row.harga || 0)),
    total: Math.round(Number(row.total || 0)),
    statusBayar: row.status_bayar,
    fotoNota: row.foto_nota ?? null,
  };
}

function validatePembelianInput(body = {}, defaultDate = null) {
  const errors = {};

  let tanggal = defaultDate || getTodayWIB();
  if (body.tanggal !== undefined && body.tanggal !== null && String(body.tanggal).trim() !== '') {
    const rawDate = String(body.tanggal).trim();
    if (!isValidDateString(rawDate)) {
      errors.tanggal = 'Format tanggal harus yyyy-MM-dd yang valid';
    } else {
      tanggal = rawDate;
    }
  }

  const petaniId = parseIdParam(body.petaniId);
  if (!petaniId) {
    errors.petaniId = 'petaniId wajib berupa ID bulat positif';
  }

  const produkId = parseIdParam(body.produkId);
  if (!produkId) {
    errors.produkId = 'produkId wajib berupa ID bulat positif';
  }

  const parsedJumlah = Number(body.jumlah);
  let jumlah = 0;
  if (
    body.jumlah === undefined ||
    body.jumlah === null ||
    body.jumlah === '' ||
    !Number.isFinite(parsedJumlah) ||
    parsedJumlah <= 0
  ) {
    errors.jumlah = 'Jumlah (kg) wajib berupa angka lebih dari 0';
  } else {
    jumlah = normalizeStockNumber(parsedJumlah);
    if (jumlah <= 0) {
      errors.jumlah = 'Jumlah (kg) wajib berupa angka lebih dari 0';
    }
  }

  const parsedHarga = Number(body.harga);
  let harga = 0;
  if (
    body.harga === undefined ||
    body.harga === null ||
    body.harga === '' ||
    !Number.isFinite(parsedHarga) ||
    parsedHarga < 0
  ) {
    errors.harga = 'Harga wajib berupa angka >= 0';
  } else {
    harga = Math.round(parsedHarga);
  }

  const statusBayar = typeof body.statusBayar === 'string' ? body.statusBayar.trim() : '';
  if (!VALID_STATUS_BAYAR.includes(statusBayar)) {
    errors.statusBayar = 'statusBayar harus bernilai LUNAS atau BELUM_LUNAS';
  }

  let fotoNota = null;
  if (body.fotoNota !== undefined && body.fotoNota !== null && String(body.fotoNota).trim() !== '') {
    fotoNota = String(body.fotoNota).trim();
    if (fotoNota.length > 255) {
      errors.fotoNota = 'fotoNota maksimal 255 karakter';
    }
  }

  const total = Math.round(jumlah * harga);

  return {
    errors,
    data: {
      tanggal,
      petani_id: petaniId,
      produk_id: produkId,
      jumlah,
      harga,
      total,
      status_bayar: statusBayar,
      foto_nota: fotoNota,
    },
  };
}

async function listPembelian(req, res, next) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const where = search
      ? {
          [Op.or]: [
            { '$petani.nama$': { [Op.iLike]: `%${search}%` } },
            { '$produk.nama$': { [Op.iLike]: `%${search}%` } },
          ],
        }
      : {};

    const rows = await Pembelian.findAll({
      where,
      include: PEMBELIAN_INCLUDE,
      subQuery: false,
      order: [
        ['tanggal', 'DESC'],
        ['id', 'DESC'],
      ],
    });

    return res.status(200).json(rows.map((r) => mapPembelian(r)));
  } catch (err) {
    return next(err);
  }
}

async function getPembelianById(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID pembelian tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Pembelian.findByPk(id, { include: PEMBELIAN_INCLUDE });
    if (!row) {
      return sendError(res, 404, 'Data pembelian tidak ditemukan', 'NOT_FOUND');
    }

    return res.status(200).json(mapPembelian(row));
  } catch (err) {
    return next(err);
  }
}

async function createPembelian(req, res, next) {
  try {
    const { errors, data } = validatePembelianInput(req.body);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Validasi transaksi pembelian gagal', 'VALIDATION_ERROR', errors);
    }

    const [petani, produk] = await Promise.all([
      Petani.findByPk(data.petani_id),
      Produk.findByPk(data.produk_id),
    ]);

    const refErrors = {};
    if (!petani) refErrors.petaniId = 'Data petani tidak ditemukan';
    if (!produk) refErrors.produkId = 'Data produk tidak ditemukan';
    if (Object.keys(refErrors).length > 0) {
      return sendError(
        res,
        400,
        'Referensi petani atau produk tidak valid',
        'VALIDATION_ERROR',
        refErrors
      );
    }

    const created = await Pembelian.create(data);
    return res.status(201).json(
      mapPembelian(created, {
        petaniNama: petani.nama,
        produkNama: produk.nama,
      })
    );
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPembelian,
  getPembelianById,
  createPembelian,
};
