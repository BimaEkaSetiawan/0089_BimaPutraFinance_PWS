const { Op } = require('sequelize');
const { Pelanggan, Penjualan } = require('../models');
const { sendError, isValidPhone, parseIdParam } = require('../utils/response');

function mapPelanggan(row) {
  return {
    id: Number(row.id),
    nama: row.nama,
    lokasi: row.lokasi ?? null,
    kontak: row.kontak ?? null,
    jenis: row.jenis ?? null,
  };
}

function validatePelangganInput(body = {}) {
  const errors = {};
  const nama = typeof body.nama === 'string' ? body.nama.trim() : '';

  if (!nama) {
    errors.nama = 'Nama pelanggan wajib diisi';
  } else if (nama.length > 150) {
    errors.nama = 'Nama pelanggan maksimal 150 karakter';
  }

  let lokasi = null;
  if (body.lokasi !== undefined && body.lokasi !== null && String(body.lokasi).trim() !== '') {
    lokasi = String(body.lokasi).trim();
    if (lokasi.length > 255) {
      errors.lokasi = 'Lokasi maksimal 255 karakter';
    }
  }

  let kontak = null;
  if (body.kontak !== undefined && body.kontak !== null && String(body.kontak).trim() !== '') {
    const rawKontak = String(body.kontak).trim();
    if (!isValidPhone(rawKontak)) {
      errors.kontak = 'Kontak harus berupa angka 10–15 digit';
    } else {
      kontak = rawKontak;
    }
  }

  let jenis = null;
  if (body.jenis !== undefined && body.jenis !== null && String(body.jenis).trim() !== '') {
    jenis = String(body.jenis).trim();
    if (jenis.length > 50) {
      errors.jenis = 'Jenis pelanggan maksimal 50 karakter';
    }
  }

  return {
    errors,
    data: {
      nama,
      lokasi,
      kontak,
      jenis,
    },
  };
}

async function listPelanggan(req, res, next) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const where = search
      ? {
          [Op.or]: [
            { nama: { [Op.iLike]: `%${search}%` } },
            { lokasi: { [Op.iLike]: `%${search}%` } },
          ],
        }
      : {};

    const rows = await Pelanggan.findAll({
      where,
      order: [['id', 'ASC']],
    });

    return res.status(200).json(rows.map(mapPelanggan));
  } catch (err) {
    return next(err);
  }
}

async function getPelangganById(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID pelanggan tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Pelanggan.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data pelanggan tidak ditemukan', 'NOT_FOUND');
    }

    return res.status(200).json(mapPelanggan(row));
  } catch (err) {
    return next(err);
  }
}

async function createPelanggan(req, res, next) {
  try {
    const { errors, data } = validatePelangganInput(req.body);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Validasi data pelanggan gagal', 'VALIDATION_ERROR', errors);
    }

    const created = await Pelanggan.create(data);
    return res.status(201).json(mapPelanggan(created));
  } catch (err) {
    return next(err);
  }
}

async function updatePelanggan(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID pelanggan tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const { errors, data } = validatePelangganInput(req.body);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Validasi data pelanggan gagal', 'VALIDATION_ERROR', errors);
    }

    const row = await Pelanggan.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data pelanggan tidak ditemukan', 'NOT_FOUND');
    }

    await row.update(data);
    return res.status(200).json(mapPelanggan(row));
  } catch (err) {
    return next(err);
  }
}

async function deletePelanggan(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID pelanggan tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Pelanggan.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data pelanggan tidak ditemukan', 'NOT_FOUND');
    }

    const usedCount = await Penjualan.count({ where: { pelanggan_id: id } });
    if (usedCount > 0) {
      return sendError(
        res,
        409,
        'Pelanggan tidak dapat dihapus karena masih dipakai pada transaksi penjualan',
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
  listPelanggan,
  getPelangganById,
  createPelanggan,
  updatePelanggan,
  deletePelanggan,
};
