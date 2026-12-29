// lib/rag.ts
import { GoogleGenerativeAI } from "@google/generative-ai";
import { pool } from "./db"; // Sesuaikan dengan nama export di lib/db.ts kamu

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

/**
 * Mengubah teks menjadi vektor angka (768 dimensi)
 */
export async function createEmbedding(text: string): Promise<number[]> {
  const model = genAI.getGenerativeModel({ model: "text-embedding-004" });
  const result = await model.embedContent(text);
  return result.embedding.values;
}

/**
 * Mencari potongan jurnal paling relevan dari PostgreSQL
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