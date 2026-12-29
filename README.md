# FinMate — Asisten Keuangan Pribadi Berbasis AI

**FinMate** adalah website manajemen keuangan pribadi yang dikembangkan menggunakan **Next.js**, **TypeScript**, dan **PostgreSQL**. Proyek ini dirancang khusus untuk memenuhi kebutuhan mata kuliah **Kecerdasan Buatan (Artificial Intelligence)** dengan fokus utama pada integrasi **Chatbot Asisten Keuangan AI** menggunakan **Google Gemini API**.

---

## Fokus Utama: Asisten Keuangan AI (Chatbot)

Berbeda dari aplikasi pencatat keuangan konvensional, **FinMate** menempatkan kecerdasan buatan sebagai fitur inti untuk membantu pengguna memahami dan mengelola kondisi finansial mereka secara interaktif:

* **Konsultasi Keuangan Kontekstual:** Chatbot yang terintegrasi dengan **Google Gemini API** dapat memahami pertanyaan bahasa alami (*natural language*) dan memberikan saran atau jawaban berdasarkan konteks data keuangan pengguna.
* **Analisis Pola Pengeluaran:** Membantu pengguna mengevaluasi kebiasaan belanja, mengidentifikasi pos pengeluaran terbesar, serta memberikan rekomendasi penghematan secara otomatis.
* **Bantuan Perencanaan Finansial:** Mendukung diskusi interaktif terkait penetapan anggaran bulanan dan strategi pencapaian target tabungan.
* **Riwayat Percakapan Terintegrasi:** Seluruh sesi obrolan (*chat history*) dengan asisten AI disimpan langsung di dalam database PostgreSQL agar pengguna dapat meninjau kembali saran keuangan sebelumnya.

---

## Fitur Pendukung

Selain chatbot AI sebagai fitur utama, website ini juga dilengkapi fitur pengelolaan keuangan yang menyediakan konteks data bagi asisten AI:

* **Dashboard Interaktif:** Ringkasan kondisi keuangan pribadi secara menyeluruh.
* **Manajemen Transaksi:** Pencatatan dan pengelolaan pemasukan maupun pengeluaran.
* **Anggaran Bulanan:** Pengaturan batas pengeluaran untuk membantu mengontrol keuangan.
* **Target Tabungan:** Pemantauan progres tabungan sesuai tujuan finansial.
* **Laporan Keuangan:** Visualisasi dan rekapitulasi arus kas pengguna.

---

## Teknologi yang Digunakan

* **Framework:** Next.js
* **Bahasa Pemrograman:** TypeScript
* **Database:** PostgreSQL
* **AI / LLM Integration:** Google Gemini API
* **Deployment:** Railway

## Penerapan RAG (Retrieval-Augmented Generation)

FinMate menggunakan arsitektur **RAG** berbasis **PostgreSQL (`pgvector`)** dan **Gemini REST API** agar jawaban chatbot akurat, relevan, dan bersumber dari dokumen referensi keuangan yang disediakan (bukan sekadar pengetahuan umum model).

### 1. Ingestion Data (`scripts/ingest.ts`)
- Membaca dokumen PDF dari folder `/data` menggunakan `pdf-parse`.
- Memecah teks menjadi potongan kecil (*chunking*) sebesar **400 kata** dengan **overlap 50 kata** agar konteks antar kalimat tidak terputus.
- Mengubah setiap *chunk* menjadi vektor numerik (*embedding*) melalui fungsi `createEmbedding` (`lib/rag.ts`).
- Menyimpan teks beserta vektornya ke dalam tabel `knowledge_chunks` di PostgreSQL (`pgvector`).

### 2. Retrieval (Pencarian Konteks)
- Saat pengguna mengirim pertanyaan di halaman `/chat`, sistem mengubah pertanyaan tersebut menjadi vektor *embedding*.
- PostgreSQL (`pgvector`) mencari potongan dokumen di tabel `knowledge_chunks` yang paling mirip secara semantik dengan pertanyaan pengguna.

### 3. Generation (Pembuatan Jawaban)
- Potongan dokumen yang relevan digabungkan ke dalam *prompt* sebagai konteks tambahan sebelum dikirim ke Gemini REST API (`lib/gemini.ts`).
- Gemini menyusun jawaban akhir dalam bahasa yang mudah dipahami berdasarkan konteks dokumen tersebut (dan data pengguna terkait, jika tersedia).

LINK YOUTUBE: https://www.youtube.com/watch?v=ywymHc7QyUY&feature=youtu.be

