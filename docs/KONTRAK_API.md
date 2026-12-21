# Kontrak API — Backend REST API UD. Bima Putra (PWS 2026)

Dokumen ini menjadi acuan tunggal antara SRS Backend (`docs/SRS_Backend_Sistem_Pencatatan_Keuangan_UD_Bima_Putra_PWS_v1.0.docx`), spesifikasi Swagger (`docs/openapi.json`), dan implementasi Express.js.

- **Base URL:** `{BASE_URL}/api` (lokal: `http://localhost:3000/api`, produksi: `https://<nama-app>.vercel.app/api`).
- **Format:** JSON (`Content-Type: application/json`), UTF-8.
- **Autentikasi:** Semua endpoint selain `/api/health`, `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api-docs`, dan aset statis `/chatbot` wajib membawa header `Authorization: Bearer <accessToken>`. Tanpa token valid, server membalas `401`.
- **Konvensi tipe data:**
  - Tanggal: string `yyyy-MM-dd` (default zona waktu `Asia/Jakarta` / WIB).
  - Jumlah (kg): angka desimal (`number`).
  - Harga, nominal, total, HPP, laba: bilangan bulat Rupiah (`integer`).
  - `total` selalu dihitung di server (`Math.round(jumlah * harga)`). Abaikan `total` yang dikirim client.
- **Enum (HURUF KAPITAL):**
  - `statusBayar`: `"LUNAS"` | `"BELUM_LUNAS"`
  - `kategori`: `"ANGKUT"` | `"KEMASAN"` | `"UPAH"` | `"LAINNYA"`
  - `jenis` (pada `/laporan/transaksi`): `"PEMBELIAN"` | `"PENJUALAN"` | `"PENGELUARAN"`
  - `sender` / `source` (pada `chat_messages`): `"USER"` | `"BOT"` dan `"USER_INPUT"` | `"LLM"` | `"FALLBACK_DB"`

## Format Error Seragam

```json
{
  "message": "Pesan jelas untuk pengguna",
  "code": "KODE_OPSIONAL",
  "errors": {
    "namaField": "pesan validasi spesifik"
  }
}
```

| Status | Arti |
|---|---|
| `200` | GET, PUT, login, refresh, chat berhasil |
| `201` | Resource baru berhasil dibuat |
| `204` | DELETE berhasil (tanpa body) |
| `400` | Validasi input gagal (`errors`), tanggal tidak valid, atau pesan chat kosong |
| `401` | Token tidak ada, salah, kedaluwarsa, atau kredensial login salah |
| `403` | Registrasi ditolak karena akun Owner sudah ada, atau role tidak sesuai |
| `404` | Data atau rute tidak ditemukan |
| `409` | Konflik: email/nama produk duplikat, atau data master masih dipakai transaksi |
| `422` | Aturan stok ditolak (`STOK_KURANG` atau `STOK_NEGATIF`) |
| `500` | Error server tak terduga (tanpa stack trace di produksi) |

## 1. Health & Halaman Info

| Metode | Path | Auth | Respons |
|---|---|---|---|
| `GET` | `/` | Publik | Halaman/JSON info singkat API dengan tautan ke `/api-docs` dan `/chatbot` |
| `GET` | `/api/health` | Publik | `200 { "status": "ok", "database": "connected", "timestamp": "..." }` (atau `503` jika DB gagal) |

## 2. Autentikasi (`/api/auth`)

| Metode | Path | Body | Respons |
|---|---|---|---|
| `POST` | `/auth/register` | `{ nama, email, password }` | `201 { user }`; `403` bila akun Owner sudah ada; `409` bila email duplikat |
| `POST` | `/auth/login` | `{ email, password }` | `200 { accessToken, refreshToken, user }` |
| `POST` | `/auth/refresh` | `{ refreshToken }` | `200 { accessToken, refreshToken }` |
| `GET` | `/auth/me` | — (Bearer) | `200 { user }` |

`user` = `{ id, nama, email, role }` (tidak boleh menyertakan `password_hash`).

## 3. Data Master (CRUDS)

Pola sama untuk `/petani`, `/pelanggan`, dan `/produk`:

| Metode | Path | Keterangan |
|---|---|---|
| `GET` | `/{resource}?search=` | Daftar (opsional `search` case-insensitive `Op.iLike`) |
| `GET` | `/{resource}/{id}` | Detail (`200` atau `404`) |
| `POST` | `/{resource}` | Tambah data baru (`201`) |
| `PUT` | `/{resource}/{id}` | Ubah data (`200` atau `404`) |
| `DELETE` | `/{resource}/{id}` | Hapus (`204`; `409` bila masih dipakai transaksi) |

