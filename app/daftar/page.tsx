'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Register() {
  const [nama, setNama] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');

    const payload = {
      nama: nama.trim(),
      username: username.trim().toLowerCase(),
      password,
    };

    const r = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const text = await r.text();
    let d: { error?: string; message?: string } = {};
    try {
      d = text ? JSON.parse(text) : {};
    } catch {
      d = { error: text || `Gagal mendaftar (status ${r.status}).` };
    }

    setBusy(false);
    if (!r.ok) {
      setErr(d.error || d.message || `Gagal membuat akun (${r.status}).`);
      return;
    }
    router.push('/login?created=1');
  }

  return (
    <form className="formcard" onSubmit={submit}>
      <div className="eyebrow">Mulai kelola uangmu</div>
      <h1>Buat akun FinMate</h1>
      <p className="muted">Hanya butuh beberapa langkah.</p>
      {err && <div className="error">{err}</div>}
      <div className="field">
        <label>Nama</label>
        <input value={nama} onChange={e => setNama(e.target.value)} required placeholder="Nama lengkap" />
      </div>
      <div className="field">
        <label>Username</label>
        <input value={username} onChange={e => setUsername(e.target.value)} required placeholder="Buat username" />
      </div>
      <div className="field">
        <label>Password</label>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} placeholder="Minimal 6 karakter" />
      </div>
      <button className="btn full" disabled={busy}>{busy ? 'Membuat akun...' : 'Daftar'}</button>
      <p className="muted" style={{ textAlign: 'center', marginTop: 20 }}>
        Sudah punya akun? <Link href="/login">Masuk</Link>
      </p>
    </form>
  );
}