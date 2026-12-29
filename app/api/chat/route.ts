import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { summary, ruleReply } from '@/lib/finance';
import { askGemini } from '@/lib/gemini';
export async function GET() {
  try {
    const s = await getSession();
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rows = await query(
      'SELECT id,pengirim,pesan,waktu FROM (SELECT * FROM chat WHERE user_id=$1 ORDER BY id DESC LIMIT 50) c ORDER BY id',
      [s.uid]
    );
    return NextResponse.json({ messages: rows.rows });
  } catch (err) {
    console.error('GET /api/chat error:', err);
    return NextResponse.json({ error: 'Gagal memuat chat.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const s = await getSession();
    if (!s) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { message } = await req.json();
    const msg = String(message || '').trim().slice(0, 500);
    if (!msg) return NextResponse.json({ error: 'Pesan kosong' }, { status: 400 });

    const old = (await query(
      'SELECT pengirim,pesan FROM (SELECT * FROM chat WHERE user_id=$1 ORDER BY id DESC LIMIT 20) c ORDER BY id',
      [s.uid]
    )).rows;

    let answer = '';

    if (['batal', 'hapus terakhir'].includes(msg.toLowerCase())) {
      const deleted = await query(
        "DELETE FROM transaksi WHERE id=(SELECT id FROM transaksi WHERE user_id=$1 AND catatan LIKE 'chat:%' ORDER BY id DESC LIMIT 1) RETURNING id",
        [s.uid]
      );
      answer = deleted.rows.length
        ? 'Oke, catatan terakhir sudah dibatalkan.'
        : 'Tidak ada catatan chat yang bisa dibatalkan.';
    } else {
      const r = await summary(s.uid);
      const result = ruleReply(
        msg,
        r,
        old.filter(x => x.pengirim === 'user').map(x => x.pesan)
      );

      for (const x of result.transactions) {
        await query(
          'INSERT INTO transaksi(user_id,jenis,kategori,jumlah,catatan) VALUES($1,$2,$3,$4,$5)',
          [s.uid, x.jenis, x.kategori, x.jumlah, 'chat: ' + x.catatan]
        );
      }

      answer = result.text;

      // Pesan yang bukan transaksi dijawab AI
      if (!result.transactions.length) {
        try {
          const ai = await askGemini(msg, old, r);
          if (ai) answer = ai;
          else console.error('Gemini kosong. API key ada?', !!process.env.GEMINI_API_KEY);
        } catch (err) {
          console.error('Gemini error:', err);
        }
      }
    }

    await query(
      'INSERT INTO chat(user_id,pengirim,pesan) VALUES($1,$2,$3),($1,$4,$5)',
      [s.uid, 'user', msg, 'bot', answer]
    );

    return NextResponse.json({ answer });
  } catch (err) {
    console.error('POST /api/chat error:', err);
    return NextResponse.json({ error: 'Server error, coba lagi.' }, { status: 500 });
  }
}