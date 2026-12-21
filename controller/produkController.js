const { Op } = require('sequelize');
const { Produk, Pembelian, Penjualan } = require('../models');
const { sendError, parseIdParam } = require('../utils/response');
const { getStockByProdukId, getAllStockMap, normalizeStockNumber } = require('../utils/stockHelper');

function mapProduk(row, stok = 0) {
  return {
    id: Number(row.id),
    nama: row.nama,
    satuan: row.satuan || 'kg',
    hargaBeli: Math.round(Number(row.harga_beli || 0)),
    hargaJual: Math.round(Number(row.harga_jual || 0)),
    stok: normalizeStockNumber(stok),
  };
}

function validateProdukInput(body = {}) {
  const errors = {};
  const nama = typeof body.nama === 'string' ? body.nama.trim() : '';

  if (!nama) {
    errors.nama = 'Nama produk/grade wajib diisi';
  } else if (nama.length > 100) {
    errors.nama = 'Nama produk/grade maksimal 100 karakter';
  }

  let satuan = 'kg';
  if (body.satuan !== undefined && body.satuan !== null && String(body.satuan).trim() !== '') {
    satuan = String(body.satuan).trim();
    if (satuan.length > 20) {
      errors.satuan = 'Satuan maksimal 20 karakter';
    }
  }

  let hargaBeli = 0;
  if (body.hargaBeli !== undefined) {
    const parsedBeli = Number(body.hargaBeli);
    if (body.hargaBeli === null || body.hargaBeli === '' || !Number.isFinite(parsedBeli) || parsedBeli < 0) {
      errors.hargaBeli = 'Harga beli harus berupa angka >= 0';
    } else {
      hargaBeli = Math.round(parsedBeli);
    }
  }

  let hargaJual = 0;
  if (body.hargaJual !== undefined) {
    const parsedJual = Number(body.hargaJual);
    if (body.hargaJual === null || body.hargaJual === '' || !Number.isFinite(parsedJual) || parsedJual < 0) {
      errors.hargaJual = 'Harga jual harus berupa angka >= 0';
    } else {
      hargaJual = Math.round(parsedJual);
    }
  }

  return {
    errors,
    data: {
      nama,
      satuan,
      harga_beli: hargaBeli,
      harga_jual: hargaJual,
    },
  };
}

async function listProduk(req, res, next) {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const where = search
      ? {
          nama: {
            [Op.iLike]: `%${search}%`,
          },
        }
      : {};

    const [rows, stockMap] = await Promise.all([
      Produk.findAll({
        where,
        order: [['id', 'ASC']],
      }),
      getAllStockMap(),
    ]);

    const result = rows.map((row) => mapProduk(row, stockMap.get(Number(row.id)) || 0));
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

async function getProdukById(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID produk tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Produk.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data produk tidak ditemukan', 'NOT_FOUND');
    }

    const stok = await getStockByProdukId(id);
    return res.status(200).json(mapProduk(row, stok));
  } catch (err) {
    return next(err);
  }
}

async function createProduk(req, res, next) {
  try {
    const { errors, data } = validateProdukInput(req.body);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Validasi data produk gagal', 'VALIDATION_ERROR', errors);
    }

    const existing = await Produk.findOne({
      where: {
        nama: {
          [Op.iLike]: data.nama,
        },
      },
    });
    if (existing) {
      return sendError(
        res,
        409,
        `Produk dengan nama "${data.nama}" sudah terdaftar`,
        'DUPLICATE_PRODUK',
        { nama: 'Nama produk/grade sudah digunakan' }
      );
    }

    const created = await Produk.create(data);
    return res.status(201).json(mapProduk(created, 0));
  } catch (err) {
    return next(err);
  }
}

async function updateProduk(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID produk tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Produk.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data produk tidak ditemukan', 'NOT_FOUND');
    }

    const mergedBody = {
      nama: req.body && req.body.nama !== undefined ? req.body.nama : row.nama,
      satuan: req.body && req.body.satuan !== undefined ? req.body.satuan : row.satuan,
      hargaBeli:
        req.body && req.body.hargaBeli !== undefined ? req.body.hargaBeli : Number(row.harga_beli),
      hargaJual:
        req.body && req.body.hargaJual !== undefined ? req.body.hargaJual : Number(row.harga_jual),
    };

    const { errors, data } = validateProdukInput(mergedBody);
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Validasi data produk gagal', 'VALIDATION_ERROR', errors);
    }

    const duplicate = await Produk.findOne({
      where: {
        id: { [Op.ne]: id },
        nama: { [Op.iLike]: data.nama },
      },
    });
    if (duplicate) {
      return sendError(
        res,
        409,
        `Produk dengan nama "${data.nama}" sudah terdaftar`,
        'DUPLICATE_PRODUK',
        { nama: 'Nama produk/grade sudah digunakan' }
      );
    }

    await row.update(data);
    const stok = await getStockByProdukId(id);
    return res.status(200).json(mapProduk(row, stok));
  } catch (err) {
    return next(err);
  }
}

async function deleteProduk(req, res, next) {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return sendError(res, 400, 'Parameter ID produk tidak valid', 'VALIDATION_ERROR', {
        id: 'ID harus berupa bilangan bulat positif',
      });
    }

    const row = await Produk.findByPk(id);
    if (!row) {
      return sendError(res, 404, 'Data produk tidak ditemukan', 'NOT_FOUND');
    }

    const [beliCount, jualCount] = await Promise.all([
      Pembelian.count({ where: { produk_id: id } }),
      Penjualan.count({ where: { produk_id: id } }),
    ]);

    if (beliCount > 0 || jualCount > 0) {
      return sendError(
        res,
        409,
        'Produk tidak dapat dihapus karena masih dipakai pada transaksi',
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
  listProduk,
  getProdukById,
  createProduk,
  updateProduk,
  deleteProduk,
};
