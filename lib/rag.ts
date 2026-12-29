// lib/rag.ts
import { pool } from "./db"; // Pastikan lib/db.ts memang men-export `pool`

/**
 * Mengubah teks menjadi vektor angka (768 dimensi) pakai REST API Gemini
 */
export async function createEmbedding(text: string): Promise<number[]> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new Error("GEMINI_API_KEY belum diisi");
  }

  const res = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key,
      },
      body: JSON.stringify({
        content: { parts: [{ text }] }, outputDimensionality: 768,
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Embedding gagal: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  return data.embedding.values as number[];
}

/**
 * Mencari potongan jurnal paling relevan dari PostgreSQL (pgvector)
 */
export async function retrieveContext(userQuery: string, limit = 4) {
  const queryEmbedding = await createEmbedding(userQuery);
  const vectorString = `[${queryEmbedding.join(",")}]`;

  // Operator <=> adalah cosine distance di pgvector (semakin kecil semakin mirip)
  const { rows } = await pool.query(
    `
    SELECT source_file, content, 1 - (embedding <=> $1::vector) AS similarity
    FROM knowledge_chunks
    ORDER BY embedding <=> $1::vector
    LIMIT $2
    `,
    [vectorString, limit]
  );

  return rows as { source_file: string; content: string; similarity: number }[];
}