// Bot Telegram pembuat struk (PDF) bergaya pom bensin - untuk Vercel (Node 18+)
// Struk memuat catatan "Dokumen internal ... Bukan bukti pembelian resmi SPBU".

const TOKEN = process.env.BOT_TOKEN;
const SECRET = process.env.WEBHOOK_SECRET || '';
const ALLOWED = (process.env.ALLOWED_CHAT_IDS || '').split(',').map(s => s.trim()).filter(Boolean);
const CFG = {
  nama: process.env.NAMA_USAHA || 'USAHA SAYA',
  alamat: process.env.ALAMAT || 'Jl. Contoh No. 1, Kota',
  telp: process.env.TELP || '(0254) 000000',
  footer: process.env.FOOTER || 'Terima kasih dan selamat jalan',
};

const api = m => `https://api.telegram.org/bot${TOKEN}/${m}`;

async function sendText(chat, text) {
  await fetch(api('sendMessage'), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text }),
  });
}

async function sendPdf(chat, buf, name, caption) {
  const f = new FormData();
  f.append('chat_id', String(chat));
  f.append('caption', caption);
  f.append('document', new Blob([buf], { type: 'application/pdf' }), name);
  await fetch(api('sendDocument'), { method: 'POST', body: f });
}

// ---------- pembuat PDF (tanpa library) ----------
function buildPdf(d) {
  const cols = 40, fs = 8, lh = 10, m = 6;
  const a = x => String(x).replace(/[^\x20-\x7E]/g, '?');
  const LR = (x, y) => { x = a(x); y = a(y); return x + ' '.repeat(Math.max(1, cols - x.length - y.length)) + y; };
  const wrap = x => { x = a(x); const o = []; while (x.length > cols) { let i = x.lastIndexOf(' ', cols); if (i <= 0) i = cols; o.push(x.slice(0, i)); x = x.slice(i).trim(); } o.push(x); return o; };
  const C = x => wrap(x).map(t => ' '.repeat(Math.floor((cols - t.length) / 2)) + t);
  const L = [];
  wrap(d.nama).forEach(t => L.push({ t, b: 1 }));
  wrap(d.alamat).forEach(t => L.push({ t }));
  L.push({ t: 'Telp. ' + a(d.telp) }, { t: '' }, { t: LR(d.tgl, d.jam) }, { t: 'Receipt No.: ' + a(d.no) }, { t: '' });
  L.push({ t: LR('Pump No.', d.pompa) }, { t: LR('Grade', d.produk) }, { t: LR('Volume', d.vol.toFixed(2)) },
         { t: LR('Unit Price', d.harga) }, { t: LR('Amount', d.total), b: 1 }, { t: '' });
  L.push({ t: LR('Vehicle No.', d.kend || 'Not Entered') }, { t: '' });
  wrap(d.footer).forEach(t => L.push({ t }));
  L.push({ t: '' }, { t: '-'.repeat(cols) });
  C('Dokumen internal ' + d.nama + '.').forEach(t => L.push({ t }));
  C('Bukan bukti pembelian resmi SPBU.').forEach(t => L.push({ t }));
  const W = 204, H = m * 2 + L.length * lh;
  const esc = t => t.replace(/[\\()]/g, '\\$&');
  let c = '';
  L.forEach((l, i) => { c += `BT /${l.b ? 'F2' : 'F1'} ${fs} Tf 1 0 0 1 ${m} ${H - m - (i + 1) * lh + 2} Tm (${esc(l.t)}) Tj ET\n`; });
  const o = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${c.length} >>\nstream\n${c}endstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>',
  ];
  let pdf = '%PDF-1.4\n'; const off = [];
  o.forEach((x, i) => { off.push(pdf.length); pdf += `${i + 1} 0 obj\n${x}\nendobj\n`; });
  const xr = pdf.length;
  pdf += `xref\n0 ${o.length + 1}\n0000000000 65535 f \n` + off.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('') +
         `trailer\n<< /Size ${o.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
  return Buffer.from(pdf, 'latin1');
}

// ---------- perintah ----------
const BANTUAN =
`Bot pembuat struk (dokumen internal usaha).

Perintah:
/struk <liter> <harga per liter>
contoh: /struk 3 10000

Dengan detail (pisahkan dengan |):
/struk 3 | 10000 | Bensin A | 2 | B 1234 XY
(liter | harga | produk | no. pompa | no. kendaraan)

Struk berisi catatan bahwa ini bukan bukti pembelian resmi SPBU.`;

function pad(n) { return String(n).padStart(2, '0'); }

function handleStruk(arg) {
  let p;
  if (arg.includes('|')) p = arg.split('|').map(s => s.trim());
  else { const w = arg.split(/\s+/).filter(Boolean); p = [w[0], w[1], w.slice(2).join(' ')]; }
  const vol = Number(String(p[0] || '').replace(',', '.'));
  const harga = Number(String(p[1] || '').replace(/[.,]/g, ''));
  if (!(vol > 0 && vol <= 1000) || !(harga > 0)) return null;
  const t = new Date(Date.now() + 7 * 3600e3); // WIB
  return {
    ...CFG, vol, harga, total: Math.round(vol * harga),
    produk: p[2] || 'Bensin A', pompa: p[3] || '1', kend: p[4] || '',
    tgl: `${pad(t.getUTCDate())}/${pad(t.getUTCMonth() + 1)}/${t.getUTCFullYear()}`,
    jam: `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`,
    no: String(Date.now()).slice(-6),
  };
}

module.exports = async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(200).send('Bot struk aktif');
    if (SECRET && req.headers['x-telegram-bot-api-secret-token'] !== SECRET) return res.status(401).send('unauthorized');
    const msg = (req.body || {}).message;
    if (!msg || !msg.text) return res.status(200).send('ok');
    const chat = msg.chat.id;
    if (ALLOWED.length && !ALLOWED.includes(String(chat))) {
      await sendText(chat, `Akses ditolak. Chat ID Anda: ${chat}`);
      return res.status(200).send('ok');
    }
    const mt = msg.text.trim().match(/^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/);
    if (!mt) { await sendText(chat, 'Ketik /bantuan untuk melihat perintah.'); return res.status(200).send('ok'); }
    const cmd = mt[1].toLowerCase(), arg = mt[2].trim();
    if (cmd === 'start' || cmd === 'bantuan' || cmd === 'help') await sendText(chat, BANTUAN);
    else if (cmd === 'struk') {
      const d = handleStruk(arg);
      if (!d) await sendText(chat, 'Format salah. Contoh: /struk 3 10000\nKetik /bantuan untuk detail.');
      else await sendPdf(chat, buildPdf(d), `struk-${d.no}.pdf`, `${d.vol.toFixed(2)} L x ${d.harga} = ${d.total}`);
    } else await sendText(chat, 'Perintah tidak dikenal. Ketik /bantuan.');
  } catch (e) {
    console.error(e);
  }
  res.status(200).send('ok');
};

module.exports.buildPdf = buildPdf;
