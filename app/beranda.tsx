import Link from 'next/link';

type Props={
  nama:string; saldo:number; masuk:number; keluar:number;
  hari:{label:string;total:number}[];
  transaksi:{id:string|number;judul:string;ket:string;jumlah:number;tipe:'masuk'|'keluar'}[];
  target?:{nama:string;terkumpul:number;jumlah:number};
};

const rp=(n:number)=>(n<0?'-':'')+'Rp'+Math.abs(n).toLocaleString('id-ID');

export default function Beranda({nama,saldo,masuk,keluar,hari,transaksi,target}:Props){
  const max=Math.max(1,...hari.map(h=>h.total));
  return <>
    <h1 className="halo">Halo, {nama}!</h1>
    <p className="sub">Ini ringkasan keuanganmu.</p>
    <div className="dash">
      <section className="saldo">
        <small>Saldo saat ini</small>
        <strong>{rp(saldo)}</strong>
        <div className="duo">
          <div>↓ Pemasukan<b>{rp(masuk)}</b></div>
          <div>↑ Pengeluaran<b>{rp(keluar)}</b></div>
        </div>
        <Link href="/catatan">+ Catat transaksi</Link>
      </section>

      <section className="card">
        <h3>Pengeluaran 7 hari</h3>
        <p className="muted">Total {rp(hari.reduce((a,h)=>a+h.total,0))}</p>
        <div className="cols">{hari.map((h,i)=>
          <div key={i}><div className="col"><span style={{height:`${h.total/max*100}%`}}/></div>{h.label}</div>
        )}</div>
      </section>

      <section className="card">
        <h3>Tanya FinMate 💬</h3>
        <form action="/chat" className="chatform">
          <input name="q" placeholder="Uangku 100rb, gimana aturnya?" required/>
          <button className="btn">Kirim</button>
        </form>
      </section>

      <section className="card">
        <h3>Target tabungan</h3>
        {target?<>
          <p>{target.nama}: {rp(target.terkumpul)} / {rp(target.jumlah)}</p>
          <div className="bar"><span style={{width:`${Math.min(100,target.terkumpul/(target.jumlah||1)*100)}%`}}/></div>
        </>:<p className="muted">Belum ada target. <Link href="/rencana">Buat target</Link></p>}
      </section>

      <section className="card wide">
        <h3>Transaksi terbaru</h3>
        {transaksi.length?transaksi.map(t=>
          <div className="row" key={t.id}>
            <div><b>{t.judul}</b><div className="muted">{t.ket}</div></div>
            <b>{t.tipe==='masuk'?'+':'-'}{rp(t.jumlah)}</b>
          </div>
        ):<p className="muted">Belum ada transaksi.</p>}
      </section>
    </div>
  </>;
}