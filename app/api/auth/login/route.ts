import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { createSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();
    const uname = String(username || '').trim().toLowerCase();

    console.time('login-query');
    const r = await query('SELECT * FROM users WHERE username=$1', [uname]);
    console.timeEnd('login-query');
    const u = r.rows[0];

    console.time('login-bcrypt');
    const valid = u && (await bcrypt.compare(String(password || ''), u.password_hash));
    console.timeEnd('login-bcrypt');

    if (!valid) {
      return NextResponse.json({ error: 'Username atau password salah.' }, { status: 401 });
    }

    await createSession(u);

    // dicatat di belakang, login nggak perlu menunggu
    query('INSERT INTO login_log(user_id) VALUES($1)', [u.id])
      .catch((e) => console.error('LOGIN LOG ERROR:', e.message));

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('LOGIN ERROR:', e?.code, e?.message);
    return NextResponse.json({ error: 'Gagal masuk.' }, { status: 500 });
  }
}