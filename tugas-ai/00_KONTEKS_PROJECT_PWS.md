# Konteks Project PWS (Tempel di Awal Sesi Baru Antigravity)

Kamu membantu saya membangun **Backend REST API Sistem Pencatatan Keuangan pada UD. Bima Putra** untuk tugas akhir individu mata kuliah **Pengembangan Web Service (PWS) 2026** (Repo: `0089_BimaPutraFinance_PWS`, Penulis: Bima Eka Setiawan / NIM 20240140089).

## Ringkasan Bisnis
UD. Bima Putra membeli kentang Granola dari petani dan menyuplainya ke pasar dalam 3 grade awal: **Super**, **Sedang**, **Kecil**. Penjualan hanya boleh dicatat bila stok grade cukup (stok tidak boleh negatif). Stok **tidak disimpan** sebagai kolom di tabel `produk`, melainkan dihitung dinamis: `SUM(pembelian.jumlah) - SUM(penjualan.jumlah)`. Pengguna hanya satu role: **`Owner`**.

## Stack & Struktur Wajib (Meniru `ardywin/example_final_project`)
- **Runtime:** Node.js LTS + Express.js (`index.js` mengekspor `app` agar kompatibel Vercel serverless).
- **Database:** PostgreSQL cloud di **Supabase** (koneksi SSL via `DATABASE_URL`).
- **ORM:** Sequelize ORM (`config/config.js`, `config/db.js`, `models/index.js` + 1 file model per tabel).
- **Folder:** `config/`, `models/`, `controller/`, `routes/api.js`, `middleware/` (`authMiddleware.js`, `errorHandler.js`), `docs/` (`swagger.js`, `openapi.json` statis), `public/chatbot/`, `tests/swagger.test.js`, `database/schema.sql`, `vercel.json`.
- **Auth & Security:** `bcrypt`, `jsonwebtoken` (Access Token 15m & Refresh Token 7d dengan 2 secret terpisah), middleware verifikasi Bearer + cek `role === 'Owner'`.
- **Dokumentasi:** Swagger UI di `/api-docs` memakai `docs/openapi.json` statis (pastikan CSS/JS aset Swagger jalan mulus di Vercel!).
- **Cakupan:** Backend saja + `/api-docs` + `/chatbot` (HTML/CSS/JS murni khusus bonus 5%–7%). Jangan buat aplikasi Android/React/dashboard lain.

## Aturan Ketat
1. Ikuti `01_KONTRAK_API.md` dan `database/schema.sql` persis (enum huruf kapital: `LUNAS`, `BELUM_LUNAS`, `ANGKUT`, `KEMASAN`, `UPAH`, `LAINNYA`).
2. Format error seragam: `{ "message": "...", "code": "OPSIONAL", "errors": { "field": "pesan" } }`.
3. Gunakan `camelCase` pada JSON API (`noHp`, `hargaBeli`, `hargaJual`, `petaniId`, `pelangganId`, `produkId`, `statusBayar`, `fotoNota`, `petaniNama`, `pelangganNama`, `produkNama`) dan `snake_case` pada kolom PostgreSQL (`no_hp`, `harga_beli`, `harga_jual`, `petani_id`, `pelanggan_id`, `produk_id`, `status_bayar`, `foto_nota`).
4. Jangan ubah schema atau menambah fitur di luar SRS (tidak ada role Staf, tidak ada upload file Multer).
5. Jangan pernah menaruh kredensial/API key di kode.
6. Bagi perubahan menjadi commit kecil bertahap sesuai saran di file tahap (jangan 1 commit besar).
