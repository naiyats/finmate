import './globals.css';
import Link from 'next/link';
import {getSession,destroySession} from '@/lib/auth';
import {redirect} from 'next/navigation';
import Nav from './nav';

export const metadata={title:'FinMate — Asisten Keuangan Pribadi',description:'Kelola uang, budget, tabungan, dan konsultasi keuangan pribadi.'};

async function logout(){'use server';await destroySession();redirect('/login');}

export default async function RootLayout({children}:{children:React.ReactNode}){
  const s=await getSession();
  return <html lang="id"><body>
    {s?<>
      <Nav/>
      <div className="shell">
        <header className="head">
          <div className="logo">💰</div>
          <div><b>FinMate Assistant</b><small>Asisten keuangan pribadi</small></div>
          <form action={logout}><button className="out">Keluar</button></form>
        </header>
        <main>{children}</main>
      </div>
    </>:<>
      <header className="top"><Link href="/" className="brand">💰 FinMate</Link><nav><Link href="/login">Masuk</Link><Link href="/daftar" className="nav-cta">Daftar</Link></nav></header>
      <main className="wrap">{children}</main>
    </>}
  </body></html>;
}