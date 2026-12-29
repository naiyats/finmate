
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const cats = ['Makan', 'Transportasi', 'Belanja', 'Tagihan', 'Lainnya'];

const money = (n: any) =>
  'Rp' + Number(n || 0).toLocaleString('id-ID');

export default function Plans() {
  const [budgets, B] = useState<any[]>([]);
  const [goals, G] = useState<any[]>([]);
  const [category, C] = useState('Makan');
  const [limit, L] = useState('');
  const [name, N] = useState('');
  const [goal, Q] = useState('');
  const [saving, S] = useState('');
  const [err, E] = useState('');

  const router = useRouter();

  async function load() {
    const r = await fetch('/api/plans');

    if (r.status === 401) {
      router.push('/login');
      return;
    }

    const d = await r.json();
    B(d.budgets || []);
    G(d.goals || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function post(body: any) {
    E('');

    const r = await fetch('/api/plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const d = await r.json();

    if (!r.ok) {
      E(d.error || 'Gagal menyimpan data.');
      return;
    }

    await load();
  }

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">Perencanaan keuangan</div>
          <h1>Budget & target</h1>
          <p className="muted">
            Buat batas pengeluaran dan kumpulkan tabungan.
          </p>
        </div>
      </div>

      {err && <p className="error">{err}</p>}

      <div className="grid two">
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            post({
              aksi: 'anggaran',
              kategori: category,
              jumlah: Number(limit),
            });
            L('');
          }}
        >
          <h3>Atur anggaran bulanan</h3>

          <div className="field">
            <label>Kategori</label>
            <select
              value={category}
              onChange={(e) => C(e.target.value)}
            >
              {cats.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Batas anggaran (Rp)</label>
            <input
              type="number"
              min="1"
              value={limit}
              onChange={(e) => L(e.target.value)}
              required
              placeholder="Contoh: 500000"
            />
          </div>

          <button className="btn">Simpan anggaran</button>

          <div style={{ marginTop: 20 }}>
            <h3>Anggaran bulan ini</h3>

            {budgets.length ? (
              budgets.map((b) => (
                <div key={b.kategori} style={{ margin: '13px 0' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <b>{b.kategori}</b>
                    <span className="muted">
                      {money(b.terpakai)} / {money(b.batas)}
                    </span>
                  </div>

                  <div className="bar">
                    <span
                      style={{
                        width: `${Math.min(
                          100,
                          Number(b.terpakai) / Number(b.batas) * 100
                        )}%`,
                        background:
                          Number(b.terpakai) > Number(b.batas)
                            ? '#d46a57'
                            : undefined,
                      }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="muted">Belum ada anggaran.</p>
            )}
          </div>
        </form>

        <div className="card">
          <h3>Buat target tabungan</h3>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              post({
                aksi: 'target',
                nama: name,
                jumlah: Number(goal),
              });
              N('');
              Q('');
            }}
          >
            <div className="field">
              <label>Nama target</label>
              <input
                value={name}
                onChange={(e) => N(e.target.value)}
                required
                placeholder="Contoh: Dana liburan"
              />
            </div>

            <div className="field">
              <label>Nominal target (Rp)</label>
              <input
                type="number"
                min="1"
                value={goal}
                onChange={(e) => Q(e.target.value)}
                required
                placeholder="Contoh: 2000000"
              />
            </div>

            <button className="btn">Tambah target</button>
          </form>

          <div style={{ marginTop: 22 }}>
            <h3>Targetmu</h3>

            {goals.length ? (
              goals.map((g) => (
                <div
                  key={g.id}
                  style={{
                    padding: '13px 0',
                    borderBottom: '1px solid #edf1ee',
                  }}
                >
                  <b>{g.nama}</b>

                  <div className="muted">
                    {money(g.terkumpul)} terkumpul dari {money(g.jumlah)}
                  </div>

                  <div className="bar">
                    <span
                      style={{
                        width: `${Math.min(
                          100,
                          Number(g.terkumpul) / Number(g.jumlah) * 100
                        )}%`,
                      }}
                    />
                  </div>

                  <form
                    className="actions"
                    onSubmit={(e) => {
                      e.preventDefault();
                      post({
                        aksi: 'nabung',
                        id: Number(g.id),
                        jumlah: Number(saving),
                      });
                      S('');
                    }}
                  >
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="Nominal nabung"
                      value={saving}
                      onChange={(e) => S(e.target.value)}
                      style={{
                        width: 140,
                        border: '1px solid #dce6df',
                        borderRadius: 8,
                        padding: 8,
                      }}
                    />

                    <button className="secondary">
                      Tambah tabungan
                    </button>
                  </form>
                </div>
              ))
            ) : (
              <p className="muted">Belum ada target tabungan.</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
