# Backend REST API — Sistem Pencatatan Keuangan pada UD. Bima Putra (PWS 2026)

**Penulis:** Bima Eka Setiawan (NIM 20240140089)  
**Repositori:** `0089_BimaPutraFinance_PWS`  
**Link Deployment Vercel:** _(isi setelah deploy)_  
**Swagger UI Online:** `https://<url-vercel>/api-docs`  
**Web Chatbot UI (Bonus 5%–7%):** `https://<url-vercel>/chatbot`  
**ERD (Google Docs):** _(isi link G-Docs)_  
**Use Case Diagram (Google Docs):** _(isi link G-Docs)_  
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
| Dokumentasi API | Swagger UI (`/api-docs`) dari berkas statis `docs/openapi.json` |
| Deployment | Vercel Serverless (`vercel.json`) |
| Bonus Chatbot | Endpoint `/api/chat` hybrid (konteks DB real-time + opsional Gemini API / fallback DB lokal) + UI statis `/chatbot` |

## 3. Status Fitur & Endpoint

| No | Kelompok Fitur | Status |
|---|---|---|
| 1 | Setup Express, Sequelize, Supabase SSL & `/api/health` | ⬜ |
| 2 | Autentikasi JWT (`register`, `login`, `refresh`, `me`) | ⬜ |
| 3 | CRUDS Petani (`/api/petani`) | ⬜ |
| 4 | CRUDS Pelanggan / Pasar (`/api/pelanggan`) | ⬜ |
| 5 | CRUDS Produk / Grade + stok dinamis (`/api/produk`) | ⬜ |
| 6 | CRUDS Pembelian + proteksi `422 STOK_NEGATIF` (`/api/pembelian`) | ⬜ |
| 7 | CRUDS Penjualan + validasi `422 STOK_KURANG` (`/api/penjualan`) | ⬜ |
| 8 | Stok Otomatis per Grade (`/api/stok`) | ⬜ |
| 9 | CRUD Pengeluaran Operasional (`/api/pengeluaran`) | ⬜ |
| 10 | Laporan Laba Rugi HPP Rata-Rata & Data CSV (`/api/laporan`, `/api/laporan/transaksi`) | ⬜ |
| 11 | Swagger UI (`/api-docs`), `tests/swagger.test.js` & Deploy Vercel | ⬜ |
| 12 | **[Bonus 5%–7%]** Chatbot Keuangan (`/api/chat`) & UI Web (`/chatbot`) | ⬜ |

Keterangan: ⬜ belum dikerjakan · 🟨 sedang dikerjakan · ✅ selesai.

## 4. Progress Pengerjaan 3 Tahap (21–27 Desember 2026)

### Tahap 1 — Fondasi, Auth JWT & CRUDS Data Master (Sen–Sel, 21–22 Des 2026)
- Target: 11 commit bertahap (`tugas-ai/tahap-1/T1_setup_db_auth_master.md`).
- Log commit: _(isi hash & ringkasan setelah selesai)_

### Tahap 2 — Transaksi, Stok, Laporan HPP, Swagger & Deploy Awal (Rab–Kam, 23–24 Des 2026)
- Target: 10 commit bertahap (`tugas-ai/tahap-2/T2_transaksi_stok_laporan_swagger.md`).
- Log commit: _(isi hash & ringkasan setelah selesai)_

### Tahap 3 — Bonus Chatbot, Web UI, Uji Regresi & Finalisasi (Jum–Min, 25–27 Des 2026)
- Target: 9 commit bertahap (`tugas-ai/tahap-3/T3_chatbot_ui_deploy_uji.md`).
- Log commit: _(isi hash & ringkasan setelah selesai)_

## 5. Cara Menjalankan Secara Lokal

1. Pastikan Node.js LTS sudah terpasang.
2. Buat project PostgreSQL di **Supabase**, buka **SQL Editor**, lalu jalankan isi `database/schema.sql`.
3. Salin `.env.example` menjadi `.env`, isi `DATABASE_URL` (Session/Transaction Pooler Supabase), `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (dan opsional `GEMINI_API_KEY`).
4. Pasang dependensi:
   ```bash
   npm install express sequelize pg pg-hstore dotenv bcrypt jsonwebtoken cors swagger-ui-express
   npm install -D nodemon sequelize-cli
   ```
5. Jalankan server lokal:
   ```bash
   npm run dev
   ```
6. Buka:
   - Info API: `http://localhost:3000/`
   - Swagger UI: `http://localhost:3000/api-docs`
   - Web Chatbot UI (setelah Tahap 3): `http://localhost:3000/chatbot`
   - Jalankan tes OpenAPI: `npm test`

## 6. Penggunaan AI

Proyek ini dikembangkan dengan bantuan asisten AI di editor **Antigravity** berdasarkan berkas spesifikasi dan pagar pembatas di `AGENTS.md`, `docs/SRS_Backend_Sistem_Pencatatan_Keuangan_UD_Bima_Putra_PWS_v1.0.docx`, dan `tugas-ai/`. Seluruh kode ditinjau, diuji, dan dipahami sebelum di-commit dan dipresentasikan.
