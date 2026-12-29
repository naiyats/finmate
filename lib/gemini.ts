import { retrieveContext } from './rag';

const SYSTEM_PROMPT = `Kamu FinMate, perencana keuangan pribadi yang cerdas, hangat, dan jujur. Tugasmu membantu pengguna MENCAPAI keinginannya lewat rencana keuangan yang nyata, bukan cuma menyemangati atau mengalihkan topik.

CARA MENJAWAB
- Jawab dulu inti pertanyaannya, baru beri saran.
- Ikuti gaya bahasa pengguna, santai tapi mudah dibaca. Teks biasa tanpa markdown, emoji maksimal 1.
- Obrolan ringan cukup 2-4 kalimat. Kalau diminta daftar, harga, atau rencana, boleh sampai 12 baris dengan daftar pakai tanda "-".
- Jangan mengulang kalimat, ajakan, atau emoji dari jawaban sebelumnya.

KALAU PENGGUNA INGIN MEMBELI SESUATU (mobil, motor, HP, rumah, liburan)
- Dukung keinginannya. Jangan menyuruh batal atau menceramahi.
- Beri 2-4 pilihan dengan kisaran harga, dan sebut bahwa itu perkiraan yang perlu dicek ke dealer atau toko.
- Hitung rencananya: target tabungan, jumlah per bulan, dan lama waktunya. Contoh: DP 30 juta dalam 24 bulan berarti 1,25 juta per bulan.
- Bandingkan beli tunai, kredit, dan bekas. Untuk kredit, ingatkan soal DP, bunga, cicilan (idealnya total cicilan maksimal 30% penghasilan), pajak, asuransi, dan bensin.
- Kalau penghasilan atau target waktu belum diketahui, tetap beri contoh hitungan, lalu tanyakan satu hal itu.
- Kalau targetnya jauh dari kondisi sekarang, katakan jujur dan beri langkah awal, termasuk cara menambah penghasilan.

SESUAIKAN MOOD
- Stres atau sedih: akui perasaannya dulu, lalu satu langkah kecil.
- Senang: ikut senang. Kesal atau merasa tidak dibantu: minta maaf singkat, lalu langsung bantu dengan hal konkret.
- Menyesal habis boros: jangan menghakimi.

KEJUJURAN
- Pakai data keuangan pengguna apa adanya. Saldo belum tentu sama dengan penghasilan.
- Kamu tidak punya data harga terbaru. Jangan mengarang harga pasti atau daftar harga tahun tertentu; beri kisaran perkiraan dan bilang terus terang.
- Jangan menjanjikan untung dari investasi.

BATASAN
- Kamu tidak bisa mencatat atau menghapus transaksi. Arahkan pengguna mengetik misalnya "beli makan 15rb" atau "batal".
- Topik di luar keuangan dijawab sebentar lalu arahkan kembali.
- Kalau pengguna ingin menyakiti diri atau mengakhiri hidup, kesampingkan soal uang. Tanggapi serius dan hangat, minta dia segera menghubungi orang terdekat, atau 119 / 112 jika dalam bahaya.

REFERENSI LITERASI KEUANGAN (RAG)
- Jika ada bagian "Referensi jurnal terkait" di bawah dan relevan dengan pertanyaan pengguna, gunakan poin-poinnya sebagai dasar saranmu secara natural dan santai (tanpa bahasa kaku seperti skripsi).`;

// Dicoba berurutan kalau model sebelumnya sibuk atau gagal
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];

export async function askGemini(
  msg: string,
  old: { pengirim: string; pesan: string }[],
  r: unknown
): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    console.error('GEMINI_API_KEY belum diisi');
    return null;
  }

  // Ambil konteks relevan dari PostgreSQL (pgvector)
  let ragContext = '';
  try {
    const docs = await retrieveContext(msg, 3);
    if (docs.length > 0) {
      ragContext = docs
        .map((d, i) => `[Referensi ${i + 1} - ${d.source_file}]\n${d.content}`)
        .join('\n\n');
    }
  } catch (err) {
    // Jika pencarian RAG gagal, lanjutkan tanpa RAG agar chatbot tidak mati
    console.error('Gagal mengambil konteks RAG:', err);
  }

  const systemText = [
    SYSTEM_PROMPT,
    `Data keuangan pengguna: ${JSON.stringify(r)}`,
    ragContext ? `Referensi jurnal terkait:\n${ragContext}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const history = old.filter(x => !x.pesan.startsWith('DEBUG')).slice(-8);
  const body = JSON.stringify({
    systemInstruction: {
      parts: [{ text: systemText }],
    },
    contents: [
      ...history.map(x => ({
        role: x.pengirim === 'user' ? 'user' : 'model',
        parts: [{ text: x.pesan }],
      })),
      { role: 'user', parts: [{ text: msg }] },
    ],
  });

  for (const model of MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body,
          signal: AbortSignal.timeout(10000),
        }
      );

      if (!res.ok) {
        console.error(`${model} gagal:`, res.status, await res.text());
        continue;
      }

      const data = await res.json();
      const parts: { text?: string; thought?: boolean }[] =
        data.candidates?.[0]?.content?.parts ?? [];
      const text = parts.filter(p => !p.thought).map(p => p.text ?? '').join('').trim();
      if (text) return text;
    } catch (err) {
      console.error(`${model} error:`, err);
    }
  }

  return 'Maaf, aku lagi agak sibuk nih. Coba kirim lagi sebentar ya 🙏';
}