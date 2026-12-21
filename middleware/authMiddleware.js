const jwt = require('jsonwebtoken');
const { sendError } = require('../utils/response');

/**
 * Middleware verifikasi JWT Bearer Access Token.
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return sendError(
      res,
      401,
      'Token autentikasi Bearer tidak ditemukan',
      'UNAUTHORIZED'
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return sendError(res, 401, 'Token autentikasi kosong', 'UNAUTHORIZED');
  }

  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    return sendError(
      res,
      500,
      'Konfigurasi JWT_ACCESS_SECRET belum diatur di server',
      'SERVER_CONFIG_ERROR'
    );
  }

  try {
    const decoded = jwt.verify(token, secret);
    if (!decoded || !decoded.id || (decoded.tokenType && decoded.tokenType !== 'access')) {
      return sendError(res, 401, 'Access token tidak valid', 'INVALID_TOKEN');
    }

    req.user = {
      id: Number(decoded.id),
      nama: decoded.nama,
      email: decoded.email,
      role: decoded.role,
    };

    return next();
  } catch (err) {
    if (err && err.name === 'TokenExpiredError') {
      return sendError(res, 401, 'Access token telah kedaluwarsa', 'TOKEN_EXPIRED');
    }
    return sendError(res, 401, 'Access token tidak valid', 'INVALID_TOKEN');
  }
}

/**
 * Middleware otorisasi berbasis role (default: single-role 'Owner').
 */
function requireRole(...allowedRoles) {
  const roles = allowedRoles.length > 0 ? allowedRoles : ['Owner'];
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, 'Autentikasi diperlukan', 'UNAUTHORIZED');
    }
    if (!roles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        'Akses ditolak: hanya Owner yang diizinkan mengakses resource ini',
        'FORBIDDEN'
      );
    }
    return next();
  };
}

module.exports = {
  authMiddleware,
  requireRole,
};
