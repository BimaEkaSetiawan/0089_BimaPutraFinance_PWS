# Backend REST API — Sistem Pencatatan Keuangan pada UD. Bima Putra (PWS 2026)

**Penulis:** Bima Eka Setiawan (NIM 20240140089)  
**Repositori:** [`0089_BimaPutraFinance_PWS`](https://github.com/BimaEkaSetiawan/0089_BimaPutraFinance_PWS)  
**Link Deployment Vercel:** https://0089-bima-putra-finance-pws.vercel.app  
**Swagger UI Online:** https://0089-bima-putra-finance-pws.vercel.app/api-docs  
**Web Chatbot UI (Bonus 5%–7%):** https://0089-bima-putra-finance-pws.vercel.app/chatbot  
**ERD (Google Docs):** _(isi link G-Docs sebelum pengumpulan)_  
**Use Case Diagram (Google Docs):** _(isi link G-Docs sebelum pengumpulan)_  
**Dokumen SRS:** [SRS Backend v1.0](docs/SRS_Backend_Sistem_Pencatatan_Keuangan_UD_Bima_Putra_PWS_v1.0.docx) · [Kontrak API](docs/KONTRAK_API.md) · [Diagram ERD & Use Case](docs/erd/) · [Skema SQL](database/schema.sql) · [Tugas AI Antigravity](tugas-ai/)

---

## 1. Deskripsi Project

Backend REST API untuk membantu pengelolaan keuangan usaha dagang kentang Granola **UD. Bima Putra** (grade: Super, Sedang, Kecil). Diadaptasi khusus sisi backend dari domain proyek PAM 2026 dengan teknologi wajib mata kuliah **Pengembangan Web Service (PWS)**: Node.js, Express.js, Sequelize ORM, PostgreSQL cloud (Supabase), deployment Vercel, dan Swagger/OpenAPI. Dilengkapi fitur **bonus 5%–7% Chatbot Keuangan hybrid beserta antarmuka web ringkas** di rute `/chatbot`.

## 2. Teknologi & Arsitektur (MVC)

| Komponen | Teknologi |
|---|---|
| Runtime & Framework | Node.js LTS + Express.js |
| Database & ORM | PostgreSQL Cloud (Supabase, SSL) + Sequelize ORM |
| Autentikasi & Keamanan | JWT (Access Token 15m & Refresh Token 7d), `bcrypt`, Middleware Bearer + Role `Owner` |
| Dokumentasi API | Swagger UI (`/api-docs`) dari berkas statis `docs/openapi.json` + CDN ramah Vercel |
| Deployment | Vercel Serverless (`vercel.json` + Integrasi Vercel × Supabase) |
| Bonus Chatbot | Endpoint `/api/chat` hybrid (konteks DB real-time + opsional Gemini API / fallback DB lokal) + UI statis `/chatbot` (anti-XSS `textContent`) |

## 3. Status Fitur & Endpoint

| No | Kelompok Fitur | Status |
|---|---|---|
| 1 | Setup Express, Sequelize, Supabase SSL & `/api/health` | ✅ |
| 2 | Autentikasi JWT (`register`, `login`, `refresh`, `me`) | ✅ |
| 3 | CRUDS Petani (`/api/petani`) | ✅ |
| 4 | CRUDS Pelanggan / Pasar (`/api/pelanggan`) | ✅ |
| 5 | CRUDS Produk / Grade + stok dinamis (`/api/produk`) | ✅ |
| 6 | CRUDS Pembelian + proteksi `422 STOK_NEGATIF` (`/api/pembelian`) | ✅ |
| 7 | CRUDS Penjualan + validasi `422 STOK_KURANG` (`/api/penjualan`) | ✅ |
| 8 | Stok Otomatis per Grade (`/api/stok`) | ✅ |
| 9 | CRUD Pengeluaran Operasional (`/api/pengeluaran`) | ✅ |
| 10 | Laporan Laba Rugi HPP Rata-Rata & Data CSV (`/api/laporan`, `/api/laporan/transaksi`) | ✅ |
| 11 | Swagger UI (`/api-docs`), `tests/swagger.test.js` & Deploy Vercel | ✅ |
| 12 | **[Bonus 5%–7%]** Chatbot Keuangan (`/api/chat`) & UI Web (`/chatbot`) | ✅ |

Keterangan: ⬜ belum dikerjakan · 🟨 sedang dikerjakan · ✅ selesai.

## 4. Progress Pengerjaan 3 Tahap (21–27 Desember 2026)

### Tahap 1 — Fondasi, Auth JWT & CRUDS Data Master (11 commit)
- `eea56d6` — `chore: inisialisasi project express, package.json, dan config sequelize supabase`
- `007885f` — `feat: tambah helper response error seragam, validator, dan errorHandler`
- `653d789` — `feat: tambah entry point index.js dan endpoint GET / serta /api/health`
- `13089bf` — `feat: tambah model sequelize users, petani, pelanggan, dan produk`
- `e779a0a` — `feat: tambah model pembelian, penjualan, pengeluaran, dan asosiasi relasi`
- `22e2969` — `feat: tambah authMiddleware JWT Bearer dan pengecekan role Owner`
- `96974aa` — `feat: tambah endpoint register dan login dengan bcrypt serta JWT token`
- `36f49f6` — `feat: tambah endpoint refresh token dan profil /api/auth/me`
- `2b881d4` — `feat: tambah CRUDS data petani (/api/petani)`
- `5ede2f4` — `feat: tambah CRUDS data pelanggan pasar (/api/pelanggan)`
- `7391c82` — `feat: tambah helper stok dinamis dan CRUDS produk (/api/produk)`

### Tahap 2 — Transaksi, Stok, Laporan HPP, Swagger & Deploy Awal (11 commit)
- `6e52ca8` — `feat: tambah endpoint GET dan POST transaksi pembelian dengan hitung total server`
- `e3ab474` — `feat: tambah PUT dan DELETE pembelian dengan DB transaction proteksi 422 STOK_NEGATIF`
- `2f04810` — `feat: tambah endpoint GET dan POST transaksi penjualan dengan cek stok 422 STOK_KURANG`
- `da9f564` — `feat: tambah PUT dan DELETE penjualan serta hitung ulang stok tersedia`
- `08b482c` — `feat: tambah endpoint GET /api/stok untuk ringkasan stok per grade`
- `764ac04` — `feat: tambah CRUD pengeluaran operasional (/api/pengeluaran)`
- `d7a56fd` — `feat: tambah endpoint GET /api/laporan dengan rumus HPP rata-rata, piutang, dan utang`
- `fa1d7e2` — `feat: tambah endpoint GET /api/laporan/transaksi untuk kebutuhan ekspor CSV`
- `1a3db5d` — `docs: tambah konfigurasi swagger.js ramah Vercel dan sinkronisasi docs/openapi.json`
- `76c3337` — `test: tambah pengujian validasi OpenAPI di tests/swagger.test.js`
- `5f29cdf` — `chore: dukung POSTGRES_URL dan normalisasi sslmode integrasi Vercel Supabase`

### Tahap 3 — Bonus Chatbot, Web UI `/chatbot`, Uji Regresi & Finalisasi (9 commit)
- `7f88c26` — `feat: tambah model sequelize chat_messages dan asosiasi ke users`
- `61214ec` — `feat: tambah helper utils/financeContext.js untuk ringkasan data real-time`
- `bd085bb` — `feat: tambah controller chatbot hybrid dengan fallback DB lokal`
- `d61bcce` — `feat: tambah endpoint POST /api/chat serta GET/DELETE /api/chat/history`
- `475afaf` — `feat: tambah halaman login dan kerangka HTML UI web /chatbot`
- `c3b2df2` — `feat: tambah styling responsif navy-teal di public/chatbot/style.css`
- `6130d5b` — `feat: tambah logika interaksi chat, quick prompts, dan auto-refresh token di app.js`
- `4fe3619` — `docs: sinkronisasi endpoint chatbot di openapi.json dan swagger.test.js`
- Finalisasi konfigurasi `vercel.json` & pembaruan `README.md`

## 5. Cara Menjalankan Secara Lokal

1. Pastikan Node.js LTS sudah terpasang.
2. Buat project PostgreSQL di **Supabase**, buka **SQL Editor**, lalu jalankan isi `database/schema.sql`.
3. Salin `.env.example` menjadi `.env`, isi `DATABASE_URL` atau `POSTGRES_URL` (Session/Transaction Pooler Supabase), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (dan opsional `GEMINI_API_KEY`).
4. Pasang dependensi:
   ```bash
   npm install
   ```
5. Jalankan server lokal:
   ```bash
   npm run dev
   ```
6. Buka:
   - Info API: `http://localhost:3000/`
   - Healthcheck: `http://localhost:3000/api/health`
   - Swagger UI: `http://localhost:3000/api-docs`
   - Web Chatbot UI: `http://localhost:3000/chatbot`
   - Jalankan tes OpenAPI & sinkronisasi rute: `npm test`

## 6. Penggunaan AI

Proyek ini dikembangkan dengan bantuan asisten AI di editor **Antigravity** berdasarkan berkas spesifikasi dan pagar pembatas di `AGENTS.md`, `docs/SRS_Backend_Sistem_Pencatatan_Keuangan_UD_Bima_Putra_PWS_v1.0.docx`, dan `tugas-ai/`. Seluruh kode ditinjau, diuji, dan dipahami sebelum di-commit dan dipresentasikan.
