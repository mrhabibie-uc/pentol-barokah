// Fungsi server Supabase: kirim notifikasi (Web Push) ke HP pembeli.
// Dipanggil aplikasi penjual setiap posisi rombong terkirim ({ jenis: 'lokasi' })
// dan saat status pre-order berubah ({ jenis: 'pesanan', id }).
// Deploy: supabase functions deploy kabar; rahasia VAPID_PUBLIK dan VAPID_RAHASIA lewat supabase secrets set.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type' };
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
webpush.setVapidDetails('https://pentolbarokah.tech', Deno.env.get('VAPID_PUBLIK')!, Deno.env.get('VAPID_RAHASIA')!);

const DEKAT_METER = 400;     // rombong dianggap dekat titik favorit
const MENIT_SEBELUM = 15;    // atau 15 menit sebelum jadwal titik itu

function jarak(a: number, b: number, c: number, d: number) {
  const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(x));
}
const wib = () => new Date(Date.now() + 7 * 3600e3).toISOString();   // 'YYYY-MM-DDTHH:MM...' waktu WIB
const jamTitik = (j: string) => j.replace(':', '.');

// Kirim sekali saja per kunci (misalnya satu titik per hari per HP).
async function sekali(kunci: string) {
  const { error } = await db.from('notif_log').insert({ kunci });
  return !error;
}
async function kirim(l: { endpoint: string; p256dh: string; auth: string }, isi: object) {
  try {
    await webpush.sendNotification({ endpoint: l.endpoint, keys: { p256dh: l.p256dh, auth: l.auth } }, JSON.stringify(isi), { TTL: 1800 });
    return true;
  } catch (e) {
    if ([404, 410].includes((e as { statusCode?: number }).statusCode ?? 0)) await db.from('langganan').delete().eq('endpoint', l.endpoint);
    return false;
  }
}

async function lokasi() {
  const { data: p } = await db.from('penjual').select('nama, jualan, lat, lng, jadwal').eq('id', 1).single();
  if (!p?.jualan) return 0;
  const sekarang = wib(), tgl = sekarang.slice(0, 10), jamNow = sekarang.slice(11, 16);
  const menitNow = +jamNow.slice(0, 2) * 60 + +jamNow.slice(3, 5);
  const { data: semua } = await db.from('langganan').select('*').not('titik', 'is', null);
  let n = 0;
  for (const l of semua ?? []) {
    const [jam, ...nama] = l.titik.split('|'), titik = nama.join('|');
    const t = (p.jadwal as { jam: string; titik: string; lat?: number; lng?: number }[]).find(x => x.jam === jam && x.titik === titik);
    if (!t) continue;
    const selisih = +jam.slice(0, 2) * 60 + +jam.slice(3, 5) - menitNow;
    const m = t.lat != null && p.lat != null ? jarak(p.lat, p.lng, t.lat, t.lng!) : null;
    let isi = '';
    if (m !== null && m <= DEKAT_METER && selisih > -60) isi = `Rombong sudah dekat ${titik}, sekitar ${Math.max(50, Math.round(m / 50) * 50)} m lagi.`;
    else if (selisih >= 0 && selisih <= MENIT_SEBELUM) isi = `Rombong dijadwalkan di ${titik} pukul ${jamTitik(jam)}, ${selisih < 2 ? 'sebentar lagi' : `sekitar ${selisih} menit lagi`}.`;
    if (!isi || !(await sekali(`${l.endpoint}|${tgl}|${l.titik}`))) continue;
    if (await kirim(l, { judul: `${p.nama} hampir sampai`, isi, url: '#/beranda' })) n++;
  }
  return n;
}

const KABAR_PESANAN: Record<string, (t: string, j: string) => string> = {
  disiapkan: (t, j) => `Pesananmu sedang disiapkan. Ambil di ${t}, ${j}.`,
  siap: (t, j) => `Pesananmu siap diambil di ${t}, ${j}.`,
  ditolak: () => 'Maaf, pesananmu tidak bisa dilayani hari ini.'
};
async function pesanan(id: number) {
  const { data: o } = await db.from('pesanan').select('id, wa, titik, jam, status').eq('id', id).single();
  const teks = o && KABAR_PESANAN[o.status];
  if (!teks || !(await sekali(`pesanan|${o.id}|${o.status}`))) return 0;
  const { data: hp } = await db.from('langganan').select('*').eq('wa', o.wa);
  let n = 0;
  for (const l of hp ?? []) if (await kirim(l, { judul: `Pesanan #${o.id}`, isi: teks(o.titik, jamTitik(o.jam)), url: `#/status/${o.id}` })) n++;
  return n;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  // Gateway Supabase sudah memeriksa tanda tangan token; di sini cukup pastikan perannya penjual.
  const token = (req.headers.get('authorization') ?? '').split('.')[1] ?? '';
  let peran = '';
  try { peran = JSON.parse(atob(token.replace(/-/g, '+').replace(/_/g, '/'))).role; } catch { /* token rusak */ }
  if (peran !== 'authenticated') return new Response(JSON.stringify({ message: 'khusus penjual' }), { status: 401, headers: CORS });
  const isi = await req.json().catch(() => ({}));
  const terkirim = isi.jenis === 'pesanan' ? await pesanan(+isi.id) : await lokasi();
  return new Response(JSON.stringify({ terkirim }), { headers: { ...CORS, 'Content-Type': 'application/json' } });
});
