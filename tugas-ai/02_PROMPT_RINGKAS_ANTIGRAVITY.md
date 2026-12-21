# Prompt Siap Copy-Paste untuk Antigravity

Gunakan prompt pendek ini di jendela agent Antigravity supaya lebih hemat & fokus:

## Tahap 1 (Sen–Sel, 21–22 Des 2026)
> Baca `AGENTS.md`, `tugas-ai/00_KONTEKS_PROJECT_PWS.md`, `tugas-ai/01_KONTRAK_API.md`, `database/schema.sql`, dan kerjakan `tugas-ai/tahap-1/T1_setup_db_auth_master.md` secara berurutan. Pastikan menjalankan perintah install paket, buat semua file Tahap 1, verifikasi `/api/health`, auth JWT, dan CRUDS master (`petani`, `pelanggan`, `produk`). Jangan lupa pisahkan menjadi 11 commit kecil bertahap sesuai bagian Saran Commit (atau minta konfirmasi sebelum setiap commit).

## Tahap 2 (Rab–Kam, 23–24 Des 2026)
> Lanjutkan proyek sesuai `AGENTS.md` dan `tugas-ai/01_KONTRAK_API.md`. Kerjakan `tugas-ai/tahap-2/T2_transaksi_stok_laporan_swagger.md` sampai selesai: CRUDS pembelian & penjualan (cek 422 dengan DB transaction), `GET /api/stok`, CRUD pengeluaran, laporan laba rugi HPP rata-rata + `/laporan/transaksi`, Swagger UI `/api-docs` ramah Vercel, dan `tests/swagger.test.js`. Uji contoh hitung manual SRS (1.000 kg @ 8.000, jual 600 kg @ 10.000, angkut 500.000 -> labaBersih 700.000). Pisahkan menjadi 10 commit kecil bertahap.

## Tahap 3 (Jum–Min, 25–27 Des 2026)
> Selesaikan tahap akhir sesuai `AGENTS.md` dan `tugas-ai/tahap-3/T3_chatbot_ui_deploy_uji.md`: tambahkan tabel/model `chat_messages`, buat chatbot hybrid (`POST /api/chat`, `GET/DELETE /api/chat/history`) dengan konteks data DB real-time + opsional Gemini API + fallback rule-based lokal, buat UI web statis bersih di `public/chatbot/` (`/chatbot`), perbarui `docs/openapi.json` & `README.md`, pastikan `vercel.json` dan semua rute berjalan online, lalu pisahkan menjadi 9 commit kecil bertahap.

## Prompt Latihan Wawancara Teknis (Wajib Sebelum Presentasi!)
> Jelaskan alur kerja kode yang baru dibuat untuk persiapan wawancara teknis PWS (bobot 23%): pemisahan MVC, alur JWT access+refresh & bcrypt, relasi Sequelize, transaksi pencegahan stok negatif 422, rumus HPP rata-rata dengan contoh angka, kenapa Swagger memakai `openapi.json` statis di Vercel, dan bagaimana fallback chatbot bekerja.