Struktur respons:
- **Petani:** `{ id, nama, alamat, noHp, catatan }` (`noHp` opsional, numerik 10–15 digit)
- **Pelanggan:** `{ id, nama, lokasi, kontak, jenis }` (`search` mencocokkan `nama` atau `lokasi`)
- **Produk:** `{ id, nama, satuan, hargaBeli, hargaJual, stok }` (`stok` dihitung dinamis, read-only; `nama` unik `409`)

## 4. Transaksi (CRUDS)

Pola sama untuk `/pembelian` dan `/penjualan` (`GET` daftar + `?search=`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}`):

- **Pembelian:** `{ id, tanggal, petaniId, petaniNama, produkId, produkNama, jumlah, harga, total, statusBayar, fotoNota }`
- **Penjualan:** `{ id, tanggal, pelangganId, pelangganNama, produkId, produkNama, jumlah, harga, total, statusBayar, fotoNota }`
- **Body POST/PUT:** tanpa `id`, `...Nama`, dan `total`. `fotoNota` berupa string nama file opsional atau `null`.
- **Aturan stok (transaksi DB Sequelize, tanpa stok negatif):**
  - Penjualan (`POST`/`PUT`) melebihi stok tersedia → `422`:
    ```json
    { "code": "STOK_KURANG", "message": "Stok tidak cukup, tersedia 500 kg", "tersedia": 500.0 }
    ```
    Saat `PUT` dengan `produkId` sama, `tersedia = stokSaatIni + jumlahPenjualanLama`.
  - Pembelian (`PUT`/`DELETE`) yang membuat stok suatu grade `< 0` → `422`:
    ```json
    { "code": "STOK_NEGATIF", "message": "Stok grade ini hanya tersisa 200 kg, sudah terpakai untuk penjualan" }
    ```

## 5. Stok & Pengeluaran

- **`GET /stok`** → `200`:
  ```json
  { "total": 1200.0, "items": [{ "produkId": 1, "nama": "Super", "stok": 1200.0 }] }
  ```
- **`/pengeluaran`** (`GET`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}`):
  - `{ id, tanggal, kategori, nominal, keterangan }` (`nominal > 0`, `kategori` enum kapital).

## 6. Laporan Laba Rugi (HPP Rata-Rata) & Data CSV

- **`GET /laporan?mulai=yyyy-MM-dd&akhir=yyyy-MM-dd`** (default bulan berjalan WIB; `akhir < mulai` → `400`):
  ```json
  {
    "periode": { "mulai": "2026-12-01", "akhir": "2026-12-31" },
    "penjualan": 6000000,
    "hpp": 4800000,
    "labaKotor": 1200000,
    "pengeluaranTotal": 500000,
    "pengeluaranPerKategori": [{ "kategori": "ANGKUT", "total": 500000 }],
    "labaBersih": 700000,
    "stokAkhir": [{ "produkId": 1, "nama": "Super", "stok": 400 }],
    "piutang": 0,
    "utang": 0,
    "catatan": null
  }
  ```
- **`GET /laporan/transaksi?mulai=yyyy-MM-dd&akhir=yyyy-MM-dd`**:
  ```json
  [
    {
      "tanggal": "2026-12-10",
      "jenis": "PEMBELIAN",
      "pihak": "Pak Budi",
      "produk": "Super",
      "jumlah": 1000,
      "harga": 8000,
      "total": 8000000,
      "statusBayar": "LUNAS"
    }
  ]
  ```
  Untuk `PENGELUARAN`: `pihak` = kategori, `produk` = `""`, `jumlah` = `0`, `harga` = `0`, `statusBayar` = `"LUNAS"`.

## 7. Bonus PWS (5%–7%): Chatbot Keuangan

| Metode | Path | Auth | Keterangan |
|---|---|---|---|
| `POST` | `/chat` | Bearer | Body `{ "message": "..." }` (max 500 char). Respons `200 { "reply": "...", "source": "LLM" | "FALLBACK_DB", "createdAt": "..." }` |
| `GET` | `/chat/history` | Bearer | Respons `200` array riwayat chat milik user (`{ id, sender, message, source, createdAt }`) |
| `DELETE` | `/chat/history` | Bearer | Menghapus riwayat chat milik user (`204`) |

Tampilan web statis chatbot disajikan pada `GET /chatbot` (di luar prefix `/api`).
