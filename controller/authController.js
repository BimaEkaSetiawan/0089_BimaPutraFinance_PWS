const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { User } = require('../models');
const { sendError, isValidEmail } = require('../utils/response');

const BCRYPT_SALT_ROUNDS = 10;

function mapUser(user) {
  return {
    id: Number(user.id),
    nama: user.nama,
    email: user.email,
    role: user.role,
  };
}

function issueTokens(user) {
  const accessSecret = process.env.JWT_ACCESS_SECRET;
  const refreshSecret = process.env.JWT_REFRESH_SECRET;

  if (!accessSecret || !refreshSecret) {
    const err = new Error('Konfigurasi JWT_ACCESS_SECRET dan JWT_REFRESH_SECRET wajib diatur');
    err.status = 500;
    err.code = 'SERVER_CONFIG_ERROR';
    throw err;
  }

  const accessToken = jwt.sign(
    {
      id: Number(user.id),
      nama: user.nama,
      email: user.email,
      role: user.role,
      tokenType: 'access',
    },
    accessSecret,
    { expiresIn: process.env.ACCESS_TOKEN_TTL || '15m' }
  );

  const refreshToken = jwt.sign(
    {
      id: Number(user.id),
      role: user.role,
      tokenType: 'refresh',
    },
    refreshSecret,
    { expiresIn: process.env.REFRESH_TOKEN_TTL || '7d' }
  );

  return { accessToken, refreshToken };
}

async function register(req, res, next) {
  try {
    const existingOwnerCount = await User.count();
    if (existingOwnerCount > 0) {
      return sendError(
        res,
        403,
        'Registrasi ditutup, akun Owner sudah terdaftar',
        'OWNER_ALREADY_REGISTERED'
      );
    }

    const body = req.body || {};
    const errors = {};
    const nama = typeof body.nama === 'string' ? body.nama.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!nama) {
      errors.nama = 'Nama wajib diisi';
    } else if (nama.length > 150) {
      errors.nama = 'Nama maksimal 150 karakter';
    }

    if (!email) {
      errors.email = 'Email wajib diisi';
    } else if (!isValidEmail(email) || email.length > 150) {
      errors.email = 'Format email tidak valid';
    }

    if (!password || password.length < 6) {
      errors.password = 'Password minimal 6 karakter';
    }

    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Validasi registrasi gagal', 'VALIDATION_ERROR', errors);
    }

    const emailDup = await User.findOne({
      where: { email: { [Op.iLike]: email } },
    });
    if (emailDup) {
      return sendError(res, 409, 'Email sudah terdaftar', 'DUPLICATE_EMAIL', {
        email: 'Email sudah digunakan',
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    const created = await User.create({
      nama,
      email,
      password_hash: passwordHash,
      role: 'Owner',
    });

    return res.status(201).json({
      user: mapUser(created),
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const body = req.body || {};
    const errors = {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email) {
      errors.email = 'Email wajib diisi';
    }
    if (!password) {
      errors.password = 'Password wajib diisi';
    }
    if (Object.keys(errors).length > 0) {
      return sendError(res, 400, 'Email dan password wajib diisi', 'VALIDATION_ERROR', errors);
    }

    const user = await User.findOne({
      where: { email: { [Op.iLike]: email } },
    });
    if (!user) {
      return sendError(res, 401, 'Email atau password salah', 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return sendError(res, 401, 'Email atau password salah', 'INVALID_CREDENTIALS');
    }

    if (user.role !== 'Owner') {
      return sendError(res, 403, 'Akses ditolak: hanya akun Owner yang diizinkan', 'FORBIDDEN');
    }

    const { accessToken, refreshToken } = issueTokens(user);
    return res.status(200).json({
      accessToken,
      refreshToken,
      user: mapUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
};
