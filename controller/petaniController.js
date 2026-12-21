const { Op } = require('sequelize');
const { Petani, Pembelian } = require('../models');
const { sendError, isValidPhone, parseIdParam } = require('../utils/response');

function mapPetani(row) {
  return {
    id: Number(row.id),
    nama: row.nama,
    alamat: row.alamat ?? null,
    noHp: row.no_hp ?? null,
    catatan: row.catatan ?? null,
  };
}

function validatePetaniInput(body = {}) {
  const errors = {};
  const nama = typeof body.nama === 'string' ? body.nama.trim() : '';

  if (!nama) {
    errors.nama = 'Nama petani wajib diisi';
  } else if (nama.length > 150) {
    errors.nama = 'Nama petani maksimal 150 karakter';
  }

  let alamat = null;
  if (body.alamat !== undefined && body.alamat !== null && String(body.alamat).trim() !== '') {
    alamat = String(body.alamat).trim();
    if (alamat.length > 255) {
      errors.alamat = 'Alamat maksimal 255 karakter';
    }
  }

  let noHp = null;
  if (body.noHp !== undefined && body.noHp !== null && String(body.noHp).trim() !== '') {
    const rawHp = String(body.noHp).trim();
    if (!isValidPhone(rawHp)) {
      errors.noHp = 'Nomor HP harus berupa angka 10–15 digit';
    } else {
      noHp = rawHp;
    }
  }

  let catatan = null;
  if (body.catatan !== undefined && body.catatan !== null && String(body.catatan).trim() !== '') {
    catatan = String(body.catatan).trim();
  }

  return {
    errors,
    data: {
      nama,
      alamat,
      no_hp: noHp,
      catatan,
    },
  };
}

async function listPetani(req, res, next) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const where = search
      ? {
          nama: {
            [Op.iLike]: `%${search}%`,
          },
        }
      : {};

    const rows = await Petani.findAll({
      where,
      order: [['id', 'ASC']],
    });

    return res.status(200).json(rows.map(mapPetani));
  } catch (err) {
    return next(err);
  }
}

async function getPetaniById(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID petani tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Petani.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data petani tidak ditemukan', 'NOT_FOUND');
    }

    return res.status(200).json(mapPetani(row));
  } catch (err) {
    return next(err);
  }
}

async function createPetani(req, res, next) {
  try {
    const { errors, data } = validatePetaniInput(req.body);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Validasi data petani gagal', 'VALIDATION_ERROR', errors);
    }

    const created = await Petani.create(data);
    return res.status(201).json(mapPetani(created));
  } catch (err) {
    return next(err);
  }
}

async function updatePetani(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID petani tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const { errors, data } = validatePetaniInput(req.body);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Validasi data petani gagal', 'VALIDATION_ERROR', errors);
    }

    const row = await Petani.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data petani tidak ditemukan', 'NOT_FOUND');
    }

    await row.update(data);
    return res.status(200).json(mapPetani(row));
  } catch (err) {
    return next(err);
  }
}

async function deletePetani(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID petani tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Petani.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data petani tidak ditemukan', 'NOT_FOUND');
    }

    const usedCount = await Pembelian.count({ where: { petani_id: id } });
    if (usedCount > 0) {
      return sendError(
        res,
        409,
        'Petani tidak dapat dihapus karena masih dipakai pada transaksi pembelian',
        'DATA_IN_USE'
      );
    }

    await row.destroy();
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPetani,
  getPetaniById,
  createPetani,
  updatePetani,
  deletePetani,
};
