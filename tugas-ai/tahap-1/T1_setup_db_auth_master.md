# Tahap 1: Setup Express + Sequelize + Supabase, Auth JWT, dan CRUDS Master

**Target jadwal:** Hari 1–2 (Senin–Selasa, 21–22 Desember 2026)  
**Target commit:** **11 commit bertahap**  
**Kebutuhan SRS:** `REQ-AUTH-01` s.d. `09`, `REQ-PTN-01` s.d. `06`, `REQ-PLG-01` s.d. `06`, `REQ-PRD-01` s.d. `06`

---

## Persiapan Manual Sebelum Mulai (Oleh Anda — 10 menit)
1. Buat akun & project baru di **Supabase** (region terdekat mis. Singapore).
2. Buka **SQL Editor** di Supabase → salin & jalankan seluruh isi `database/schema.sql` (cek 8 tabel terbuat & tabel `produk` berisi `Super`, `Sedang`, `Kecil`).
3. Ambil **Connection String** (pakai *Session Pooler* / *Transaction Pooler* agar mendukung IPv4 dari Vercel), lalu salin `.env.example` menjadi `.env` dan isi `DATABASE_URL`, `JWT_ACCESS_SECRET`, dan `JWT_REFRESH_SECRET` (2 string acak berbeda).

---

## Instruksi Pengerjaan untuk Antigravity

### Bagian A — Setup & Koneksi Database (3 commit)
1. Install dependensi:
   ```bash
   npm install express sequelize pg pg-hstore dotenv bcrypt jsonwebtoken cors swagger-ui-express
   npm install -D nodemon sequelize-cli
   ```
2. Buat **`config/config.js`** dan **`config/db.js`**:
   - Baca `DATABASE_URL` dari `process.env`.
   - Aktifkan `dialect: 'postgres'`, `logging: false`, dan bila `DB_SSL === 'true'` (atau `NODE_ENV === 'production'`) tambahkan `dialectOptions: { ssl: { require: true, rejectUnauthorized: false } }`.
   - Atur timezone `'+07:00'` dan pool ringan (`max: 5, min: 0, idle: 10000`) agar ramah serverless Vercel.
3. Buat **`utils/response.js`** (atau helper di `middleware/errorHandler.js`):
   - `sendError(res, status, message, code = undefined, errors = undefined)` sesuai format error seragam `{ message, code, errors }`.
   - `getTodayWIB()` dan validasi tanggal `yyyy-MM-dd`, validasi `noHp`/`kontak` (opsional, numerik 10–15 digit), validasi email.
   - `middleware/errorHandler.js` untuk menangkap error tak terduga (tangani `SequelizeUniqueConstraintError` → 409, `SequelizeForeignKeyConstraintError` → 409, `SequelizeValidationError` → 400, default → 500 tanpa stack trace di produksi) + handler `404` route tidak ditemukan.
4. Buat **`index.js`** & **`routes/api.js`** awal:
   - Pasang `cors()`, `express.json()`, static folder `/chatbot` (placeholder disiapkan di Tahap 3), route `GET /` (info JSON ringkas API + link `/api-docs` & `/chatbot`), dan `GET /api/health` (tes `sequelize.authenticate()`, balas `200` atau `503`).
   - **Penting untuk Vercel:** Ekspor `module.exports = app;`, dan hanya jalankan `app.listen(PORT)` jika `process.env.VERCEL !== '1'` (atau `require.main === module`).

### Bagian B — 7 Model Sequelize Inti & Relasi (2 commit)
Buat file model sesuai kolom `database/schema.sql` (`tableName` eksplisit, `underscored: true`, `timestamps: true` dengan `createdAt: 'created_at'`, `updatedAt: 'updated_at'`):
- `models/user.js` (`users`)
- `models/petani.js` (`petani`)
- `models/pelanggan.js` (`pelanggan`)
- `models/produk.js` (`produk` — **tanpa kolom `stok`!**)
- `models/pembelian.js` (`pembelian`)
- `models/penjualan.js` (`penjualan`)
- `models/pengeluaran.js` (`pengeluaran`)
- `models/index.js`: muat seluruh model & definisikan asosiasi:
  - `Petani.hasMany(Pembelian, { foreignKey: 'petani_id' })` & `Pembelian.belongsTo(Petani, { foreignKey: 'petani_id', as: 'petani' })`
  - `Produk.hasMany(Pembelian, { foreignKey: 'produk_id' })` & `Pembelian.belongsTo(Produk, { foreignKey: 'produk_id', as: 'produk' })`
  - `Pelanggan.hasMany(Penjualan, { foreignKey: 'pelanggan_id' })` & `Penjualan.belongsTo(Pelanggan, { foreignKey: 'pelanggan_id', as: 'pelanggan' })`
  - `Produk.hasMany(Penjualan, { foreignKey: 'produk_id' })` & `Penjualan.belongsTo(Produk, { foreignKey: 'produk_id', as: 'produk' })`
  *(Jangan pakai `sequelize.sync({ force: true })` di startup! Tabel sudah dibuat lewat `database/schema.sql`.)*

