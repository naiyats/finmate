'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';

const menu=[['/','🏠','Beranda'],['/chat','💬','Chatbot'],['/catatan','📝','Catatan'],['/rencana','🎯','Rencana'],['/laporan','📊','Laporan']];

export default function Nav(){
  const path=usePathname();
  return <aside className="side">{menu.map(([href,icon,label])=>
    <Link key={href} href={href} className={path===href?'active':''}><span>{icon}</span>{label}</Link>
  )}</aside>;
}