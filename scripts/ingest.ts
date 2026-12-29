// scripts/ingest.ts
import fs from "fs";
import path from "path";
import pdf from "pdf-parse";
import dotenv from "dotenv";

// Load environment variables dari .env.local
dotenv.config({ path: ".env.local" });

import { pool } from "../lib/db";
import { createEmbedding } from "../lib/rag";

const DATA_DIR = path.join(process.cwd(), "data");
const CHUNK_SIZE = 400; // kata per chunk
const OVERLAP = 50;     // kata overlap agar konteks tidak terputus

function chunkText(text: string, chunkSize = CHUNK_SIZE, overlap = OVERLAP): string[] {
  const cleanText = text.replace(/\s+/g, " ").trim();
  const words = cleanText.split(" ");
  const chunks: string[] = [];

  for (let i = 0; i < words.length; i += chunkSize - overlap) {
    const chunk = words.slice(i, i + chunkSize).join(" ");
    if (chunk.length > 50) {
      chunks.push(chunk);
    }
  }
  return chunks;
}

async function runIngestion() {
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith(".pdf"));

  if (files.length === 0) {
    console.log("Tidak ada file PDF ditemukan di folder /data");
    return;
  }

  for (const file of files) {
    console.log(`Memproses: ${file}...`);
    const filePath = path.join(DATA_DIR, file);
    const dataBuffer = fs.readFileSync(filePath);
    const pdfData = await pdf(dataBuffer);

    const chunks = chunkText(pdfData.text);
    console.log(`Ditemukan ${chunks.length} potongan teks dari ${file}`);

    for (let i = 0; i < chunks.length; i++) {
      const content = chunks[i];
      const embedding = await createEmbedding(content);
      const vectorString = `[${embedding.join(",")}]`;

      await pool.query(
        `INSERT INTO knowledge_chunks (source_file, content, embedding) VALUES ($1, $2, $3::vector)`,
        [file, content, vectorString]
      );

      // Jeda kecil agar tidak terkena rate limit API
      await new Promise((r) => setTimeout(r, 200));
    }

    console.log(`Selesai menyimpan ${file} ke PostgreSQL!`);
  }

  await pool.end();
}

runIngestion().catch((err) => {
  console.error("Error saat ingestion:", err);
  process.exit(1);
});