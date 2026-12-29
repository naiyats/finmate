import Link from 'next/link';
import {getSession} from '@/lib/auth';
import {query} from '@/lib/db';
import {summary} from '@/lib/finance';
import Beranda from './beranda';

export default async function Home(){
  const s=await getSession();

  if(!s)return <>
    <section className="hero">
      <div className="eyebrow">Personal finance companion</div>
      <h1>Atur uang lebih tenang,<br/>mulai dari sekarang.</h1>
      <p>Catat pemasukan dan pengeluaran, atur anggaran, pantau target tabungan, dan ngobrol dengan asisten keuangan pribadi dalam satu tempat.</p>
      <div className="actions"><Link className="btn" href="/daftar">Mulai gratis</Link><Link className="secondary" href="/login">Saya sudah punya akun</Link></div>
    </section>
    <div className="grid">
      <div className="card"><h3>📊 Dashboard</h3><p className="muted">Lihat saldo, ringkasan, dan transaksi terbaru.</p></div>
      <div className="card"><h3>💬 Chat assistant</h3><p className="muted">Tanya cara mengatur uang dan catat transaksi lewat chat.</p></div>
      <div className="card"><h3>🎯 Budget & target</h3><p className="muted">Buat batas pengeluaran dan pantau tabungan.</p></div>
    </div>
  </>;

  const r=await summary(s.uid);
  const recent=await query('SELECT * FROM transaksi WHERE user_id=$1 ORDER BY id DESC LIMIT 5',[s.uid]);
  const goals=await query('SELECT * FROM target WHERE user_id=$1 ORDER BY id DESC LIMIT 1',[s.uid]);
  const week=await query(`SELECT EXTRACT(DOW FROM d)::int AS dow, COALESCE(SUM(t.jumlah),0)::bigint AS total
    FROM generate_series(CURRENT_DATE-6, CURRENT_DATE, interval '1 day') d
    LEFT JOIN transaksi t ON t.tanggal::date=d::date AND t.user_id=$1 AND t.jenis='keluar'
    GROUP BY d ORDER BY d`,[s.uid]);

  const namaHari=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
  const g:any=goals.rows[0];

  return <Beranda
    nama={s.nama}
    saldo={Number(r.saldo)}
    masuk={Number(r.masuk)}
    keluar={Number(r.keluar)}
    hari={week.rows.map((x:any)=>({label:namaHari[x.dow],total:Number(x.total)}))}
    transaksi={recent.rows.map((x:any)=>({
      id:x.id,
      judul:x.kategori,
      ket:x.catatan||new Date(x.tanggal).toLocaleDateString('id-ID'),
      jumlah:Number(x.jumlah),
      tipe:x.jenis
    }))}
    target={g&&{nama:g.nama,terkumpul:Number(g.terkumpul),jumlah:Number(g.jumlah)}}
  />;
}