# Tahap 2: Transaksi Pembelian & Penjualan, Stok, Pengeluaran, Laporan HPP, Swagger & Deploy Awal Vercel

**Target jadwal:** Hari 3–4 (Rabu–Kamis, 23–24 Desember 2026)  
**Target commit:** **10 commit bertahap**  
**Kebutuhan SRS:** `REQ-BLI-01` s.d. `08`, `REQ-JUAL-01` s.d. `08`, `REQ-STK-01` s.d. `04`, `REQ-KLR-01` s.d. `06`, `REQ-LAP-01` s.d. `08`, `REQ-DOC-01` s.d. `05`

---

## Instruksi Pengerjaan untuk Antigravity

### Bagian A — CRUDS Pembelian (`controller/pembelianController.js`)
Semua rute di bawah `authMiddleware` & `requireRole('Owner')`.
1. `GET /api/pembelian?search=`: `include` `petani` & `produk`, filter `search` pada `petani.nama` atau `produk.nama` (`Op.iLike`), urut `tanggal DESC, id DESC`. Format JSON persis `01_KONTRAK_API.md` (`petaniId`, `petaniNama`, `produkId`, `produkNama`, `jumlah` number, `harga` int, `total` int, `statusBayar`, `fotoNota`).
2. `GET /api/pembelian/:id`: detail (`200` atau `404`).
3. `POST /api/pembelian`: validasi `petaniId` & `produkId` ada di DB, `tanggal` valid `yyyy-MM-dd` (default hari ini WIB), `jumlah > 0`, `harga >= 0`, `statusBayar` hanya `'LUNAS'` atau `'BELUM_LUNAS'`, `fotoNota` opsional string/null. Hitung `total = Math.round(jumlah * harga)` di server. Balas `201`.
4. `PUT /api/pembelian/:id`: jalankan di dalam **`sequelize.transaction()`**!
   - Cek stok hasil simulasi pada produk lama (dan produk baru jika `produkId` berubah).
   - Bila perubahan menyebabkan stok suatu grade `< 0` → `rollback()` dan balas **`422`**:
     ```json
     { "code": "STOK_NEGATIF", "message": "Stok grade ini hanya tersisa X kg, sudah terpakai untuk penjualan" }
     ```
   - Jika aman → update, hitung ulang `total` server-side, `commit()`, balas `200`.
5. `DELETE /api/pembelian/:id`: di dalam `sequelize.transaction()`, cek apakah `stokSaatIni - jumlahPembelianIni < 0` → bila ya, `rollback()` & balas `422 STOK_NEGATIF`; bila aman, hapus & `commit()`, balas `204`.

### Bagian B — CRUDS Penjualan & Stok (`controller/penjualanController.js`, `controller/stokController.js`)
1. `GET /api/penjualan?search=` dan `GET /api/penjualan/:id`: `include` `pelanggan` & `produk`, filter `search` pada `pelanggan.nama` atau `produk.nama`, urut `tanggal DESC, id DESC`.
2. `POST /api/penjualan`: di dalam `sequelize.transaction()`, validasi input sama seperti pembelian. Hitung `tersedia = getStockByProdukId(produkId, transaction)`. Jika `jumlah > tersedia` → `rollback()` & balas **`422`**:
   ```json
   { "code": "STOK_KURANG", "message": "Stok tidak cukup, tersedia X kg", "tersedia": X }
   ```
   Hitung `total = Math.round(jumlah * harga)` di server, simpan, `commit()`, balas `201`.
3. `PUT /api/penjualan/:id`: di dalam `sequelize.transaction()`, hitung `tersedia`:
   - Jika `produkId` baru **sama** dengan penjualan lama: `tersedia = stokSaatIni + jumlahPenjualanLama`.
   - Jika ganti `produkId`: `tersedia = stokSaatIniProdukBaru`.
   Jika `jumlahBaru > tersedia` → `rollback()` & balas `422 STOK_KURANG` dengan nilai `tersedia`. Jika aman → update, `commit()`, balas `200`.
4. `DELETE /api/penjualan/:id`: hapus penjualan (`204` atau `404`; selalu aman karena stok bertambah kembali).
5. `GET /api/stok` (`stokController.js`): kembalikan `{ total, items: [{ produkId, nama, stok }] }`.

### Bagian C — CRUD Pengeluaran Operasional (`controller/pengeluaranController.js`)
- `GET /api/pengeluaran` (urut `tanggal DESC, id DESC`), `GET /:id`, `POST /` (201), `PUT /:id` (200), `DELETE /:id` (204).
- Validasi: `tanggal` valid (default hari ini WIB), `kategori` wajib `'ANGKUT' | 'KEMASAN' | 'UPAH' | 'LAINNYA'`, `nominal > 0`, `keterangan` opsional.

