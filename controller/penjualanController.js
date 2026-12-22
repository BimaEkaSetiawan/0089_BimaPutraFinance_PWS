const { Op } = require('sequelize');
const { sequelize, Penjualan, Pelanggan, Produk } = require('../models');
const {
  sendError,
  getTodayWIB,
  isValidDateString,
  parseIdParam,
} = require('../utils/response');
const { getStockByProdukId, normalizeStockNumber } = require('../utils/stockHelper');

const VALID_STATUS_BAYAR = ['LUNAS', 'BELUM_LUNAS'];

const PENJUALAN_INCLUDE = [
  { model: Pelanggan, as: 'pelanggan', attributes: ['id', 'nama'] },
  { model: Produk, as: 'produk', attributes: ['id', 'nama'] },
];

function mapPenjualan(row, fallbackNames = {}) {
  return {
    id: Number(row.id),
    tanggal: row.tanggal,
    pelangganId: Number(row.pelanggan_id),
    pelangganNama: (row.pelanggan && row.pelanggan.nama) || fallbackNames.pelangganNama || null,
    produkId: Number(row.produk_id),
    produkNama: (row.produk && row.produk.nama) || fallbackNames.produkNama || null,
    jumlah: normalizeStockNumber(row.jumlah),
    harga: Math.round(Number(row.harga || 0)),
    total: Math.round(Number(row.total || 0)),
    statusBayar: row.status_bayar,
    fotoNota: row.foto_nota ?? null,
  };
}

function validatePenjualanInput(body = {}, defaultDate = null) {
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

  const pelangganId = parseIdParam(body.pelangganId);
  if (!pelangganId) {
    errors.pelangganId = 'pelangganId wajib berupa ID bulat positif';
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
      pelanggan_id: pelangganId,
      produk_id: produkId,
      jumlah,
      harga,
      total,
      status_bayar: statusBayar,
      foto_nota: fotoNota,
    },
  };
}

async function listPenjualan(req, res, next) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const where = search
      ? {
          [Op.or]: [
            { '$pelanggan.nama$': { [Op.iLike]: `%${search}%` } },
            { '$produk.nama$': { [Op.iLike]: `%${search}%` } },
          ],
        }
      : {};

    const rows = await Penjualan.findAll({
      where,
      include: PENJUALAN_INCLUDE,
      subQuery: false,
      order: [
        ['tanggal', 'DESC'],
        ['id', 'DESC'],
      ],
    });

    return res.status(200).json(rows.map((r) => mapPenjualan(r)));
  } catch (err) {
    return next(err);
  }
}

async function getPenjualanById(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID penjualan tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Penjualan.findByPk(id, { include: PENJUALAN_INCLUDE });
    if (!row) {
      return sendError(res, 404, 'Data penjualan tidak ditemukan', 'NOT_FOUND');
    }

    return res.status(200).json(mapPenjualan(row));
  } catch (err) {
    return next(err);
  }
}

async function createPenjualan(req, res, next) {
  const { errors, data } = validatePenjualanInput(req.body);
  if (Object.keys(errors).length > 0) {
    return sendError(res, 400, 'Validasi transaksi penjualan gagal', 'VALIDATION_ERROR', errors);
  }

  const t = await sequelize.transaction();
  try {
    const [pelanggan, produk] = await Promise.all([
      Pelanggan.findByPk(data.pelanggan_id, { transaction: t }),
      Produk.findByPk(data.produk_id, {
        transaction: t,
        lock: t.LOCK && t.LOCK.UPDATE ? t.LOCK.UPDATE : undefined,
      }),
    ]);

    const refErrors = {};
    if (!pelanggan) refErrors.pelangganId = 'Data pelanggan tidak ditemukan';
    if (!produk) refErrors.produkId = 'Data produk tidak ditemukan';
    if (Object.keys(refErrors).length > 0) {
      await t.rollback();
      return sendError(
        res,
        400,
        'Referensi pelanggan atau produk tidak valid',
        'VALIDATION_ERROR',
        refErrors
      );
    }

    const tersedia = await getStockByProdukId(data.produk_id, { transaction: t });
    if (data.jumlah > tersedia) {
      await t.rollback();
      return res.status(422).json({
        code: 'STOK_KURANG',
        message: `Stok tidak cukup, tersedia ${tersedia} kg`,
        tersedia,
      });
    }

    const created = await Penjualan.create(data, { transaction: t });
    await t.commit();

    return res.status(201).json(
      mapPenjualan(created, {
        pelangganNama: pelanggan.nama,
        produkNama: produk.nama,
      })
    );
  } catch (err) {
    if (!t.finished) {
      await t.rollback();
    }
    return next(err);
  }
}

