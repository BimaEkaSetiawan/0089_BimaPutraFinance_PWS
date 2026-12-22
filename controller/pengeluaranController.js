const { Pengeluaran } = require('../models');
const {
  sendError,
  getTodayWIB,
  isValidDateString,
  parseIdParam,
} = require('../utils/response');

const VALID_KATEGORI = ['ANGKUT', 'KEMASAN', 'UPAH', 'LAINNYA'];

function mapPengeluaran(row) {
  return {
    id: Number(row.id),
    tanggal: row.tanggal,
    kategori: row.kategori,
    nominal: Math.round(Number(row.nominal || 0)),
    keterangan: row.keterangan ?? null,
  };
}

function validatePengeluaranInput(body = {}, defaultDate = null) {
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

  const kategori = typeof body.kategori === 'string' ? body.kategori.trim() : '';
  if (!VALID_KATEGORI.includes(kategori)) {
    errors.kategori = 'kategori harus salah satu dari ANGKUT, KEMASAN, UPAH, atau LAINNYA';
  }

  const parsedNominal = Number(body.nominal);
  let nominal = 0;
  if (
    body.nominal === undefined ||
    body.nominal === null ||
    body.nominal === '' ||
    !Number.isFinite(parsedNominal) ||
    Math.round(parsedNominal) <= 0
  ) {
    errors.nominal = 'Nominal pengeluaran wajib berupa angka lebih dari 0';
  } else {
    nominal = Math.round(parsedNominal);
  }

  let keterangan = null;
  if (
    body.keterangan !== undefined &&
    body.keterangan !== null &&
    String(body.keterangan).trim() !== ''
  ) {
    keterangan = String(body.keterangan).trim();
    if (keterangan.length > 255) {
      errors.keterangan = 'Keterangan maksimal 255 karakter';
    }
  }

  return {
    errors,
    data: {
      tanggal,
      kategori,
      nominal,
      keterangan,
    },
  };
}

async function listPengeluaran(req, res, next) {
  try {
    const rows = await Pengeluaran.findAll({
      order: [
        ['tanggal', 'DESC'],
        ['id', 'DESC'],
      ],
    });
    return res.status(200).json(rows.map(mapPengeluaran));
  } catch (err) {
    return next(err);
  }
}

async function getPengeluaranById(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID pengeluaran tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Pengeluaran.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data pengeluaran tidak ditemukan', 'NOT_FOUND');
    }

    return res.status(200).json(mapPengeluaran(row));
  } catch (err) {
    return next(err);
  }
}

async function createPengeluaran(req, res, next) {
  try {
    const { errors, data } = validatePengeluaranInput(req.body);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Validasi data pengeluaran gagal', 'VALIDATION_ERROR', errors);
    }

    const created = await Pengeluaran.create(data);
    return res.status(201).json(mapPengeluaran(created));
  } catch (err) {
    return next(err);
  }
}

async function updatePengeluaran(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID pengeluaran tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Pengeluaran.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data pengeluaran tidak ditemukan', 'NOT_FOUND');
    }

    const { errors, data } = validatePengeluaranInput(req.body, row.tanggal);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Validasi data pengeluaran gagal', 'VALIDATION_ERROR', errors);
    }

    await row.update(data);
    return res.status(200).json(mapPengeluaran(row));
  } catch (err) {
    return next(err);
  }
}

async function deletePengeluaran(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID pengeluaran tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Pengeluaran.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data pengeluaran tidak ditemukan', 'NOT_FOUND');
    }

    await row.destroy();
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPengeluaran,
  getPengeluaranById,
  createPengeluaran,
  updatePengeluaran,
  deletePengeluaran,
};
