# Tahap 3: [Bonus 5%–7%] Chatbot Keuangan Hybrid, UI Web `/chatbot`, Finalisasi Vercel & Wawancara

**Target jadwal:** Hari 5–7 (Jumat–Minggu, 25–27 Desember 2026)  
**Target commit:** **9 commit bertahap**  
**Kebutuhan SRS:** `REQ-CHAT-01` s.d. `06` + Uji regresi penuh & persiapan pengumpulan

---

## Instruksi Pengerjaan untuk Antigravity

### Bagian A — Model `ChatMessage` & Konteks Keuangan Real-Time
1. Buat **`models/chatMessage.js`** (`chat_messages`):
   - `id`, `user_id`, `sender` (`'USER' | 'BOT'`), `message` (`TEXT`), `source` (`'USER_INPUT' | 'LLM' | 'FALLBACK_DB'`), `created_at` (`timestamps: false` atau kelola `created_at` default `NOW`).
   - Daftarkan asosiasi di `models/index.js`: `User.hasMany(ChatMessage, { foreignKey: 'user_id', onDelete: 'CASCADE' })` dan `ChatMessage.belongsTo(User, { foreignKey: 'user_id' })`.
2. Buat helper ringkasan bisnis **`utils/financeContext.js`**:
   - Re-use helper stok & laporan bulan berjalan (WIB) untuk merakit objek ringkas: stok per grade & total, omzet penjualan bulan ini, HPP, laba kotor, pengeluaran per kategori, laba bersih, piutang, utang, jumlah petani & pelanggan.

### Bagian B — Controller Chatbot Hybrid (`controller/chatController.js`)
Semua rute `/api/chat*` dilindungi `authMiddleware` & `requireRole('Owner')`.
1. **`POST /api/chat`**:
   - Validasi `message` wajib string non-kosong, trim, maksimal **500 karakter** (`400` bila gagal).
   - Simpan pesan pengguna ke `chat_messages` (`sender: 'USER'`, `source: 'USER_INPUT'`).
   - Ambil konteks keuangan real-time dari `utils/financeContext.js`.
   - **Mode Hybrid:**
     - **Opsi 1 (LLM eksternal):** Jika `process.env.GEMINI_API_KEY` terisi, panggil endpoint REST Gemini (`generateContent`) menggunakan `fetch` bawaan Node.js dengan `AbortSignal.timeout(8000)`, system prompt ketat berbahasa Indonesia (*"Kamu asisten keuangan UD. Bima Putra. Jawab singkat, akurat, hanya berdasarkan data berikut..."*), serta lampirkan JSON konteks data DB. Jika berhasil dan ada teks jawaban → `source = 'LLM'`.
     - **Opsi 2 (Fallback DB lokal):** Jika `GEMINI_API_KEY` kosong, timeout, kuota habis, atau gagal parsing → jalankan fungsi rule-based (`generateFallbackReply(message, ctx)`) yang mengenali intent kata kunci (*stok/gudang/grade/super/sedang/kecil*, *laba/untung/rugi/omzet/penjualan/hpp*, *pengeluaran/biaya/angkut/kemasan/upah*, *piutang/utang/belum lunas*, *halo/bantuan/fitur*) dan menyusun jawaban akurat berbahasa Indonesia dengan format Rupiah (`Rp ...`) → `source = 'FALLBACK_DB'`.
   - Simpan balasan bot ke `chat_messages` (`sender: 'BOT'`, `source`).
   - Balas `200 { reply, source, createdAt }`.
2. **`GET /api/chat/history`**: ambil semua pesan milik `req.user.id` urut `created_at ASC, id ASC`.
3. **`DELETE /api/chat/history`**: hapus pesan milik `req.user.id`, balas `204`.
4. Daftarkan rute di `routes/api.js`.

