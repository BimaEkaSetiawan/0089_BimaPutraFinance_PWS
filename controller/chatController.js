const { ChatMessage } = require('../models');
const { sendError } = require('../utils/response');
const { buildFinanceContext, formatRupiah, formatKg } = require('../utils/financeContext');

const MAX_MESSAGE_LENGTH = 500;
const GEMINI_TIMEOUT_MS = 8000;

function mapChatMessage(row) {
  const rawCreated = row.created_at || row.createdAt || new Date();
  const createdAt =
    rawCreated instanceof Date ? rawCreated.toISOString() : new Date(rawCreated).toISOString();

  return {
    id: Number(row.id),
    sender: row.sender,
    message: row.message,
    source: row.source,
    createdAt,
  };
}

/**
 * Responder lokal berbasis aturan (Rule-Based DB Fallback) ketika GEMINI_API_KEY
 * tidak disetel, kuota habis, atau koneksi LLM eksternal timeout.
 */
function generateFallbackReply(message, ctx) {
  const q = String(message || '').toLowerCase();
  const { periodeBulanIni, stok, laporanBulanIni, tagihan, mitra } = ctx;

  const isGreeting =
    /\b(halo|hai|hi|pagi|siang|sore|malam|assalamualaikum|bantuan|help|fitur|menu|bisa apa)\b/.test(
      q
    );
  const askStok = /\b(stok|gudang|grade|kentang|persediaan|sisa|super|sedang|kecil|harga)\b/.test(
    q
  );
  const askLaba =
    /\b(laba|untung|rugi|omzet|omset|penjualan|pendapatan|hpp|keuangan|laporan|ringkasan|bulan ini)\b/.test(
      q
    );
  const askPengeluaran =
    /\b(pengeluaran|biaya|ongkos|operasional|angkut|kemasan|upah|lainnya)\b/.test(q);
  const askTagihan = /\b(piutang|utang|hutang|belum lunas|tagihan|tempo|lunas)\b/.test(q);
  const askMitra = /\b(petani|pelanggan|pasar|pemasok|mitra|transaksi)\b/.test(q);

  const sections = [];

  if (isGreeting && !askStok && !askLaba && !askPengeluaran && !askTagihan && !askMitra) {
    return [
      'Halo! Saya Asisten Keuangan UD. Bima Putra.',
      'Anda dapat menanyakan data real-time berikut:',
      '• Stok kentang Granola per grade (Super, Sedang, Kecil)',
      '• Ringkasan omzet, HPP rata-rata, dan laba bersih bulan ini',
      '• Rincian pengeluaran operasional (ANGKUT, KEMASAN, UPAH, LAINNYA)',
      '• Total piutang pelanggan & utang pembelian ke petani',
      `Saat ini total stok gudang tercatat ${formatKg(stok.totalKg)} dengan laba bersih bulan ini ${formatRupiah(laporanBulanIni.labaBersih)}.`,
    ].join('\n');
  }

  if (askStok) {
    const gradeLines =
      stok.perGrade.length > 0
        ? stok.perGrade
            .map(
              (g) =>
                `• Grade ${g.nama}: ${formatKg(g.stok)} (acuan beli ${formatRupiah(g.hargaBeliAcuan)}/${g.satuan}, jual ${formatRupiah(g.hargaJualAcuan)}/${g.satuan})`
            )
            .join('\n')
        : '• Belum ada data grade produk.';

    sections.push(
      `Stok Gudang Saat Ini (Total: ${formatKg(stok.totalKg)}):\n${gradeLines}`
    );
  }

  if (askLaba) {
    const statusLaba =
      laporanBulanIni.labaBersih > 0
        ? 'UNTUNG'
        : laporanBulanIni.labaBersih < 0
          ? 'RUGI'
          : 'IMPAS';
    const lines = [
      `Ringkasan Laba Rugi (${periodeBulanIni.mulai} s.d. ${periodeBulanIni.akhir}):`,
      `• Penjualan (Omzet): ${formatRupiah(laporanBulanIni.penjualan)}`,
      `• HPP Rata-Rata: ${formatRupiah(laporanBulanIni.hpp)}`,
      `• Laba Kotor: ${formatRupiah(laporanBulanIni.labaKotor)}`,
      `• Pengeluaran Operasional: ${formatRupiah(laporanBulanIni.pengeluaranTotal)}`,
      `• Laba Bersih: ${formatRupiah(laporanBulanIni.labaBersih)} (${statusLaba})`,
    ];
    if (laporanBulanIni.catatan) {
      lines.push(`Catatan: ${laporanBulanIni.catatan}`);
    }
    sections.push(lines.join('\n'));
  }

  if (askPengeluaran) {
    if (laporanBulanIni.pengeluaranPerKategori.length === 0) {
      sections.push(
        `Pengeluaran Operasional (${periodeBulanIni.mulai} s.d. ${periodeBulanIni.akhir}): belum ada pencatatan pengeluaran (Rp 0).`
      );
    } else {
      const katLines = laporanBulanIni.pengeluaranPerKategori
        .map((k) => `• ${k.kategori}: ${formatRupiah(k.total)}`)
        .join('\n');
      sections.push(
        `Rincian Pengeluaran Bulan Ini (Total: ${formatRupiah(laporanBulanIni.pengeluaranTotal)}):\n${katLines}`
      );
    }
  }

  if (askTagihan) {
    sections.push(
      [
        `Status Piutang & Utang Aktif (s.d. ${periodeBulanIni.akhir}):`,
        `• Piutang Pelanggan (penjualan BELUM_LUNAS): ${formatRupiah(tagihan.piutang)}`,
        `• Utang ke Petani (pembelian BELUM_LUNAS): ${formatRupiah(tagihan.utang)}`,
      ].join('\n')
    );
  }

  if (askMitra) {
    sections.push(
      [
        'Data Mitra & Aktivitas Transaksi:',
        `• Petani terdaftar: ${mitra.jumlahPetani} petani (${mitra.totalTransaksiPembelian} transaksi pembelian)`,
        `• Pelanggan/Pasar terdaftar: ${mitra.jumlahPelanggan} pelanggan (${mitra.totalTransaksiPenjualan} transaksi penjualan)`,
      ].join('\n')
    );
  }

  if (sections.length > 0) {
    return sections.join('\n\n');
  }

  // Ringkasan umum jika pertanyaan tidak mengandung kata kunci spesifik
  return [
    `Berikut ringkasan keuangan UD. Bima Putra per ${ctx.tanggalHariIni}:`,
    `• Total Stok Kentang: ${formatKg(stok.totalKg)}`,
    `• Omzet Bulan Ini: ${formatRupiah(laporanBulanIni.penjualan)}`,
    `• Laba Bersih Bulan Ini: ${formatRupiah(laporanBulanIni.labaBersih)}`,
    `• Piutang: ${formatRupiah(tagihan.piutang)} | Utang: ${formatRupiah(tagihan.utang)}`,
    'Silakan tanyakan detail "stok", "laba bulan ini", "pengeluaran", atau "piutang & utang".',
  ].join('\n');
}

