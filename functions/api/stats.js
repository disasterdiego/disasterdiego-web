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
  const S = 'FROM ses WHERE ts BETWEEN ?1 AND ?2', E = 'FROM ev WHERE ts BETWEEN ?1 AND ?2';
  const list = [
    q(`SELECT COUNT(*) n, SUM(CASE WHEN dev = 'móvil' THEN 1 ELSE 0 END) m ${S}`, from, to),
    q(`SELECT COUNT(*) views, COUNT(DISTINCT sid) s ${E} AND t = 'view'`, from, to),
    q(`SELECT SUM(v) ms ${E} AND t = 'leave'`, from, to),
    q(`SELECT COUNT(*) n FROM (SELECT sid FROM ev WHERE ts BETWEEN ?1 AND ?2 AND t = 'view' GROUP BY sid HAVING COUNT(*) = 1)`, from, to),
    // Por horas (UTC): el panel lo pasa a la hora de Madrid
    q(`SELECT CAST(ts / 3600000 AS INTEGER) h, COUNT(*) n ${S} GROUP BY h ORDER BY h`, from, to),
    q(`SELECT CAST(ts / 3600000 AS INTEGER) h, COUNT(*) n ${E} AND t = 'view' GROUP BY h ORDER BY h`, from, to),
    q(`SELECT country k, COUNT(*) n ${S} GROUP BY k ORDER BY n DESC LIMIT 30`, from, to),
    q(`SELECT city k, region, country, AVG(lat) lat, AVG(lon) lon, COUNT(*) n ${S} AND city != '' GROUP BY city, country ORDER BY n DESC LIMIT 40`, from, to),
    q(`SELECT CASE WHEN utm != '' THEN utm || ' (enlace)' WHEN ref = '' THEN 'Directo' ELSE ref END k, COUNT(*) n ${S} GROUP BY k ORDER BY n DESC LIMIT 25`, from, to),
    q(`SELECT dev k, COUNT(*) n ${S} GROUP BY k ORDER BY n DESC`, from, to),
    q(`SELECT br || ' · ' || os k, COUNT(*) n ${S} GROUP BY k ORDER BY n DESC LIMIT 12`, from, to),
    q(`SELECT substr(lang, 1, 2) k, COUNT(*) n ${S} GROUP BY k ORDER BY n DESC LIMIT 12`, from, to),
    q(`SELECT org k, COUNT(*) n ${S} AND org != '' GROUP BY k ORDER BY n DESC LIMIT 25`, from, to),
    // Páginas: vistas, visitantes, tiempo medio (por vista) y hasta dónde bajan
    q(`SELECT r k, SUM(t = 'view') views, COUNT(DISTINCT CASE WHEN t = 'view' THEN sid END) s, SUM(CASE WHEN t = 'leave' THEN v ELSE 0 END) ms, AVG(CASE WHEN t = 'leave' THEN d END) d,
        MAX(CASE WHEN t = 'view' THEN k END) title ${E} AND t IN ('view', 'leave') GROUP BY r ORDER BY views DESC LIMIT 60`, from, to),
    q(`SELECT k, r, COUNT(*) n ${E} AND t = 'video' GROUP BY k, r ORDER BY n DESC LIMIT 25`, from, to),
    q(`SELECT k, COUNT(*) n, COUNT(DISTINCT sid) s ${E} AND t = 'out' GROUP BY k ORDER BY n DESC LIMIT 20`, from, to),
    q(`SELECT k, r, COUNT(*) n ${E} AND t = 'click' AND k != '' GROUP BY k, r ORDER BY n DESC LIMIT 40`, from, to),
    q(`SELECT r k, COUNT(*) n ${E} AND t IN ('click', 'out') GROUP BY r ORDER BY n DESC LIMIT 40`, from, to),
    // Ahora mismo: quien ha dado señal en los últimos 45 s, con la página en la que está
    q(`SELECT s.sid, s.city, s.country, s.dev, s.ref, s.ts, (SELECT r FROM ev WHERE ev.sid = s.sid AND t = 'view' ORDER BY ts DESC LIMIT 1) r FROM ses s WHERE s.last > ?1 ORDER BY s.last DESC LIMIT 30`, now - 45000),
    // Últimas visitas con su recorrido
    q(`SELECT s.sid, s.ts, s.last, s.city, s.region, s.country, s.org, s.dev, s.br, s.os, s.ref, s.utm, s.lang,
        (SELECT group_concat(k, ' → ') FROM (SELECT k FROM ev WHERE ev.sid = s.sid AND t = 'view' ORDER BY ts)) path,
        (SELECT SUM(v) FROM ev WHERE ev.sid = s.sid AND t = 'leave') ms,
        (SELECT group_concat(k, ', ') FROM (SELECT DISTINCT k FROM ev WHERE ev.sid = s.sid AND t = 'out')) outs,
        (SELECT COUNT(*) FROM ev WHERE ev.sid = s.sid AND t = 'video') vids
      FROM ses s WHERE s.ts BETWEEN ?1 AND ?2 ORDER BY s.ts DESC LIMIT 60`, from, to),
  ];
  // Mapa de calor de una página: los clics, separados por pantalla grande y móvil
  if (route) list.push(q(`SELECT e.x, e.y, s.vw FROM ev e JOIN ses s ON s.sid = e.sid WHERE e.ts BETWEEN ?1 AND ?2 AND e.r = ?3 AND e.t IN ('click', 'out') AND e.x IS NOT NULL LIMIT 4000`, from, to, route));
  const R = (await D.batch(list)).map(r => r.results || []);
  const [ses, vw, ms, bounce, hS, hV, countries, cities, refs, devs, brs, langs, orgs, pages, videos, outs, clicks, heatRoutes, online, recent, heat] = R;
  return json({
    now, from, to,
    kpi: { sessions: ses[0]?.n || 0, mobile: ses[0]?.m || 0, views: vw[0]?.views || 0, ms: ms[0]?.ms || 0, bounce: bounce[0]?.n || 0 },
    hours: { s: hS, v: hV }, countries, cities, refs, devs, brs, langs, orgs, pages, videos, outs, clicks, heatRoutes, online, recent, heat: heat || [],
  });
}

export const onRequest = () => json({ error: 'método' }, 405);
