export const CATEGORIES=['Makan','Transportasi','Belanja','Tagihan','Lainnya'];
export const rupiah=(n:number|string)=>'Rp'+Number(n||0).toLocaleString('id-ID');
export async function summary(uid:string){
 const {query}=await import('./db');
 const totals=await query(`SELECT jenis, COALESCE(SUM(jumlah),0)::bigint AS total FROM transaksi WHERE user_id=$1 GROUP BY jenis`,[uid]);
 const masuk=Number(totals.rows.find(x=>x.jenis==='masuk')?.total||0), keluar=Number(totals.rows.find(x=>x.jenis==='keluar')?.total||0);
 const top=await query(`SELECT kategori,SUM(jumlah)::bigint AS total FROM transaksi WHERE user_id=$1 AND jenis='keluar' GROUP BY kategori ORDER BY total DESC`,[uid]);
 return {masuk,keluar,saldo:masuk-keluar,terbesar:top.rows.map(x=>[x.kategori,Number(x.total)] as [string,number])};
}
const catMap:Record<string,string[]>={Makan:['makan','minum','jajan','kopi','sarapan','nasi'],Transportasi:['transport','bensin','ojek','ojol','parkir','angkot','krl'],Belanja:['belanja','baju','sepatu','skincare'],Tagihan:['tagihan','listrik','pulsa','kuota','kos','wifi']};
function amount(t:string){const m=t.toLowerCase().match(/(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?)\s*(ribu|rb|k|juta|jt)?/);if(!m)return 0;let n=Number(m[1].replace(/\./g,'').replace(',','.'));n*=({ribu:1000,rb:1000,k:1000,juta:1e6,jt:1e6} as Record<string,number>)[m[2]||'']||1;return n>=100&&n<=1e12?Math.round(n):0;}
export function parseTransactions(message:string){
 const t=message.toLowerCase().trim(); if(/\?|\b(mau|akan|harus|perlu|pengen|pingin|ingin|rencana|bakal|kalau|kalo|misal|gimana|bagaimana|berapa|cukup|bisa|boleh|belum|jangan|target|nabung|atur|saran|tips|seminggu|sebulan)\b/.test(t)&&!t.startsWith('catat'))return [];
 const out:any[]=[]; let last='';
 for(const part of message.split(/,\s+|\s+(?:dan|terus|lalu|sama)\s+|;|\n/i)){const p=part.toLowerCase(),n=amount(p);if(!n)continue;
 let category=Object.entries(catMap).find(([,words])=>words.some(w=>p.includes(w)))?.[0]||'Lainnya';
 let kind=/\b(dapat|dapet|terima|dikasih|gaji|kiriman|pemasukan|masuk|bonus)\b/.test(p)?'masuk':/\b(beli|membeli|bayar|jajan|habis|keluar|pengeluaran|isi|ongkos|sewa)\b/.test(p)||category!=='Lainnya'?'keluar':t.startsWith('catat')?'keluar':last;
 if(!kind)continue;last=kind;if(kind==='masuk')category='Pemasukan';else if(category==='Lainnya'&&/\b(beli|membeli)\b/.test(p))category='Belanja';out.push({jenis:kind,kategori:category,jumlah:n,catatan:part.trim().slice(0,100)});
 }return out;
}
export function ruleReply(message:string,r:any,history:string[]){
 const t=message.toLowerCase().trim(),n=amount(t),trx=parseTransactions(message);
 if(trx.length){let saldo=r.saldo;const lines=trx.map(x=>{saldo+=x.jenis==='masuk'?x.jumlah:-x.jumlah;return `• ${x.jenis==='masuk'?'Pemasukan':'Pengeluaran '+x.kategori}: ${rupiah(x.jumlah)}`});return {text:`Sudah dicatat ✅\n${lines.join('\n')}\nSaldo sekarang: ${rupiah(saldo)}\nSalah catat? Ketik: batal`,transactions:trx};}
 if(t.startsWith('catat'))return {text:'Nominalnya berapa? Contoh: catat makan 15rb',transactions:[]};
 if(/\b(tips|hemat|irit|boros)\b/.test(t))return {text:'Tips hemat:\n• Catat semua pengeluaran, sekecil apa pun\n• Sisihkan tabungan di awal\n• Masak atau bawa bekal kalau bisa\n• Tunggu 1 hari sebelum membeli barang yang tidak mendesak.',transactions:[]};
 if(n&&/\b(saldo|kondisi|keuangan|laporan|pengeluaran|pemasukan|sisa)\b/.test(t))return {text:`Kondisi keuanganmu:\n• Pemasukan: ${rupiah(r.masuk)}\n• Pengeluaran: ${rupiah(r.keluar)}\n• Saldo: ${rupiah(r.saldo)}`,transactions:[]};
 if(/\b(saldo|kondisi|keuangan|laporan|pengeluaran|pemasukan|sisa)\b/.test(t))return {text:`Kondisi keuanganmu:\n• Pemasukan: ${rupiah(r.masuk)}\n• Pengeluaran: ${rupiah(r.keluar)}\n• Saldo: ${rupiah(r.saldo)}${r.terbesar?.length?`\nPaling banyak keluar untuk ${r.terbesar[0][0]}: ${rupiah(r.terbesar[0][1])}.`:''}`,transactions:[]};
 if(n){const days=/bulan/.test(t)?30:(t.match(/(\d+)\s*hari/)?.[1]?Number(t.match(/(\d+)\s*hari/)![1]):7);const food=Math.floor(n*.5),transport=Math.floor(n*.2),saving=Math.floor(n*.2),other=n-food-transport-saving;return {text:`Oke! Saran pembagian ${rupiah(n)} untuk ${days} hari:\n• Makan: ${rupiah(food)} (sekitar ${rupiah(Math.floor(food/days))}/hari)\n• Transportasi: ${rupiah(transport)}\n• Kebutuhan lain: ${rupiah(other)}\n• Tabungan: ${rupiah(saving)}\nJangan lupa catat pengeluaranmu, ya! 😊`,transactions:[]};}
 if(/\b(halo|hai|hi|pagi|siang|sore|malam)\b/.test(t))return {text:'Halo! 👋 Berapa uang yang kamu miliki saat ini?',transactions:[]};
 return {text:'Aku belum paham. Coba:\n• Uang aku 100rb untuk seminggu\n• beli buku 20rb (otomatis dicatat)\n• dapat uang 50rb\n• berapa saldo aku?\n• kasih tips hemat',transactions:[]};
}