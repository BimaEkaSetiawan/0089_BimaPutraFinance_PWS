-- ============================================================================
-- Skema Database PostgreSQL (Supabase): UD. Bima Putra (PWS 2026)
-- Sesuai: docs/SRS_Backend_Sistem_Pencatatan_Keuangan_UD_Bima_Putra_PWS_v1.0.docx
-- Total: 7 tabel inti bisnis + 1 tabel bonus chatbot (chat_messages) = 8 tabel
-- Stok TIDAK disimpan sebagai kolom di tabel produk (dihitung dinamis).
-- Enum status_bayar & kategori memakai HURUF KAPITAL sesuai docs/KONTRAK_API.md.
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    nama VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'Owner',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS petani (
    id BIGSERIAL PRIMARY KEY,
    nama VARCHAR(150) NOT NULL,
    alamat VARCHAR(255),
    no_hp VARCHAR(15),
    catatan TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pelanggan (
    id BIGSERIAL PRIMARY KEY,
    nama VARCHAR(150) NOT NULL,
    lokasi VARCHAR(255),
    kontak VARCHAR(15),
    jenis VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS produk (
    id BIGSERIAL PRIMARY KEY,
    nama VARCHAR(100) NOT NULL UNIQUE,
    satuan VARCHAR(20) NOT NULL DEFAULT 'kg',
    harga_beli NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (harga_beli >= 0),
    harga_jual NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (harga_jual >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pembelian (
    id BIGSERIAL PRIMARY KEY,
    petani_id BIGINT NOT NULL REFERENCES petani(id) ON DELETE RESTRICT,
    produk_id BIGINT NOT NULL REFERENCES produk(id) ON DELETE RESTRICT,
    tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
    jumlah NUMERIC(12, 2) NOT NULL CHECK (jumlah > 0),
    harga NUMERIC(15, 2) NOT NULL CHECK (harga >= 0),
    total NUMERIC(15, 2) NOT NULL CHECK (total >= 0),
    status_bayar VARCHAR(20) NOT NULL CHECK (status_bayar IN ('LUNAS', 'BELUM_LUNAS')),
    foto_nota VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS penjualan (
    id BIGSERIAL PRIMARY KEY,
    pelanggan_id BIGINT NOT NULL REFERENCES pelanggan(id) ON DELETE RESTRICT,
    produk_id BIGINT NOT NULL REFERENCES produk(id) ON DELETE RESTRICT,
    tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
    jumlah NUMERIC(12, 2) NOT NULL CHECK (jumlah > 0),
    harga NUMERIC(15, 2) NOT NULL CHECK (harga >= 0),
    total NUMERIC(15, 2) NOT NULL CHECK (total >= 0),
    status_bayar VARCHAR(20) NOT NULL CHECK (status_bayar IN ('LUNAS', 'BELUM_LUNAS')),
    foto_nota VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pengeluaran (
    id BIGSERIAL PRIMARY KEY,
    tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
    kategori VARCHAR(50) NOT NULL CHECK (kategori IN ('ANGKUT', 'KEMASAN', 'UPAH', 'LAINNYA')),
    nominal NUMERIC(15, 2) NOT NULL CHECK (nominal > 0),
    keterangan VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tabel Bonus PWS (5%-7%): Riwayat Percakapan Chatbot Keuangan
CREATE TABLE IF NOT EXISTS chat_messages (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sender VARCHAR(15) NOT NULL CHECK (sender IN ('USER', 'BOT')),
    message TEXT NOT NULL,
    source VARCHAR(30) NOT NULL DEFAULT 'FALLBACK_DB' CHECK (source IN ('USER_INPUT', 'LLM', 'FALLBACK_DB')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indeks untuk mempercepat filter search & laporan rentang tanggal
CREATE INDEX IF NOT EXISTS idx_pembelian_tanggal ON pembelian(tanggal);
CREATE INDEX IF NOT EXISTS idx_pembelian_produk ON pembelian(produk_id);
CREATE INDEX IF NOT EXISTS idx_penjualan_tanggal ON penjualan(tanggal);
CREATE INDEX IF NOT EXISTS idx_penjualan_produk ON penjualan(produk_id);
CREATE INDEX IF NOT EXISTS idx_pengeluaran_tanggal ON pengeluaran(tanggal);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user ON chat_messages(user_id, created_at);

-- Seed awal 3 grade kentang Granola sesuai SRS
INSERT INTO produk (nama, satuan, harga_beli, harga_jual) VALUES
    ('Super', 'kg', 0, 0),
    ('Sedang', 'kg', 0, 0),
    ('Kecil', 'kg', 0, 0)
ON CONFLICT (nama) DO NOTHING;