async function updatePenjualan(req, res, next) {
  const id = parseIdParam(req.params.id);
  if (!id) {
    return sendError(res, 400, 'Parameter ID penjualan tidak valid', 'VALIDATION_ERROR', {
      id: 'ID harus berupa bilangan bulat positif',
    });
  }

  const t = await sequelize.transaction();
  try {
    const row = await Penjualan.findByPk(id, { transaction: t });
    if (!row) {
      await t.rollback();
      return sendError(res, 404, 'Data penjualan tidak ditemukan', 'NOT_FOUND');
    }

    const { errors, data } = validatePenjualanInput(req.body, row.tanggal);
    if (Object.keys(errors).length > 0) {
      await t.rollback();
      return sendError(res, 400, 'Validasi transaksi penjualan gagal', 'VALIDATION_ERROR', errors);
    }

    const pelanggan = await Pelanggan.findByPk(data.pelanggan_id, { transaction: t });
    const lockIds = [...new Set([Number(row.produk_id), Number(data.produk_id)])].sort(
      (a, b) => a - b
    );
    const lockedProduks = new Map();
    for (const pid of lockIds) {
      const p = await Produk.findByPk(pid, {
        transaction: t,
        lock: t.LOCK && t.LOCK.UPDATE ? t.LOCK.UPDATE : undefined,
      });
      if (p) lockedProduks.set(pid, p);
    }

    const produkBaru = lockedProduks.get(Number(data.produk_id));
    const refErrors = {};
    if (!pelanggan) refErrors.pelangganId = 'Data pelanggan tidak ditemukan';
    if (!produkBaru) refErrors.produkId = 'Data produk tidak ditemukan';
    if (Object.keys(refErrors).length > 0) {
      await t.rollback();
      return sendError(
        res,
        400,
        'Referensi pelanggan atau produk tidak valid',
        'VALIDATION_ERROR',
        refErrors
      );
    }

    const oldProdukId = Number(row.produk_id);
    const newProdukId = Number(data.produk_id);
    const stokSaatIni = await getStockByProdukId(newProdukId, { transaction: t });

    // Jika produk sama, tambahkan kembali jumlah penjualan lama sebelum validasi jumlah baru
    const tersedia =
      oldProdukId === newProdukId
        ? normalizeStockNumber(stokSaatIni + Number(row.jumlah))
        : stokSaatIni;

    if (data.jumlah > tersedia) {
      await t.rollback();
      return res.status(422).json({
        code: 'STOK_KURANG',
        message: `Stok tidak cukup, tersedia ${tersedia} kg`,
        tersedia,
      });
    }

    await row.update(data, { transaction: t });
    await t.commit();

    return res.status(200).json(
      mapPenjualan(
        {
          ...(typeof row.get === 'function' ? row.get({ plain: true }) : row),
          ...data,
        },
        {
          pelangganNama: pelanggan.nama,
          produkNama: produkBaru.nama,
        }
      )
    );
  } catch (err) {
    if (!t.finished) {
      await t.rollback();
    }
    return next(err);
  }
}

async function deletePenjualan(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID penjualan tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Penjualan.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data penjualan tidak ditemukan', 'NOT_FOUND');
    }

    await row.destroy();
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPenjualan,
  getPenjualanById,
  createPenjualan,
  updatePenjualan,
  deletePenjualan,
};