### Bagian C — Autentikasi JWT & Middleware (3 commit)
1. Buat **`middleware/authMiddleware.js`**:
   - Baca header `Authorization: Bearer <token>`.
   - Verifikasi memakai `JWT_ACCESS_SECRET`. Jika tidak ada/invalid/expired → `401`.
   - Cek role `req.user.role === 'Owner'` (bisa buat helper `requireRole('Owner')` agar siap diperlihatkan saat wawancara!). Jika tidak cocok → `403`.
2. Buat **`controller/authController.js`** + daftarkan di `routes/api.js`:
   - `POST /api/auth/register`: cek `User.count() > 0` → `403` (*"Registrasi ditutup, akun Owner sudah terdaftar"*). Validasi `nama`, `email` valid & unik (`409`), `password` min 6 karakter (`400`). Hash `bcrypt.hash(password, 10)`. Simpan `role: 'Owner'`. Balas `201 { user }`.
   - `POST /api/auth/login`: verifikasi `bcrypt.compare`. Salah → `401`. Benar → terbitkan `accessToken` (`JWT_ACCESS_SECRET`, `ACCESS_TOKEN_TTL || '15m'`) dan `refreshToken` (`JWT_REFRESH_SECRET`, `REFRESH_TOKEN_TTL || '7d'`). Balas `200 { accessToken, refreshToken, user }`.
   - `POST /api/auth/refresh`: verifikasi `refreshToken` dengan `JWT_REFRESH_SECRET`. Pastikan user masih ada di DB. Terbitkan pasangan token baru (`200`). Invalid/expired → `401`.
   - `GET /api/auth/me` (dilindungi `authMiddleware`): balas `200 { user }`.

### Bagian D — CRUDS Master Data: Petani, Pelanggan, Produk (3 commit)
Semua dilindungi `authMiddleware` dan `requireRole('Owner')`. Gunakan `Op.iLike` untuk `?search=` dan **mapper camelCase** untuk response JSON:
1. **`controller/petaniController.js`** (`/api/petani`):
   - `GET /`, `GET /:id`, `POST /` (201), `PUT /:id` (200), `DELETE /:id` (204; tangkap FK restrict → `409`).
   - `search` mencocokkan `nama`. Validasi `noHp` opsional (10–15 digit angka).
2. **`controller/pelangganController.js`** (`/api/pelanggan`):
   - `GET /`, `GET /:id`, `POST /` (201), `PUT /:id` (200), `DELETE /:id` (204; FK restrict → `409`).
   - `search` mencocokkan `nama` **atau** `lokasi`. Validasi `kontak` opsional (10–15 digit angka).
3. **`controller/produkController.js`** (`/api/produk`):
   - Buat helper **`utils/stockHelper.js`** untuk menghitung stok dinamis satu/semua produk dari PostgreSQL: `COALESCE(SUM(pembelian.jumlah), 0) - COALESCE(SUM(penjualan.jumlah), 0)`.
   - `GET /?search=`, `GET /:id`, `POST /` (nama unik `409`, `satuan` default `'kg'`, `hargaBeli >= 0`, `hargaJual >= 0`), `PUT /:id`, `DELETE /:id` (FK restrict → `409`).
   - Konversi nilai NUMERIC PostgreSQL (yang `pg` kembalikan sebagai string!) menjadi `Number` / `Math.round` (Rupiah integer) dan `parseFloat` (stok desimal).

---

## Uji Cepat Tahap 1 (Postman / curl)
- [ ] `GET /api/health` → `200` + `database: "connected"`.
- [ ] `POST /api/auth/register` pertama → `201`; kedua → `403`.
- [ ] `POST /api/auth/login` → dapat `accessToken` & `refreshToken`.
- [ ] `GET /api/petani` tanpa token → `401`; dengan token → `200`.
- [ ] `POST /api/produk` nama `"Super"` → `409` (sudah ada dari seed).
- [ ] `GET /api/produk` → tampil 3 grade (`Super`, `Sedang`, `Kecil`) dengan `stok: 0`.
- [ ] Uji Create, Search, Update, Delete untuk Petani dan Pelanggan.

## Saran 11 Commit Bertahap (Tahap 1)
1. `chore: inisialisasi project express, package.json, dan config sequelize supabase`
2. `feat: tambah helper response error seragam, validator, dan errorHandler`
3. `feat: tambah entry point index.js dan endpoint GET / serta /api/health`
4. `feat: tambah model sequelize users, petani, pelanggan, dan produk`
5. `feat: tambah model pembelian, penjualan, pengeluaran, dan asosiasi relasi`
6. `feat: tambah authMiddleware JWT Bearer dan pengecekan role Owner`
7. `feat: tambah endpoint register dan login dengan bcrypt serta JWT token`
8. `feat: tambah endpoint refresh token dan profil /api/auth/me`
9. `feat: tambah CRUDS data petani (/api/petani)`
10. `feat: tambah CRUDS data pelanggan pasar (/api/pelanggan)`
11. `feat: tambah helper stok dinamis dan CRUDS produk (/api/produk)`

## Pertanyaan Pemahaman (Wajib Dijawab di Akhir Tahap 1)
*"Jelaskan alur kerja authMiddleware dan perbedaan JWT access token dengan refresh token, serta kenapa nilai NUMERIC PostgreSQL perlu dikonversi menjadi Number sebelum dikirim sebagai JSON."*