### Bagian D — Laporan Laba Rugi (HPP Rata-Rata) & Transaksi CSV (`controller/laporanController.js`)
1. Validasi query `mulai` dan `akhir` (`yyyy-MM-dd`; default awal & akhir bulan berjalan WIB). Jika `akhir < mulai` → `400`.
2. **`GET /api/laporan?mulai=&akhir=`**:
   - `penjualan`: `SUM(total)` penjualan dalam `[mulai..akhir]`.
   - **HPP rata-rata per grade terjual:** untuk tiap produk yang terjual pada `[mulai..akhir]`:
     - `hargaBeliRata2 = SUM(pembelian.total s.d. akhir) / SUM(pembelian.jumlah s.d. akhir)`.
     - Bila belum pernah dibeli (`qty = 0`), HPP grade = `0` dan isi teks penjelasan di `catatan`.
     - `hpp = Math.round(SUM(kg_terjual_periode * hargaBeliRata2))`.
   - `labaKotor = penjualan - hpp`.
   - `pengeluaranTotal` dan `pengeluaranPerKategori` dalam `[mulai..akhir]`.
   - `labaBersih = labaKotor - pengeluaranTotal`.
   - `stokAkhir`: stok tiap produk dihitung s.d. `tanggal <= akhir`.
   - `piutang`: `SUM(penjualan.total)` berstatus `'BELUM_LUNAS'` s.d. `tanggal <= akhir`.
   - `utang`: `SUM(pembelian.total)` berstatus `'BELUM_LUNAS'` s.d. `tanggal <= akhir`.
   - Sertakan `periode: { mulai, akhir }` dan `catatan` (`null` jika tidak ada catatan).
3. **`GET /api/laporan/transaksi?mulai=&akhir=`**: gabungkan `pembelian`, `penjualan`, dan `pengeluaran` dalam `[mulai..akhir]`, urut `tanggal ASC`. Untuk pengeluaran: `pihak = kategori`, `produk = ''`, `jumlah = 0`, `harga = 0`, `statusBayar = 'LUNAS'`.

### Bagian E — Swagger UI Ramah Vercel & Pengujian (`docs/swagger.js`, `tests/swagger.test.js`)
1. Buat **`docs/swagger.js`** yang membaca `docs/openapi.json` statis dan memasang `swagger-ui-express` di `/api-docs`.
   - **Penting untuk Vercel Serverless:** sertakan opsi CDN `customCssUrl` dan `customJs` (dari `cdnjs` / `unpkg` sesuai versi `swagger-ui-dist` yang terinstal di `node_modules`) supaya `/api-docs` di Vercel **tidak layar putih / 404 CSS & JS**!
   - Daftarkan juga route `/api-docs.json` yang mengembalikan raw `docs/openapi.json`.
2. Buat **`tests/swagger.test.js`** memakai modul bawaan Node (`assert`, `fs`, `path`) agar langsung jalan dengan `npm test`:
   - Cek `docs/openapi.json` valid JSON OpenAPI 3.0.
   - Cek skema keamanan `BearerAuth` ada.
   - Cek semua path inti (`/health`, `/auth/register`, `/auth/login`, `/auth/refresh`, `/petani`, `/pelanggan`, `/produk`, `/pembelian`, `/penjualan`, `/stok`, `/pengeluaran`, `/laporan`, `/laporan/transaksi`) terdokumentasi.
3. Periksa `routes/api.js` dan pastikan semua path di `docs/openapi.json` cocok persis.

### Bagian F — Uji Kasus Hitungan Manual SRS & Deploy Awal Vercel
1. Jalankan pengujian skenario SRS (hapus data uji sesudahnya atau gunakan grade uji):
   - Beli **1.000 kg @ Rp 8.000** (total `8000000`).
   - Coba jual **1.200 kg** → wajib ditolak **`422 STOK_KURANG`** dengan `tersedia: 1000`.
   - Jual **600 kg @ Rp 10.000** (total `6000000`).
   - Tambah pengeluaran **`ANGKUT` Rp 500.000**.
   - Panggil `GET /api/laporan`: pastikan **`penjualan = 6000000`**, **`hpp = 4800000`**, **`labaKotor = 1200000`**, **`pengeluaranTotal = 500000`**, **`labaBersih = 700000`**, **`stokAkhir = 400`**.
   - Coba hapus pembelian 1.000 kg tadi → wajib ditolak **`422 STOK_NEGATIF`**.
2. Push ke GitHub & hubungkan ke **Vercel** (set seluruh env dari `.env` ke Vercel Project Settings → Environment Variables, kecuali `PORT`), deploy tahap awal, lalu buka `https://<url>.vercel.app/api-docs` dan pastikan normal!

## Saran 10 Commit Bertahap (Tahap 2)
1. `feat: tambah endpoint GET dan POST transaksi pembelian dengan hitung total server`
2. `feat: tambah PUT dan DELETE pembelian dengan DB transaction proteksi 422 STOK_NEGATIF`
3. `feat: tambah endpoint GET dan POST transaksi penjualan dengan cek stok 422 STOK_KURANG`
4. `feat: tambah PUT dan DELETE penjualan serta hitung ulang stok tersedia`
5. `feat: tambah endpoint GET /api/stok untuk ringkasan stok per grade`
6. `feat: tambah CRUD pengeluaran operasional (/api/pengeluaran)`
7. `feat: tambah endpoint GET /api/laporan dengan rumus HPP rata-rata, piutang, dan utang`
8. `feat: tambah endpoint GET /api/laporan/transaksi untuk kebutuhan ekspor CSV`
9. `docs: tambah konfigurasi swagger.js ramah Vercel dan sinkronisasi docs/openapi.json`
10. `test: tambah pengujian validasi OpenAPI di tests/swagger.test.js`

## Pertanyaan Pemahaman (Wajib Dijawab di Akhir Tahap 2)
*"Jelaskan rumus HPP rata-rata dengan contoh 1.000 kg / 600 kg, kenapa saat PUT penjualan pada produk sama jumlah lama harus ditambahkan kembali, dan kenapa Swagger di Vercel butuh CDN asset atau file statis openapi.json."*
