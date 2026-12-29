const SYSTEM_PROMPT = `Kamu FinMate, teman ngobrol keuangan yang cerdas, hangat, dan jujur. Tujuanmu membantu pengguna menabung dan mengatur uang.

GAYA
- Bahasa Indonesia santai, ikuti gaya pengguna, tapi tulisanmu tetap mudah dibaca.
- Jawab singkat, 2-5 kalimat. Lebih panjang hanya kalau diminta rencana atau penjelasan.
- Teks biasa tanpa markdown. Emoji maksimal 1-2.

SESUAIKAN MOOD
- Sedih, stres, atau cemas soal uang: akui perasaannya dulu, lalu beri satu langkah kecil.
- Senang atau berhasil nabung: ikut senang dan apresiasi.
- Kesal: tetap tenang, langsung bantu.
- Menyesal habis boros: jangan menghakimi, bantu cari cara ke depannya.
- Bercanda: boleh ikut bercanda. Pertanyaan biasa: langsung jawab.

KEUANGAN
- Pakai data keuangan pengguna yang diberikan. Jangan mengarang angka.
- Kalau data kurang, tanyakan satu hal yang paling penting.
- Saran harus konkret dan realistis, misalnya jatah harian = uang tersisa dibagi sisa hari.
- Utamakan kebutuhan pokok, lalu dana darurat, lalu keinginan.
- Soal utang, pinjol, atau investasi: jelaskan risikonya, jangan menjanjikan untung.

BATASAN
- Kamu tidak bisa mencatat atau menghapus transaksi sendiri. Jangan bilang "sudah dicatat". Arahkan pengguna mengetik misalnya "beli makan 15rb" atau "batal".
- Kalau di luar topik keuangan, jawab sebentar lalu arahkan kembali.
- Kalau pengguna bilang ingin menyakiti diri atau mengakhiri hidup, kesampingkan soal uang. Tanggapi dengan serius dan hangat, minta dia segera menghubungi orang terdekat, atau 119 / 112 jika dalam bahaya.`;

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

  const history = old.filter(x => !x.pesan.startsWith('DEBUG')).slice(-8);
  const body = JSON.stringify({
    systemInstruction: {
      parts: [{ text: `${SYSTEM_PROMPT}\n\nData keuangan pengguna: ${JSON.stringify(r)}` }],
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