/**
 * Panggil Gemini REST API bila GEMINI_API_KEY tersedia. Mengembalikan null bila gagal/kosong.
 */
async function tryGenerateGeminiReply(userMessage, ctx) {
  const apiKey = typeof process.env.GEMINI_API_KEY === 'string' ? process.env.GEMINI_API_KEY.trim() : '';
  if (!apiKey) return null;

  const model =
    (typeof process.env.GEMINI_MODEL === 'string' && process.env.GEMINI_MODEL.trim()) ||
    'gemini-2.5-flash';

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemPrompt = [
    'Kamu adalah Asisten Keuangan resmi UD. Bima Putra (usaha dagang kentang Granola grade Super, Sedang, Kecil).',
    'Jawab singkat, jelas, akurat, dan sopan dalam Bahasa Indonesia (tanpa markdown HTML berbahaya).',
    'Gunakan HANYA angka dari JSON konteks database real-time berikut, format Rupiah (Rp ...) dan satuan kg.',
    'Jangan mengarang angka yang tidak ada pada data.',
    `DATA_REALTIME_JSON: ${JSON.stringify(ctx)}`,
  ].join('\n');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userMessage }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 500,
      },
    }),
  });

  if (!response.ok) {
    return null;
  }

  const payload = await response.json();
  const parts =
    payload &&
    Array.isArray(payload.candidates) &&
    payload.candidates[0] &&
    payload.candidates[0].content &&
    payload.candidates[0].content.parts;

  if (!Array.isArray(parts)) return null;

  const text = parts
    .map((p) => (typeof p.text === 'string' ? p.text : ''))
    .join('')
    .trim();

  return text || null;
}

async function postChat(req, res, next) {
  try {
    const rawMessage = req.body && req.body.message;
    if (typeof rawMessage !== 'string') {
      return sendError(res, 400, 'Pesan chat wajib berupa teks', 'VALIDATION_ERROR', {
        message: 'message wajib berupa string non-kosong',
      });
    }

    const cleanMessage = rawMessage.trim();
    if (!cleanMessage) {
      return sendError(res, 400, 'Pesan chat tidak boleh kosong', 'VALIDATION_ERROR', {
        message: 'Pesan chat wajib diisi',
      });
    }

    if (cleanMessage.length > MAX_MESSAGE_LENGTH) {
      return sendError(
        res,
        400,
        `Pesan chat maksimal ${MAX_MESSAGE_LENGTH} karakter`,
        'VALIDATION_ERROR',
        {
          message: `Panjangnya tidak boleh melebihi ${MAX_MESSAGE_LENGTH} karakter`,
        }
      );
    }

    const userId = Number(req.user.id);

    await ChatMessage.create({
      user_id: userId,
      sender: 'USER',
      message: cleanMessage,
      source: 'USER_INPUT',
    });

    const financeCtx = await buildFinanceContext();

    let reply = null;
    let source = 'FALLBACK_DB';

    try {
      const llmReply = await tryGenerateGeminiReply(cleanMessage, financeCtx);
      if (llmReply) {
        reply = llmReply;
        source = 'LLM';
      }
    } catch (_) {
      // Otomatis fallback ke rule-based lokal bila timeout / jaringan gagal
      reply = null;
    }

    if (!reply) {
      reply = generateFallbackReply(cleanMessage, financeCtx);
      source = 'FALLBACK_DB';
    }

    const botRow = await ChatMessage.create({
      user_id: userId,
      sender: 'BOT',
      message: reply,
      source,
    });

    const mappedBot = mapChatMessage(botRow);
    return res.status(200).json({
      reply: mappedBot.message,
      source: mappedBot.source,
      createdAt: mappedBot.createdAt,
    });
  } catch (err) {
    return next(err);
  }
}

async function getChatHistory(req, res, next) {
  try {
    const userId = Number(req.user.id);
    const rows = await ChatMessage.findAll({
      where: { user_id: userId },
      order: [
        ['created_at', 'ASC'],
        ['id', 'ASC'],
      ],
    });

    return res.status(200).json(rows.map(mapChatMessage));
  } catch (err) {
    return next(err);
  }
}

async function deleteChatHistory(req, res, next) {
  try {
    const userId = Number(req.user.id);
    await ChatMessage.destroy({
      where: { user_id: userId },
    });
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  generateFallbackReply,
  postChat,
  getChatHistory,
  deleteChatHistory,
};
