// /api/stats · Lo que enseña el panel (/panel/). Solo responde con la clave del panel en la
// cabecera x-key. La clave no está en el repositorio: aquí va solo su huella (SHA-256), de la que no
// se puede sacar. Si algún día se pone el secreto PANEL_KEY en Cloudflare Pages, manda ese.
import { ensure } from './e.js';

const PANEL_HASH = '6013ff5c7466b93b3c0cdeb6e6ef00a6a97d07851bf8b10f7da592841e899e8a';
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

// Comparación sin atajos (no deja adivinar la clave por el tiempo de respuesta)
const same = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

export async function onRequestGet({ request, env }) {
  const given = (request.headers.get('x-key') || '').slice(0, 200);
  const good = env.PANEL_KEY ? same(given, env.PANEL_KEY) : same(await sha(given), PANEL_HASH);
  if (!good) {
    await new Promise(r => setTimeout(r, 600));
    return json({ error: 'clave' }, 401);
  }
  if (!env.DB) return json({ setup: true }, 503);
  await ensure(env.DB);
  const url = new URL(request.url), now = Date.now();
  const from = +url.searchParams.get('from') || now - 7 * 864e5, to = +url.searchParams.get('to') || now;
  const route = url.searchParams.get('route') || '';
  const D = env.DB, q = (sql, ...a) => D.prepare(sql).bind(...a);
  const HEAT = `SELECT e.x, e.y, s.vw FROM ev e JOIN ses s ON s.sid = e.sid WHERE e.ts BETWEEN ?1 AND ?2 AND e.r = ?3 AND e.t IN ('click', 'out') AND e.x IS NOT NULL LIMIT 4000`;
  // Solo el mapa de calor (al elegir otra página en el panel): una consulta en vez de todas
  if (url.searchParams.get('only') === 'heat') {
    const h = await q(HEAT, from, to, route).all();
    return json({ route, heat: h.results || [], rows: h.meta?.rows_read });
  }
  const S = 'FROM ses WHERE ts BETWEEN ?1 AND ?2', E = 'FROM ev WHERE ts BETWEEN ?1 AND ?2';
  // D1 cobra por fila leída: los eventos se recorren dos veces y de ahí sale todo (antes, nueve)
  const res = await D.batch([
    // Por tipo, página y (en clics y vídeos) etiqueta
    q(`SELECT t, r, CASE WHEN t IN ('click', 'video') THEN k ELSE '' END g, COUNT(*) n, COUNT(DISTINCT sid) s, SUM(v) ms, AVG(d) d, MAX(k) title
        ${E} AND t IN ('view', 'leave', 'click', 'out', 'video') GROUP BY t, r, g`, from, to),
    // Por visita y hora (UTC; el panel lo pasa a la hora de Madrid): vistas y salidas
    q(`SELECT sid, t, CAST(ts / 3600000 AS INTEGER) h, CASE WHEN t = 'out' THEN k ELSE '' END g, COUNT(*) n ${E} AND t IN ('view', 'out') GROUP BY sid, t, h, g`, from, to),
    q(`SELECT CAST(ts / 3600000 AS INTEGER) h, COUNT(*) n ${S} GROUP BY h ORDER BY h`, from, to),
    q(`SELECT city k, region, country, COUNT(*) n ${S} GROUP BY city, country`, from, to),
    q(`SELECT CASE WHEN utm != '' THEN utm || ' (enlace)' WHEN ref = '' THEN 'Directo' ELSE ref END k, COUNT(*) n ${S} GROUP BY k ORDER BY n DESC LIMIT 25`, from, to),
    q(`SELECT dev, br, os, COUNT(*) n ${S} GROUP BY dev, br, os`, from, to),
    q(`SELECT substr(lang, 1, 2) k, COUNT(*) n ${S} GROUP BY k ORDER BY n DESC LIMIT 12`, from, to),
    q(`SELECT org k, COUNT(*) n ${S} AND org != '' GROUP BY k ORDER BY n DESC LIMIT 25`, from, to),
    // Ahora mismo: quien ha dado señal en los últimos 45 s, con la página en la que está
    q(`SELECT s.sid, s.city, s.country, s.dev, s.ref, s.ts, (SELECT r FROM ev WHERE ev.sid = s.sid AND t = 'view' ORDER BY ts DESC LIMIT 1) r FROM ses s WHERE s.last > ?1 ORDER BY s.last DESC LIMIT 30`, now - 45000),
    // Últimas visitas y, aparte, sus eventos (el recorrido se monta aquí abajo)
    q(`SELECT sid, ts, last, city, region, country, org, dev, br, os, ref, utm, lang ${S} ORDER BY ts DESC LIMIT 60`, from, to),
    q(`SELECT sid, t, k, v FROM ev WHERE sid IN (SELECT sid ${S} ORDER BY ts DESC LIMIT 60) AND t IN ('view', 'leave', 'out', 'video') ORDER BY ts, id`, from, to),
  ]);
  let rows = res.reduce((a, r) => a + (r.meta?.rows_read || 0), 0);
  const [byPage, bySid, hS, places, refs, sys, langs, orgs, online, recent, recentEv] = res.map(r => r.results || []);

  const add = (m, k, n, more) => { const o = m.get(k); if (o) o.n += n; else m.set(k, { k, n, ...more }); };
  const top = (list, max, f = 'n') => list.sort((a, b) => b[f] - a[f]).slice(0, max);

  // Páginas: vistas, visitantes, tiempo y hasta dónde bajan
  const pg = new Map(), hr = new Map(), clicks = [], videos = [];
  let views = 0, ms = 0;
  for (const x of byPage) {
    if (x.t === 'view' || x.t === 'leave') {
      const p = pg.get(x.r) || { k: x.r, views: 0, s: 0, ms: 0, d: null, title: null };
      if (x.t === 'view') { p.views = x.n; p.s = x.s; p.title = x.title; views += x.n; } else { p.ms = x.ms || 0; p.d = x.d; ms += x.ms || 0; }
      pg.set(x.r, p);
    } else if (x.t === 'video') videos.push({ k: x.g, r: x.r, n: x.n });
    else { add(hr, x.r, x.n); if (x.t === 'click' && x.g) clicks.push({ k: x.g, r: x.r, n: x.n }); }
  }
  // Vistas por hora, visitas de una sola página y salidas (con cuántas personas)
  const hv = new Map(), per = new Map(), out = new Map();
  for (const x of bySid) {
    if (x.t === 'view') { hv.set(x.h, (hv.get(x.h) || 0) + x.n); per.set(x.sid, (per.get(x.sid) || 0) + x.n); }
    else { const o = out.get(x.g) || { k: x.g, n: 0, who: new Set() }; o.n += x.n; o.who.add(x.sid); out.set(x.g, o); }
  }
  const countries = new Map(), devs = new Map(), brs = new Map();
  let sessions = 0, mobile = 0;
  for (const x of places) add(countries, x.country, x.n);
  for (const x of sys) { sessions += x.n; if (x.dev === 'móvil') mobile += x.n; add(devs, x.dev, x.n); add(brs, `${x.br} · ${x.os}`, x.n); }
  const visit = new Map(recent.map(r => [r.sid, Object.assign(r, { path: [], ms: 0, outs: new Set(), vids: 0 })]));
  for (const x of recentEv) {
    const r = visit.get(x.sid);
    if (!r) continue;
    if (x.t === 'view') r.path.push(x.k); else if (x.t === 'leave') r.ms += x.v || 0; else if (x.t === 'out') r.outs.add(x.k); else r.vids++;
  }
  for (const r of recent) { r.path = r.path.join(' → '); r.outs = [...r.outs].join(', '); }

  // Mapa de calor: los clics de la página elegida o, si no hay, de la que más tiene
  const heatRoutes = top([...hr.values()], 40), heatRoute = route && heatRoutes.some(r => r.k === route) ? route : heatRoutes.find(r => r.k)?.k || '';
  let heat = [];
  if (heatRoute) { const h = await q(HEAT, from, to, heatRoute).all(); heat = h.results || []; rows += h.meta?.rows_read || 0; }

  return json({
    now, from, to, rows,
    kpi: { sessions, mobile, views, ms, bounce: [...per.values()].filter(n => n === 1).length },
    hours: { s: hS, v: [...hv].map(([h, n]) => ({ h, n })).sort((a, b) => a.h - b.h) },
    countries: top([...countries.values()], 30), cities: top(places.filter(x => x.k), 40), refs, devs: top([...devs.values()], 10), brs: top([...brs.values()], 12), langs, orgs,
    pages: top([...pg.values()], 60, 'views'), videos: top(videos, 25), outs: top([...out.values()].map(o => ({ k: o.k, n: o.n, s: o.who.size })), 20), clicks: top(clicks, 40),
    heatRoutes, heatRoute, online, recent, heat,
  });
}

export const onRequest = () => json({ error: 'método' }, 405);