### Bagian C — Tampilan Web Chatbot Statis Ringkas (`public/chatbot/`)
Tujuan: memenuhi syarat **bonus 5%–7%** ("ada chatbot **dan tampilan chatbotnya**") tanpa melanggar scope backend-only (pure HTML/CSS/JS, disajikan Express di `/chatbot` pada URL Vercel yang sama!).
1. **`public/chatbot/index.html`**, **`style.css`**, **`app.js`**:
   - **Tampilan Login Singkat** (muncul jika belum punya token di `sessionStorage`/`localStorage`): input Email & Password Owner memanggil `POST /api/auth/login`. Sediakan pula tombol *"Logout"*.
   - **Header Bersih:** judul *"Asisten Keuangan — UD. Bima Putra"*, link kecil ke *Swagger UI (`/api-docs`)*, tombol *Hapus Riwayat*, dan *Logout*.
   - **Area Chat Bubble:** bubble user (kanan) vs bubble bot (kiri), badge kecil sumber jawaban (`AI Gemini` / `Data DB`), timestamp, auto-scroll ke pesan terbaru.
   - **Keamanan XSS:** **WAJIB** render teks pesan menggunakan `textContent` (jangan `innerHTML` dari input user/bot!).
   - **Tombol Pertanyaan Cepat (Quick Prompts):**
     - *"Berapa stok kentang sekarang?"*
     - *"Ringkasan laba bulan ini"*
     - *"Berapa total piutang & utang?"*
     - *"Rincian pengeluaran bulan ini"*
   - **Input & Feedback:** textarea/input + tombol Kirim, indikator *"Sedang memproses..."*, auto-refresh token (`POST /api/auth/refresh`) atau arahkan login ulang jika `401`, tampilan pesan error ramah bila offline.
   - Desain modern bernuansa navy (`#1B365D`) & teal (`#2B7A78`), responsif di layar laptop maupun HP.
2. Di `index.js`, pastikan:
   ```js
   app.use('/chatbot', express.static(path.join(__dirname, 'public', 'chatbot')));
   ```
   *(Dan pastikan `GET /chatbot` me-redirect atau melayani `index.html` dengan benar baik di lokal maupun di Vercel!)*

### Bagian D — Sinkronisasi Dokumentasi, Finalisasi Vercel & Pengumpulan
1. Pastikan `docs/openapi.json` sudah memuat `/chat` dan `/chat/history` lengkap + update `tests/swagger.test.js` agar ikut memeriksa path chatbot.
2. Periksa **`vercel.json`**: pastikan `/`, `/api/*`, `/api-docs`, `/api-docs.json`, dan `/chatbot` semuanya berjalan tanpa error `404` setelah di-redeploy ke Vercel. *(Jika memakai `GEMINI_API_KEY`, tambahkan juga di Vercel Environment Variables.)*
3. Jalankan uji regresi lengkap di URL Vercel produksi:
   - `npm test` lulus.
   - Healthcheck `200`, auth `register`/`login`/`refresh`/`me`, seluruh 5 CRUDS + search, `422` stok, `409` delete restrict, `GET /api/laporan`, Swagger `/api-docs`, dan `/chatbot` (test both dengan/tanpa API key!).
4. Siapkan berkas pengumpulan di luar repo:
   - Upload `docs/erd/erd_main.png` + `erd_pendukung.png` ke **Google Docs ERD** (set *Anyone with link can view*).
   - Upload `docs/erd/use_case_pws.png` ke **Google Docs Use Case** (set *Anyone with link can view*).
5. Perbarui **`README.md`**: isi URL Vercel, link Swagger, link Chatbot, link G-Docs ERD & Use Case, ubah semua status menjadi ✅, dan isi log commit 3 tahap memakai `git log --oneline`.

## Saran 9 Commit Bertahap (Tahap 3)
1. `feat: tambah model sequelize chat_messages dan asosiasi ke users`
2. `feat: tambah helper utils/financeContext.js untuk ringkasan data real-time`
3. `feat: tambah controller chatbot hybrid dengan fallback DB lokal`
4. `feat: tambah endpoint POST /api/chat serta GET/DELETE /api/chat/history`
5. `feat: tambah halaman login dan kerangka HTML UI web /chatbot`
6. `feat: tambah styling responsif navy-teal di public/chatbot/style.css`
7. `feat: tambah logika interaksi chat, quick prompts, dan auto-refresh token di app.js`
8. `docs: sinkronisasi endpoint chatbot di openapi.json dan swagger.test.js`
9. `docs: perbarui README progress 3 tahap, link deployment, dan verifikasi vercel`

## Checklist Akhir Sebelum Minggu Ujian
- Total commit `git rev-list --count HEAD` ≥ **25** (target: **30**).
- File `.env` tidak muncul di `git ls-files`.
- Latihan simulasi wawancara teknis menggunakan **`docs/CHECKLIST_PENGUMPULAN_DAN_WAWANCARA.md`**.
