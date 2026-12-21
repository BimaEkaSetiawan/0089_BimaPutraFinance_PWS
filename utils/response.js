/**
 * Helper format respons error seragam & validator umum
 * Sesuai docs/KONTRAK_API.md — UD. Bima Putra (PWS 2026)
 */

function sendError(res, status, message, code = undefined, errors = undefined) {
  const payload = { message };
  if (code !== undefined && code !== null) {
    payload.code = code;
  }
  if (errors && typeof errors === 'object' && Object.keys(errors).length > 0) {
    payload.errors = errors;
  }
  return res.status(status).json(payload);
}

/**
 * Mengembalikan tanggal hari ini dalam zona waktu Asia/Jakarta (WIB, UTC+7)
 * dengan format yyyy-MM-dd.
 */
function getTodayWIB() {
  const wibMillis = Date.now() + 7 * 60 * 60 * 1000;
  return new Date(wibMillis).toISOString().slice(0, 10);
}

/**
 * Validasi string tanggal format yyyy-MM-dd dan kalender riil.
 */
function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() + 1 === month &&
    dt.getUTCDate() === day
  );
}

/**
 * Validasi format alamat email dasar.
 */
function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Validasi nomor telepon/kontak opsional: numerik 10–15 digit.
 */
function isValidPhone(phone) {
  if (typeof phone !== 'string') return false;
  return /^\d{10,15}$/.test(phone.trim());
}

/**
 * Parsing parameter :id positif integer. Mengembalikan null bila tidak valid.
 */
function parseIdParam(rawId) {
  const str = String(rawId ?? '').trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

module.exports = {
  sendError,
  getTodayWIB,
  isValidDateString,
  isValidEmail,
  isValidPhone,
  parseIdParam,
};
