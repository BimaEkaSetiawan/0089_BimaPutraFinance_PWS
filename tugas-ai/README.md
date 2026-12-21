# Panduan Eksekusi di Antigravity — 3 Tahap (21–27 Desember 2026)

Folder ini dirancang khusus untuk dikerjakan secara bertahap di editor AI **Antigravity** agar seluruh Backend REST API **UD. Bima Putra (PWS 2026)** selesai minggu ini (sebelum ujian minggu depan), tetap sesuai **SRS**, meniru arsitektur **contoh asdos (`ardywin/example_final_project`)**, dan menghasilkan **30 commit bertahap** (melebihi batas minimal 25 commit).

## Cara Memakai di Antigravity

1. Ekstrak folder `0089_BimaPutraFinance_PWS/` ini sebagai workspace root di Antigravity, lalu inisialisasi Git (`git init`) dan hubungkan ke repo GitHub kosong bernama **`0089_BimaPutraFinance_PWS`**.
2. File **`AGENTS.md`** di root otomatis menjadi pagar aturan untuk AI. Setiap membuka sesi chat baru, tetap lampirkan / tempel:
   - `tugas-ai/00_KONTEKS_PROJECT_PWS.md`
   - `tugas-ai/01_KONTRAK_API.md`
3. Kerjakan **SATU tahap per sesi** sesuai urutan di bawah (jangan sekaligus dalam 1 prompt raksasa):

| Tahap | Jadwal Minggu Ini | Berkas Tugas | Fokus Utama | Target Commit |
|---|---|---|---|---|
| **Tahap 1** | Sen–Sel (21–22 Des 2026) | `tahap-1/T1_setup_db_auth_master.md` | Setup Express/Sequelize/Supabase SSL, 7 model inti, Auth JWT + `bcrypt`, CRUDS Master (`petani`, `pelanggan`, `produk`) | **11 commit** |
| **Tahap 2** | Rab–Kam (23–24 Des 2026) | `tahap-2/T2_transaksi_stok_laporan_swagger.md` | CRUDS `pembelian` & `penjualan` (cek 422), `GET /api/stok`, CRUD `pengeluaran`, Laporan HPP + CSV data, Swagger UI (`/api-docs`), `tests/swagger.test.js`, deploy awal Vercel | **10 commit** |
| **Tahap 3** | Jum–Min (25–27 Des 2026) | `tahap-3/T3_chatbot_ui_deploy_uji.md` | **[Bonus 5%–7%]** Model `chat_messages` + Chatbot hybrid (`/api/chat`) + UI web `/chatbot`, update `openapi.json`, finalisasi Vercel, uji regresi, G-Docs ERD/Use Case, update README & latihan wawancara | **9 commit** |

**Total target commit:** **30 commit bertahap** (minimal wajib PWS: **25 commit**).

## Aturan Wajib Saat Bekerja dengan AI
- **Periksa & pahami sebelum commit!** Wawancara teknis berbobot **23%** — selalu jalankan bagian *"Pertanyaan Pemahaman"* di akhir setiap tahap.
- **Jangan gabungkan jadi 1 commit besar:** minta Antigravity melakukan commit kecil per fitur/endpoint sesuai daftar saran commit di setiap file tahap.
- **Uji dulu di lokal & Supabase** sebelum lanjut ke tahap berikutnya; setelah Tahap 2 langsung deploy ke Vercel agar tidak menumpuk di hari terakhir.
- **Jangan commit `.env`** — cek `git status` sebelum setiap commit.
