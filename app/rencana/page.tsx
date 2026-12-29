
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const cats = [
  'Makan',
  'Transportasi',
  'Belanja',
  'Tagihan',
  'Lainnya',
];

const money = (n: any) =>
  'Rp' + Number(n || 0).toLocaleString('id-ID');

export default function Plans() {
  const [budgets, setBudgets] = useState<any[]>([]);
  const [goals, setGoals] = useState<any[]>([]);

  const [category, setCategory] = useState('Makan');
  const [limit, setLimit] = useState('');

  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');

  const [savingId, setSavingId] = useState<number | null>(null);
  const [savingAmount, setSavingAmount] = useState('');

  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  async function load() {
    try {
      const r = await fetch('/api/plans');

      if (r.status === 401) {
        router.push('/login');
        return;
      }

      const d = await r.json();

      if (!r.ok) {
        setErr(d.error || 'Gagal mengambil data.');
        return;
      }

      setBudgets(d.budgets || []);
      setGoals(d.goals || []);
    } catch {
      setErr('Tidak dapat terhubung ke server.');
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function post(body: any) {
    setErr('');
    setLoading(true);

    try {
      const r = await fetch('/api/plans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const d = await r.json();

      if (!r.ok) {
        setErr(d.error || 'Gagal menyimpan data.');
        return false;
      }

      await load();
      return true;
    } catch {
      setErr('Terjadi kesalahan koneksi server.');
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleBudget(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const success = await post({
      aksi: 'anggaran',
      kategori: category,
      jumlah: Number(limit),
    });

    if (success) {
      setLimit('');
    }
  }

  async function handleGoal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const success = await post({
      aksi: 'target',
      nama: name,
      jumlah: Number(goal),
    });

    if (success) {
      setName('');
      setGoal('');
    }
  }

  async function handleSaving(
    e: React.FormEvent<HTMLFormElement>,
    id: number
  ) {
    e.preventDefault();

    const success = await post({
      aksi: 'nabung',
      id: Number(id),
      jumlah: Number(savingAmount),
    });

    if (success) {
      setSavingId(null);
      setSavingAmount('');
    }
  }

  return (
    <>
      <div className="pagehead">
        <div>
          <div className="eyebrow">
            Perencanaan keuangan
          </div>

          <h1>Budget & target</h1>

          <p className="muted">
            Buat batas pengeluaran dan kumpulkan tabungan.
          </p>
        </div>
      </div>

      {err && (
        <p className="error">
          {err}
        </p>
      )}

      <div className="grid two">

        {/* ANGGARAN BULANAN */}
        <form
          className="card"
          onSubmit={handleBudget}
        >
          <h3>Atur anggaran bulanan</h3>

          <div className="field">
            <label>Kategori</label>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {cats.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Batas anggaran (Rp)</label>

            <input
              type="number"
              min="1"
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              required
              placeholder="Contoh: 500000"
            />
          </div>

          <button
            className="btn"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Menyimpan...' : 'Simpan anggaran'}
          </button>

          <div style={{ marginTop: 20 }}>
            <h3>Anggaran bulan ini</h3>

            {budgets.length > 0 ? (
              budgets.map((b) => {
                const percentage = b.batas > 0
                  ? Math.min(
                      100,
                      (Number(b.terpakai) / Number(b.batas)) * 100
                    )
                  : 0;

                return (
                  <div
                    key={b.kategori}
                    style={{ margin: '13px 0' }}
                  >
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
                          width: `${percentage}%`,
                          background:
                            Number(b.terpakai) > Number(b.batas)
                              ? '#d46a57'
                              : undefined,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="muted">
                Belum ada anggaran.
              </p>
            )}
          </div>
        </form>

        {/* TARGET TABUNGAN */}
        <div className="card">
          <h3>Buat target tabungan</h3>

          <form onSubmit={handleGoal}>
            <div className="field">
              <label>Nama target</label>

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                onChange={(e) => setGoal(e.target.value)}
                required
                placeholder="Contoh: 2000000"
              />
            </div>

            <button
              className="btn"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Menyimpan...' : 'Tambah target'}
            </button>
          </form>

          <div style={{ marginTop: 22 }}>
            <h3>Targetmu</h3>

            {goals.length > 0 ? (
              goals.map((g) => {
                const percentage = Number(g.jumlah) > 0
                  ? Math.min(
                      100,
                      (Number(g.terkumpul) / Number(g.jumlah)) * 100
                    )
                  : 0;

                return (
                  <div
                    key={g.id}
                    style={{
                      padding: '13px 0',
                      borderBottom: '1px solid #edf1ee',
                    }}
                  >
                    <b>{g.nama}</b>

                    <div className="muted">
                      {money(g.terkumpul)} terkumpul dari{' '}
                      {money(g.jumlah)}
                    </div>

                    <div className="bar">
                      <span
                        style={{
                          width: `${percentage}%`,
                        }}
                      />
                    </div>

                    <form
                      className="actions"
                      onSubmit={(e) => handleSaving(e, g.id)}
                    >
                      <input
                        type="number"
                        min="1"
                        required
                        placeholder="Nominal nabung"
                        value={
                          savingId === Number(g.id)
                            ? savingAmount
                            : ''
                        }
                        onFocus={() => {
                          setSavingId(Number(g.id));
                          setSavingAmount('');
                        }}
                        onChange={(e) => {
                          setSavingId(Number(g.id));
                          setSavingAmount(e.target.value);
                        }}
                        style={{
                          width: 140,
                          border: '1px solid #dce6df',
                          borderRadius: 8,
                          padding: 8,
                        }}
                      />

                      <button
                        className="secondary"
                        type="submit"
                        disabled={loading}
                      >
                        Tambah tabungan
                      </button>
                    </form>
                  </div>
                );
              })
            ) : (
              <p className="muted">
                Belum ada target tabungan.
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
