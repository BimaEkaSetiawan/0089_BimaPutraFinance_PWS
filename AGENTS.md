# AGENTS.md — Aturan Wajib Workspace `0089_BimaPutraFinance_PWS`

Baca dan patuhi seluruh aturan ini sebelum menulis atau mengubah file apa pun di repositori ini.

## 1. Identitas & Ruang Lingkup
- **Project:** Backend REST API Sistem Pencatatan Keuangan pada UD. Bima Putra (PWS 2026).
- **Penulis:** Bima Eka Setiawan (NIM 20240140089).
- **Repositori:** `0089_BimaPutraFinance_PWS`.
- **Dokumen acuan tunggal:**
  1. `docs/SRS_Backend_Sistem_Pencatatan_Keuangan_UD_Bima_Putra_PWS_v1.0.docx`
  2. `docs/KONTRAK_API.md` (salinan di `tugas-ai/01_KONTRAK_API.md`)
  3. `database/schema.sql`
- **BACKEND SAJA:** Jangan membuat project Android/React/Vue/frontend dashboard. Satu-satunya UI web statis adalah `/api-docs` (Swagger UI) dan `/chatbot` (HTML/CSS/JS murni di `public/chatbot/` untuk Bonus PWS 5%–7%).

## 2. Arsitektur & Stack Wajib (Mengikuti Contoh Asdos `ardywin/example_final_project`)
- Node.js + Express.js + Sequelize ORM + PostgreSQL cloud (Supabase, koneksi SSL) + Vercel.
- Pertahankan struktur folder:
  - `index.js` (ekspor `app` untuk Vercel, hanya panggil `app.listen` saat dijalankan lokal bukan Vercel)
  - `config/config.js`, `config/db.js`
  - `models/index.js` + 1 file per model (`user.js`, `petani.js`, `pelanggan.js`, `produk.js`, `pembelian.js`, `penjualan.js`, `pengeluaran.js`, `chatMessage.js`)
  - `controller/` (1 controller per modul)
  - `routes/api.js` (rute terpusat di prefix `/api`)
  - `middleware/authMiddleware.js`, `middleware/errorHandler.js`
  - `docs/swagger.js`, `docs/openapi.json` (statis, bukan JSDoc scanner)
  - `public/chatbot/` (`index.html`, `style.css`, `app.js`)
  - `tests/swagger.test.js`

## 3. Aturan Bisnis & Keamanan yang Dilarang Dilanggar
- **Single Role:** Hanya satu peran yaitu `Owner`. `POST /api/auth/register` harus mengembalikan `403` jika sudah ada akun di tabel `users`.
- **JWT + bcrypt:** `password_hash` dengan bcrypt; `accessToken` (15m) & `refreshToken` (7d) pakai **2 secret berbeda** dari `.env`. Jangan pernah mengembalikan `password_hash` di JSON.
- **Enum HURUF KAPITAL:** `statusBayar` = `LUNAS` | `BELUM_LUNAS`; `kategori` = `ANGKUT` | `KEMASAN` | `UPAH` | `LAINNYA`.
- **Stok Dinamis:** Jangan buat kolom `stok` di tabel `produk`! Selalu hitung `SUM(pembelian.jumlah) - SUM(penjualan.jumlah)`.
- **Total Server-Side:** `total = Math.round(jumlah * harga)` dihitung di server.
- **Proteksi Stok 422:** Penjualan melebihi stok → `422 STOK_KURANG` (sertakan `tersedia`). Edit/hapus pembelian bikin stok `< 0` → rollback DB transaction & `422 STOK_NEGATIF`.
- **Hapus Master 409:** Menghapus petani/pelanggan/produk yang masih dipakai transaksi → `409 Conflict`.
- **Chatbot Hybrid:** Endpoint `/api/chat` merakit ringkasan data DB real-time; panggil LLM eksternal hanya jika `GEMINI_API_KEY` ada, dan **selalu** punya fallback rule-based lokal (`source: "FALLBACK_DB"`). Di UI `/chatbot`, render pesan dengan `textContent` (anti-XSS).
- **Rahasia:** Jangan pernah menaruh password DB, JWT secret, atau API key langsung di kode atau commit file `.env`.
- **Commit Bertahap:** Pengerjaan harus dipecah menjadi commit kecil sesuai instruksi di masing-masing file `tugas-ai/tahap-*` (minimal 25 commit, target 30 commit). Jangan `git push` sekali jadi!
- **Tanpa Fitur di Luar SRS:** Jangan menambah role Staf, jangan menambah upload file Multer (kecuali user meminta secara eksplisit), jangan menambah fitur yang tidak ada di SRS.
