# Checklist Pengumpulan & Latihan Wawancara Teknis (PWS 2026)

## A. Checklist Pengumpulan Akhir
- [ ] Nama repositori GitHub persis: **`0089_BimaPutraFinance_PWS`**
- [ ] Total commit bertahap **minimal 25 commit** (target rencana: **30 commit** dari Tahap 1–3)
- [ ] `README.md` sudah diperbarui (status endpoint ✅, link Vercel, link G-Docs, log commit 3 tahap)
- [ ] File `.env` **tidak** pernah ter-commit ke GitHub (cek tab Code di GitHub)
- [ ] Link **Vercel** aktif:
  - [ ] `GET /` menampilkan info API
  - [ ] `GET /api/health` mengembalikan `200` + database `connected`
  - [ ] `GET /api-docs` membuka Swagger UI normal (tidak layar putih!) dan bisa `Authorize` Bearer Token
  - [ ] `GET /chatbot` membuka tampilan web chatbot & berhasil menjawab pertanyaan stok/laba/piutang
- [ ] Link **Google Docs ERD** (upload `docs/erd/erd_main.png` + `erd_pendukung.png` + tabel relasi; set akses *Anyone with the link can view*)
- [ ] Link **Google Docs Use Case Diagram** (upload `docs/erd/use_case_pws.png` + tabel pemetaan `UC-01` s.d. `UC-11`; set akses view)

## B. Persiapan Demo (15–30 Menit)
1. Siapkan 1 akun Owner yang sudah terdaftar & beberapa data sampel realistis (2 petani, 2 pasar, pembelian 1.000 kg @ Rp 8.000, penjualan 600 kg @ Rp 10.000, pengeluaran Angkut Rp 500.000).
2. Urutan demo yang enak:
   - Buka `README.md` GitHub (tunjukkan commit bertahap & progress).
   - Buka `/api-docs` → Login di `/auth/login` → salin `accessToken` → klik **Authorize**.
   - Demo **CRUDS + Search** (mis. `/api/petani?search=...`, `/api/produk`).
   - Demo **Validasi Bisnis** (`POST /api/penjualan` melebihi stok → `422 STOK_KURANG`; `DELETE` petani terpakai → `409`).
   - Demo **Laporan Laba Rugi** (`GET /api/laporan`: penjualan `6000000`, hpp `4800000`, labaKotor `1200000`, pengeluaranTotal `500000`, labaBersih `700000`, stokAkhir `400`).
   - Demo **Bonus Chatbot** di `/chatbot` → klik quick prompt *"Berapa stok sekarang?"* & *"Ringkasan laba bulan ini?"* → tunjukkan label sumber (`LLM` / `FALLBACK_DB`) dan riwayat tetap ada saat halaman di-refresh.

## C. Prediksi Pertanyaan Wawancara Teknis (Bobot 23%!)
Latih jawaban dengan bahasa Anda sendiri sebelum ujian:
1. **Kenapa memisahkan `routes`, `middleware`, `controller`, dan `models`?**
   - Supaya tanggung jawab tiap lapis jelas (*separation of concerns*): route hanya mendaftarkan URL, middleware mengurus autentikasi/error lintas endpoint, controller berisi logika bisnis & validasi, model mengelola skema/relasi DB lewat Sequelize.
2. **Apa bedanya Access Token dan Refresh Token JWT, serta kenapa secret-nya dipisah?**
   - Access token berumur pendek (15 menit) untuk membatasi risiko jika bocor; refresh token (7 hari) hanya dipakai di `/auth/refresh` untuk meminta access token baru. Memisahkan secret memastikan refresh token tidak bisa dipakai sebagai access token di endpoint data.
3. **Kenapa password di-hash pakai `bcrypt`, bukan dienkripsi biasa atau disimpan plaintext?**
   - `bcrypt` adalah fungsi hash satu arah (*one-way*) dengan salt otomatis dan sengaja lambat untuk menahan serangan *brute force*.
4. **Kenapa tidak ada kolom `stok` di tabel `produk`?**
   - Mencegah inkonsistensi data saat transaksi ditambah/diubah/dihapus. Dengan rumus dinamis `SUM(pembelian.jumlah) - SUM(penjualan.jumlah)`, stok selalu mencerminkan fakta transaksi terbaru (*single source of truth*).
5. **Bagaimana mencegah stok negatif saat `PUT /api/pembelian/:id` atau `PUT /api/penjualan/:id`?**
   - Dibungkus dalam transaksi database Sequelize (`sequelize.transaction()`). Pada `PUT /penjualan/:id` produk sama, stok tersedia = `stokSaatIni + jumlahPenjualanLama`. Pada `PUT/DELETE /pembelian/:id`, cek stok hasil simulasi; jika `< 0`, lakukan `rollback()` dan kirim `422 STOK_NEGATIF`.
6. **Jelaskan rumus HPP rata-rata dengan contoh angka!**
   - Beli 1.000 kg total Rp 8.000.000 → rata-rata Rp 8.000/kg. Jual 600 kg @ Rp 10.000 (omzet Rp 6.000.000). HPP = `600 × 8.000 = Rp 4.800.000`. Laba kotor = `6.000.000 − 4.800.000 = Rp 1.200.000`. Sisa 400 kg tetap menjadi stok gudang (aset), **bukan kerugian**. Setelah dikurangi pengeluaran Angkut Rp 500.000, laba bersih = Rp 700.000.
7. **Kenapa Swagger memakai file statis `docs/openapi.json` (bukan komentar JSDoc)?**
   - Saat di-deploy ke lingkungan serverless seperti Vercel, pemindaian file JSDoc sering gagal menemukan path file atau melambat; file JSON statis lebih ringan, pasti terbaca, dan sesuai pola contoh asdos.
8. **Bagaimana cara kerja chatbot hybrid dan keamanannya?**
   - Endpoint `POST /api/chat` (wajib Bearer JWT) mengambil ringkasan real-time dari Supabase, lalu memanggil LLM API (jika `GEMINI_API_KEY` ada di env). Jika API key kosong/timeout/limit, otomatis fallback ke responder rule-based berbasis data DB. Riwayat disimpan di `chat_messages` dan ditampilkan di `/chatbot` memakai `textContent` untuk mencegah XSS.
