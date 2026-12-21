// /api/e · Recibe las tandas de js/stats.js y las guarda en la base de datos D1 (enlace «DB»).
// No guarda la IP: Cloudflare ya dice de qué país, región y ciudad viene cada visita. Si la base de
// datos aún no está enlazada, responde 204 y no hace nada (la web no se entera).

// Las tablas se crean solas la primera vez (una vez por proceso)
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS ev (id INTEGER PRIMARY KEY, ts INTEGER NOT NULL, sid TEXT, t TEXT, r TEXT, k TEXT, x REAL, y REAL, v INTEGER, d INTEGER)',
  "CREATE TABLE IF NOT EXISTS ses (sid TEXT PRIMARY KEY, ts INTEGER, last INTEGER, ref TEXT DEFAULT '', utm TEXT DEFAULT '', country TEXT, region TEXT, city TEXT, lat REAL, lon REAL, org TEXT, dev TEXT, br TEXT, os TEXT, lang TEXT, sw INTEGER, sh INTEGER, vw INTEGER, vh INTEGER, dark INTEGER)",
  'CREATE INDEX IF NOT EXISTS ev_ts ON ev (ts)', 'CREATE INDEX IF NOT EXISTS ev_sid ON ev (sid)',
  'CREATE INDEX IF NOT EXISTS ses_ts ON ses (ts)', 'CREATE INDEX IF NOT EXISTS ses_last ON ses (last)',
];
let ready = null;
export const ensure = db => (ready ||= db.batch(SCHEMA.map(q => db.prepare(q))).catch(e => { ready = null; throw e; }));

const TYPES = new Set(['view', 'leave', 'click', 'out', 'video', 'hb', 'bye']);
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly|whatsapp|python|curl|wget|go-http|java\//i;
const s = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const n = v => (Number.isFinite(+v) ? +v : null);

function ua(u) {
  const dev = /iPad|Tablet/i.test(u) ? 'tablet' : /Mobi|Android|iPhone/i.test(u) ? 'móvil' : 'ordenador';
  const br = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung' : /Firefox|FxiOS/.test(u) ? 'Firefox'
    : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Otro';
  const os = /iPhone|iPad|iPod/.test(u) ? 'iOS' : /Android/.test(u) ? 'Android' : /Mac OS X/.test(u) ? 'macOS' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : 'Otro';
  return { dev, br, os };
}

export async function onRequestPost({ request, env }) {
  const done = new Response(null, { status: 204 });
  if (!env.DB) return done;
  const u = request.headers.get('user-agent') || '';
  if (BOT.test(u)) return done;
  let b;
  try { const txt = await request.text(); if (txt.length > 32000) return done; b = JSON.parse(txt); } catch { return done; }
  const sid = s(b.sid, 24);
  if (!sid || !Array.isArray(b.ev)) return done;
  const ev = b.ev.filter(e => e && TYPES.has(e.t)).slice(0, 80);
  if (!ev.length) return done;

  await ensure(env.DB);
  const now = Date.now();
  // La hora la pone el servidor: se respeta el orden y la separación que trae la tanda
  const last = Math.max(...ev.map(e => n(e.ts) || 0));
  const at = e => Math.min(now, now - Math.max(0, Math.min(600000, last - (n(e.ts) || last))));
  const cf = request.cf || {};
  const { dev, br, os } = ua(u);
  let ref = '';
  try { if (b.ref) { const h = new URL(b.ref).hostname.replace(/^www\./, ''); if (!h.endsWith('disasterdiego.com') && !h.endsWith('pages.dev')) ref = h; } } catch {}

  const st = [env.DB.prepare(`INSERT INTO ses (sid, ts, last, ref, utm, country, region, city, lat, lon, org, dev, br, os, lang, sw, sh, vw, vh, dark)
    VALUES (?1, ?2, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19)
    ON CONFLICT(sid) DO UPDATE SET last = excluded.last,
      ref = CASE WHEN ses.ref = '' THEN excluded.ref ELSE ses.ref END,
      utm = CASE WHEN ses.utm = '' THEN excluded.utm ELSE ses.utm END,
      vw = COALESCE(ses.vw, excluded.vw), vh = COALESCE(ses.vh, excluded.vh)`)
    .bind(sid, now, ref, s(b.utm, 60), s(cf.country, 4), s(cf.region, 60), s(cf.city, 60), n(cf.latitude), n(cf.longitude), s(cf.asOrganization, 80),
      dev, br, os, s(b.lang, 16), n(b.sw), n(b.sh), n(b.vw), n(b.vh), b.dark ? 1 : 0)];
  for (const e of ev) {
    if (e.t === 'hb') continue;
    if (e.t === 'bye') { st.push(env.DB.prepare('UPDATE ses SET last = ?1 WHERE sid = ?2').bind(now - 60000, sid)); continue; }
    st.push(env.DB.prepare('INSERT INTO ev (ts, sid, t, r, k, x, y, v, d) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(at(e), sid, e.t, s(e.r, 80), s(e.k, 90), n(e.x), n(e.y), n(e.v), n(e.d)));
  }
  await env.DB.batch(st);
  return done;
}

export const onRequest = () => new Response('Method not allowed', { status: 405 });
