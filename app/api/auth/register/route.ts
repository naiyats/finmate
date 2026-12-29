import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const { nama, username, password } = await req.json();
    const n = String(nama || '').trim();
    const u = String(username || '').trim().toLowerCase();
    const p = String(password || '');

    if (!n || !u || p.length < 6) {
      return NextResponse.json(
        { error: 'Isi semua kolom. Password minimal 6 karakter.' },
        { status: 400 }
      );
    }

    // buat tabel users kalau belum ada
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id bigint generated always as identity primary key,
        nama text not null,
        username text not null unique,
        password_hash text not null,
        created_at timestamptz not null default now()
      )
    `);

    const hash = await bcrypt.hash(p, 12);
    await query(
      'INSERT INTO users(nama, username, password_hash) VALUES($1, $2, $3)',
      [n, u, hash]
    );

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('REGISTER ERROR:', e?.code, e?.message);

    if (e?.code === '23505') {
      return NextResponse.json({ error: 'Username sudah dipakai.' }, { status: 400 });
    }

    return NextResponse.json({ error: 'Gagal membuat akun.' }, { status: 500 });
  }
}