# FinMate — Next.js edition

Versi Next.js dari aplikasi FinMate berbasis Flask/Python. Fitur utama: daftar/login, dashboard, transaksi, chatbot keuangan (aturan + Gemini opsional), budget bulanan, target tabungan, dan laporan.

## Teknologi
- Next.js App Router + TypeScript
- PostgreSQL (Supabase atau Neon) agar database persisten di Vercel
- Cookie session JWT (jose) dan password hash bcrypt
- Gemini API opsional

## Menjalankan lokal
1. Install Node.js 20+.
2. Buat database PostgreSQL di Supabase atau Neon.
3. Salin `.env.example` menjadi `.env.local`, lalu isi `DATABASE_URL`, `AUTH_SECRET`, dan opsional `GEMINI_API_KEY`.
4. Jalankan isi `sql/schema.sql` pada SQL Editor database PostgreSQL.
5. Jalankan:

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

## Deploy ke Vercel
1. Push folder project ini ke repository GitHub baru.
2. Import repository di Vercel (Framework: Next.js).
3. Tambahkan Environment Variables: `DATABASE_URL`, `AUTH_SECRET`, dan `GEMINI_API_KEY` (opsional).
4. Pastikan schema SQL sudah dijalankan pada database PostgreSQL.
5. Deploy.

> Penting: Vercel memakai serverless runtime. SQLite lokal (`finmate.db`) tidak cocok untuk penyimpanan transaksi produksi karena filesystem deployment tidak persisten. Versi ini menggunakan PostgreSQL. Database lama tidak otomatis dipindahkan; jika ada data penting, ekspor dan migrasikan ke PostgreSQL terlebih dahulu.

## Fitur chatbot
Chatbot aturan bawaan dapat mencatat contoh seperti `beli buku 20rb`, `makan 15rb dan bensin 20rb`, `dapat uang 50rb`, serta membatalkan catatan terakhir lewat `batal`. Pertanyaan bebas dapat memakai Gemini jika `GEMINI_API_KEY` diisi.

## Catatan keamanan
- Ganti `AUTH_SECRET` dengan string acak yang kuat.
- Jangan commit `.env.local` atau membagikan API key.
- Data chat dan transaksi disimpan di database milikmu. Jika Gemini diaktifkan, isi pesan dan ringkasan keuangan yang relevan dikirim ke Google Gemini untuk menghasilkan jawaban.
