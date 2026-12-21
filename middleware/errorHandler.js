const { sendError } = require('../utils/response');

/**
 * Handler 404 untuk rute yang tidak terdaftar.
 */
function notFoundHandler(req, res) {
  return sendError(
    res,
    404,
    `Rute ${req.method} ${req.originalUrl} tidak ditemukan`,
    'ROUTE_NOT_FOUND'
  );
}

/**
 * Middleware error global Express.
 * Mengubah error Sequelize & JSON syntax menjadi format error seragam tanpa bocor stack trace di produksi.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(
      res,
      400,
      'Format JSON pada body request tidak valid',
      'INVALID_JSON'
    );
  }

  if (err && err.name === 'SequelizeUniqueConstraintError') {
    const fieldErrors = {};
    if (Array.isArray(err.errors)) {
      err.errors.forEach((item) => {
        if (item.path) {
          fieldErrors[item.path] = `${item.path} sudah digunakan`;
        }
      });
    }
    return sendError(
      res,
      409,
      'Data sudah terdaftar (konflik duplikasi)',
      'DUPLICATE_DATA',
      fieldErrors
    );
  }

  if (err && err.name === 'SequelizeForeignKeyConstraintError') {
    return sendError(
      res,
      409,
      'Data tidak dapat dihapus atau diubah karena masih digunakan pada transaksi terkait',
      'DATA_IN_USE'
    );
  }

  if (err && err.name === 'SequelizeValidationError') {
    const fieldErrors = {};
    if (Array.isArray(err.errors)) {
      err.errors.forEach((item) => {
        if (item.path) {
          fieldErrors[item.path] = item.message;
        }
      });
    }
    return sendError(
      res,
      400,
      'Validasi data gagal',
      'VALIDATION_ERROR',
      fieldErrors
    );
  }

  if (err && Number.isInteger(err.status) && err.status >= 400 && err.status < 600) {
    return sendError(res, err.status, err.message || 'Permintaan gagal', err.code, err.errors);
  }

  if (process.env.NODE_ENV !== 'test') {
    // eslint-disable-next-line no-console
    console.error('[UnhandledError]', err && err.message ? err.message : err);
  }

  const message =
    process.env.NODE_ENV === 'production'
      ? 'Terjadi kesalahan internal pada server'
      : (err && err.message) || 'Terjadi kesalahan internal pada server';

  return sendError(res, 500, message, 'INTERNAL_SERVER_ERROR');
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
