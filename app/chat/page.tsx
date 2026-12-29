'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

type Msg = { pengirim: string; pesan: string };

export default function Chat() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Ambil riwayat chat
  useEffect(() => {
    async function load() {
      try {
        const r = await fetch('/api/chat');
        if (r.status === 401) {
          router.push('/login');
          return;
        }
        if (!r.ok) throw new Error();
        const d = await r.json();
        setMessages(d.messages || []);
      } catch {
        setErr('Gagal memuat chat.');
      }
    }
    load();
  }, [router]);

  // Scroll otomatis ke pesan terbaru
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const msg = value.trim();
    if (!msg || busy) return;

    setValue('');
    setErr('');
    setMessages(old => [...old, { pengirim: 'user', pesan: msg }]);
    setBusy(true);

    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg }),
      });
      if (r.status === 401) {
        router.push('/login');
        return;
      }
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || 'Gagal mengirim pesan.');
      setMessages(old => [...old, { pengirim: 'bot', pesan: d.answer }]);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Gagal mengirim pesan.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="chatbox">
      <div className="pagehead">
        <div>
          <div className="eyebrow">FinMate assistant</div>
          <h1>Teman ngobrol keuangan 💬</h1>
          <p className="muted">
            Tanya tentang budget atau catat transaksi dengan bahasa sehari-hari.
          </p>
        </div>
      </div>

      <div className="messages">
        {!messages.length && (
          <div className="empty">
            Halo! Aku FinMate. Coba tulis “beli buku 20rb” atau “berapa saldo aku?”
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.pengirim === 'user' ? 'user' : 'bot'}`}>
            {m.pesan}
          </div>
        ))}
        {busy && <div className="bubble bot">Sedang mengetik...</div>}
        <div ref={end} />
      </div>

      {err && <p className="error">{err}</p>}

      <form className="chatform" onSubmit={send}>
        <input
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="Ketik pesanmu di sini..."
          maxLength={500}
        />
        <button className="btn" disabled={busy}>Kirim</button>
      </form>

      <p className="muted">
        Contoh: “beli buku 20rb”, “dapat uang 50rb”, “uang aku 100rb untuk seminggu”, “batal”.
      </p>
    </div>
  );
}