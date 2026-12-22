// PANEL · pide /api/stats con la clave guardada en este navegador y lo pinta. Solo al darle a refrescar.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'dd-panel-key';
// Quien entra al panel deja de contar en las analíticas de la web (es su navegador)
try { localStorage.setItem('dd-yo', '1'); } catch {}

const TZ = 'Europe/Madrid';
const fmtN = n => new Intl.NumberFormat('es-ES').format(n || 0);
const region = (() => { try { return new Intl.DisplayNames(['es'], { type: 'region' }); } catch { return null; } })();
const langName = (() => { try { return new Intl.DisplayNames(['es'], { type: 'language' }); } catch { return null; } })();
const flag = c => (c && /^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map(ch => 127397 + ch.charCodeAt(0))) : '·');
const country = c => (c === 'T1' ? 'Tor' : c && region ? region.of(c) : c || '¿?');
const dur = ms => { const s = Math.round((ms || 0) / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min`; };
const hourParts = ts => { const p = new Intl.DateTimeFormat('es-ES', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(ts); const g = t => p.find(x => x.type === t)?.value; return { day: `${g('year')}-${g('month')}-${g('day')}`, hour: +g('hour'), wd: g('weekday') }; };
const when = ts => {
  const d = Date.now() - ts;
  if (d < 60e3) return 'ahora';
  if (d < 3600e3) return `hace ${Math.round(d / 60e3)} min`;
  return new Intl.DateTimeFormat('es-ES', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(ts);
};
const pageName = (r, titles) => titles[r] || (r === 'home' ? 'Home' : r);

let range = '7', timer = 0, busy = false, failed = false, heatRoute = '', heatDev = 'd', titles = {};

function bars(el, rows, label, opts = {}) {
  if (!rows.length) { el.innerHTML = '<li class="empty">Aún nada</li>'; return; }
  const max = Math.max(...rows.map(r => r.n));
  el.innerHTML = rows.slice(0, opts.max || 10).map(r => `<li style="--w:${(r.n / max * 100).toFixed(1)}%"><span>${label(r)}</span>${opts.extra ? `<em>${opts.extra(r)}</em>` : ''}<b>${fmtN(r.n)}</b></li>`).join('');
}

function kpis(k) {
  const pages = k.sessions ? k.views / k.sessions : 0;
  const items = [
    ['Visitas', fmtN(k.sessions)], ['Páginas vistas', fmtN(k.views)], ['Tiempo medio', dur(k.sessions ? k.ms / k.sessions : 0)],
    ['Páginas por visita', pages.toFixed(1).replace('.', ',')], ['Se van tras una', `${k.sessions ? Math.round(k.bounce / k.sessions * 100) : 0} %`], ['Desde el móvil', `${k.sessions ? Math.round(k.mobile / k.sessions * 100) : 0} %`],
  ];
  $('#kpis').innerHTML = items.map(([a, b]) => `<div class="kpi"><small>${a}</small><b>${b}</b></div>`).join('');
}

// Barras por día (visitas) con las páginas vistas detrás, en hora de Madrid
function days(d) {
  const nDays = range === 'day' ? 1 : Math.min(+range, 60);
  const today = hourParts(Date.now()).day;
  const keys = [];
  for (let i = nDays - 1; i >= 0; i--) keys.push(hourParts(Date.now() - i * 864e5).day);
  if (range === 'day') {
    // Hoy: por horas
    const S = new Array(24).fill(0), V = new Array(24).fill(0);
    d.hours.s.forEach(h => { const p = hourParts(h.h * 36e5); if (p.day === today) S[p.hour] += h.n; });
    d.hours.v.forEach(h => { const p = hourParts(h.h * 36e5); if (p.day === today) V[p.hour] += h.n; });
    return draw(S.map((n, i) => ({ l: `${i}h`, s: n, v: V[i] })));
  }
  const S = Object.fromEntries(keys.map(k => [k, 0])), V = { ...S };
  d.hours.s.forEach(h => { const k = hourParts(h.h * 36e5).day; if (k in S) S[k] += h.n; });
  d.hours.v.forEach(h => { const k = hourParts(h.h * 36e5).day; if (k in V) V[k] += h.n; });
  draw(keys.map(k => ({ l: k.slice(8) + '/' + k.slice(5, 7), s: S[k], v: V[k] })));
}
function draw(rows) {
  const el = $('#days'), W = el.clientWidth || 600, H = 220, pad = 18, n = rows.length;
  const max = Math.max(1, ...rows.map(r => Math.max(r.s, r.v)));
  const bw = (W - 30) / n, step = Math.ceil(n / 16);
  const y = v => H - pad - (v / max) * (H - pad - 10);
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${[.25, .5, .75, 1].map(f => `<line x1="30" x2="${W}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="rgb(17 17 17 / .06)"/><text x="0" y="${y(max * f) + 3}">${Math.round(max * f)}</text>`).join('')}
    ${rows.map((r, i) => { const x = 30 + i * bw, w = Math.max(2, bw * .62); return `<rect class="b2" x="${x + (bw - w) / 2 - 2}" y="${y(r.v)}" width="${w + 4}" height="${H - pad - y(r.v)}" rx="3"/><rect class="b" data-i="${i}" x="${x + (bw - w) / 2}" y="${y(r.s)}" width="${w}" height="${H - pad - y(r.s)}" rx="3"/>${i % step === 0 ? `<text x="${x + bw / 2}" y="${H - 2}" text-anchor="middle">${r.l}</text>` : ''}`; }).join('')}
  </svg><span class="tip"></span>`;
  const tip = el.querySelector('.tip');
  el.querySelector('svg').addEventListener('pointermove', e => {
    const b = e.target.closest('.b');
    if (!b) { tip.style.opacity = 0; return; }
    const r = rows[+b.dataset.i], bb = b.getBoundingClientRect(), eb = el.getBoundingClientRect();
    tip.textContent = `${r.l} · ${r.s} visitas · ${r.v} páginas`;
    tip.style.left = `${bb.left - eb.left + bb.width / 2}px`; tip.style.top = `${bb.top - eb.top}px`; tip.style.opacity = 1;
  });
  el.querySelector('svg').addEventListener('pointerleave', () => { tip.style.opacity = 0; });
}

function week(d) {
  const W = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'], M = W.map(() => new Array(24).fill(0));
  d.hours.s.forEach(h => { const p = hourParts(h.h * 36e5), i = W.indexOf(p.wd.replace('.', '')); if (i >= 0) M[i][p.hour] += h.n; });
  const max = Math.max(1, ...M.flat());
  $('#week').innerHTML = '<span></span>' + Array.from({ length: 24 }, (_, h) => `<b>${h % 6 === 0 ? h : ''}</b>`).join('')
    + M.map((row, i) => `<span>${W[i]}</span>` + row.map((n, h) => `<i style="--a:${n ? (.08 + .92 * n / max).toFixed(2) : .04}" title="${W[i]} ${h}h · ${n} visitas"></i>`).join('')).join('');
}

function donut(el, rows) {
  const total = rows.reduce((a, r) => a + r.n, 0);
  if (!total) { el.innerHTML = '<p class="empty">Aún nada</p>'; return; }
  const C = ['#111', 'rgb(17 17 17 / .45)', 'rgb(17 17 17 / .18)', '#ff4a1c'], R = 15.9155;
  let off = 0;
  const segs = rows.map((r, i) => { const p = r.n / total * 100, s = `<circle r="${R}" cx="20" cy="20" fill="none" stroke="${C[i % 4]}" stroke-width="7" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${-off}"/>`; off += p; return s; });
  el.innerHTML = `<svg viewBox="0 0 40 40">${segs.join('')}</svg><ul>${rows.map((r, i) => `<li><i style="--c:${C[i % 4]}"></i>${esc(r.k)} <small>${Math.round(r.n / total * 100)} %</small></li>`).join('')}</ul>`;
}

function pages(rows) {
  if (!rows.length) { $('#pages').innerHTML = '<p class="empty">Aún nada</p>'; return; }
  $('#pages').innerHTML = '<div class="h"><span>Página</span><span>Vistas</span><span>Personas</span><span>Tiempo</span><span>Bajan</span></div>'
    + rows.filter(r => r.views).slice(0, 18).map(r => `<div><span title="${esc(r.k)}">${esc(pageName(r.k, titles))}</span><span>${fmtN(r.views)}</span><span>${fmtN(r.s)}</span><span>${dur(r.ms / Math.max(1, r.views))}</span><span>${r.d == null ? '—' : Math.round(r.d) + ' %'}<i style="--d:${Math.round(r.d || 0)}%"></i></span></div>`).join('');
}

function visits(rows) {
  if (!rows.length) { $('#visits').innerHTML = '<li class="empty">Aún nadie. En cuanto entre alguien, sale aquí.</li>'; return; }
  $('#visits').innerHTML = rows.map(v => {
    const place = [v.city, v.country ? country(v.country) : ''].filter(Boolean).join(', ') || 'Sin ubicación';
    const from = v.utm ? `${v.utm} (enlace)` : v.ref || 'Directo';
    const path = (v.path || '').split(' → ').filter(Boolean).map(p => `<span>${esc(p || 'Home')}</span>`).join('→ ');
    const outs = (v.outs || '').split(', ').filter(Boolean).map(o => `<b class="hot">${esc(o)}</b>`).join('');
    return `<li><time>${when(v.ts)}</time><div class="who"><b>${flag(v.country)} ${esc(place)}</b><small>${esc(v.dev)} · ${esc(v.br)} · ${esc(v.os)}</small><small>${esc(v.org || '')}</small></div>
      <div class="path">${path || '<small>—</small>'}</div><div class="tags"><b>${esc(from)}</b><b>${dur(v.ms)}</b>${v.vids ? `<b>${v.vids} vídeo${v.vids > 1 ? 's' : ''}</b>` : ''}${outs}</div></li>`;
  }).join('');
}

function online(rows) {
  $('#now').innerHTML = rows.length ? rows.map(o => `<li><span>${flag(o.country)} ${esc(o.city || country(o.country))} <em>· ${esc(o.dev)}</em></span><em>${esc(pageName(o.r || 'home', titles))}</em></li>`).join('') : '<li class="empty" style="grid-template-columns:1fr">No había nadie</li>';
}

// Mapa de calor: la página de fondo (la propia web, sin contar la visita) y los clics encima
function heatSetup(d) {
  const sel = $('#heat-route');
  const opts = d.heatRoutes.map(r => r.k);
  if (!heatRoute || !opts.includes(heatRoute)) heatRoute = opts[0] || '';
  sel.innerHTML = opts.length ? d.heatRoutes.map(r => `<option value="${esc(r.k)}"${r.k === heatRoute ? ' selected' : ''}>${esc(pageName(r.k, titles))} · ${r.n} clics</option>`).join('') : '<option>Aún sin clics</option>';
}
let frameFor = '';
function heatDraw(points) {
  const stage = $('#heat-stage'), cv = $('#heat-cv'), fr = $('#heat-frame');
  const mob = heatDev === 'm', vw = mob ? 390 : 1440, vh = mob ? 844 : 900;
  const pts = points.filter(p => (mob ? (p.vw || 0) < 820 : (p.vw || 1440) >= 820));
  $('#heat-n').textContent = `${pts.length} clics`;
  const maxW = Math.min(stage.parentElement.clientWidth - 36, mob ? 360 : 1100), k = maxW / vw;
  stage.style.width = `${vw * k}px`; stage.style.height = `${vh * k}px`;
  for (const el of [fr, cv]) { el.style.width = `${vw}px`; el.style.height = `${vh}px`; el.style.transform = `scale(${k})`; }
  const src = `/?intro=quick&yo=1#/${heatRoute === 'home' ? '' : heatRoute}`;
  if (heatRoute && frameFor !== src + heatDev) { frameFor = src + heatDev; try { sessionStorage.setItem('dd-seen', '1'); } catch {} fr.src = src; }
  cv.width = vw; cv.height = vh;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, vw, vh);
  // Intensidad acumulada en gris y luego coloreada (de transparente a naranja y a blanco)
  const off = document.createElement('canvas'); off.width = vw; off.height = vh;
  const o = off.getContext('2d'), R = mob ? 26 : 34;
  for (const p of pts) {
    const g = o.createRadialGradient(p.x * vw, p.y * vh, 0, p.x * vw, p.y * vh, R);
    g.addColorStop(0, 'rgba(0,0,0,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = g; o.fillRect(p.x * vw - R, p.y * vh - R, R * 2, R * 2);
  }
  const img = o.getImageData(0, 0, vw, vh), a = img.data;
  for (let i = 0; i < a.length; i += 4) {
    const t = a[i + 3] / 255;
    if (!t) continue;
    const u = Math.min(1, t * 1.6);
    a[i] = 255; a[i + 1] = Math.round(74 + 170 * Math.max(0, u - .6) / .4); a[i + 2] = Math.round(28 + 200 * Math.max(0, u - .75) / .25);
    a[i + 3] = Math.round(Math.min(.85, .25 + u * .7) * 255);
  }
  c.putImageData(img, 0, 0);
}

function render(d) {
  titles = Object.fromEntries(d.pages.filter(p => p.title).map(p => [p.k, p.title]));
  titles.home = 'Home';
  kpis(d.kpi); days(d); week(d); online(d.online); pages(d.pages); visits(d.recent);
  bars($('#countries'), d.countries, r => `${flag(r.k)} ${esc(country(r.k))}`);
  bars($('#cities'), d.cities, r => `${esc(r.k)}`, { extra: r => esc(r.region || country(r.country)) });
  bars($('#refs'), d.refs, r => esc(r.k));
  bars($('#outs'), d.outs, r => esc(r.k), { extra: r => `${r.s} pers.` });
  bars($('#clicks'), d.clicks, r => esc(r.k), { extra: r => esc(pageName(r.r, titles)) });
  bars($('#videos'), d.videos, r => esc(r.k.replace(/\.mp4$/, '').replace(/^\d+[a-z]?_/, '').replace(/_/g, ' ')), { extra: r => esc(pageName(r.r, titles)) });
  donut($('#devs'), d.devs);
  bars($('#brs'), d.brs, r => esc(r.k));
  bars($('#langs'), d.langs, r => esc((langName && r.k ? langName.of(r.k) : r.k) || '¿?'));
  bars($('#orgs'), d.orgs, r => esc(r.k));
  heatSetup(d);
  heatDraw(d.heat);
}

const span = () => {
  const now = Date.now();
  if (range === 'day') { const p = hourParts(now); const start = now - (p.hour * 36e5) - (new Date(now).getMinutes() * 6e4) - new Date(now).getSeconds() * 1e3; return { from: start, to: now }; }
  return { from: now - +range * 864e5, to: now };
};

// Lo último que se pidió de cada periodo se guarda en este navegador: abrir el panel, cambiar el tamaño
// de la ventana o volver a un periodo ya visto no gasta lecturas. Solo se pide al refrescar (o la
// primera vez que se mira un periodo).
const SAVE = 'dd-panel-data-';
let data = null;
const saved = () => { try { return JSON.parse(localStorage.getItem(SAVE + range)); } catch { return null; } };
const keep = () => { try { localStorage.setItem(SAVE + range, JSON.stringify(data)); } catch {} };
function show(d) { data = d; heatRoute = d.heatRoute || ''; $('#gate').hidden = true; $('#app').hidden = false; render(d); tick(); }
function open() {
  if (!localStorage.getItem(KEY)) return gate();
  const d = saved();
  if (d) show(d); else load();
}

async function ask(query) {
  const key = localStorage.getItem(KEY);
  if (!key) { gate(); return null; }
  busy = true; $('#refresh').classList.add('is-busy');
  try {
    const res = await fetch(`/api/stats?${query}`, { headers: { 'x-key': key }, cache: 'no-store' });
    if (res.status === 401) { localStorage.removeItem(KEY); gate('Esa clave no es. Prueba otra vez.'); return null; }
    const d = await res.json();
    if (d.setup) { gate('Clave correcta, pero falta conectar la base de datos en Cloudflare.', true); return null; }
    if (!res.ok) throw 0;
    return d;
  } catch (e) {
    $('#ago').textContent = 'No han llegado los datos'; failed = true;
    if (!data) gate('No han llegado los datos. Prueba otra vez en un rato.');
    return null;
  } finally {
    busy = false; $('#refresh').classList.remove('is-busy');
  }
}
async function load() {
  if (busy) return;
  failed = false;
  const { from, to } = span(), d = await ask(`from=${from}&to=${to}&route=${encodeURIComponent(heatRoute)}`);
  if (d) { show(d); keep(); }
}
// Otra página en el mapa de calor: solo sus clics
async function loadHeat() {
  if (busy || !data) return;
  failed = false;
  const d = await ask(`only=heat&from=${data.from}&to=${data.to}&route=${encodeURIComponent(heatRoute)}`);
  if (d) { data.heat = d.heat; data.heatRoute = heatRoute; keep(); heatDraw(d.heat); }
  else { heatRoute = data.heatRoute; $('#heat-route').value = heatRoute; }
}

function gate(msg, keep) {
  $('#app').hidden = !keep || $('#app').hidden;
  $('#gate').hidden = false;
  if (msg) $('#gate-msg').textContent = msg;
  $('#key').focus();
}

$('#login').addEventListener('submit', e => {
  e.preventDefault();
  localStorage.setItem(KEY, $('#key').value.trim());
  $('#gate-msg').textContent = 'Entrando…';
  load();
});
$('#range').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  range = b.dataset.r;
  $('#range').querySelectorAll('button').forEach(x => x.classList.toggle('is-on', x === b));
  open();
});
$('#refresh').addEventListener('click', load);
$('#heat-route').addEventListener('change', e => {
  if (busy) { e.target.value = heatRoute; return; }
  heatRoute = e.target.value; loadHeat();
});
$('#heat-dev').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  heatDev = b.dataset.d;
  $('#heat-dev').querySelectorAll('button').forEach(x => x.classList.toggle('is-on', x === b));
  if (data) heatDraw(data.heat);
});
// De cuándo son los datos (no pide nada). Quién está dentro solo vale recién pedido: luego se dice la hora
function tick() {
  if (!data) return;
  const s = Math.round((Date.now() - data.now) / 1000), n = data.online.length;
  if (!failed) $('#ago').textContent = s < 60 ? 'al día' : when(data.now);
  const at = new Intl.DateTimeFormat('es-ES', { timeZone: TZ, hour: '2-digit', minute: '2-digit', ...(s > 43200 && { day: 'numeric', month: 'short' }) }).format(data.now);
  $('#live').classList.toggle('is-on', n > 0 && s < 60);
  $('#live-n').textContent = s < 60 ? (n ? `${n} dentro ahora` : 'Nadie ahora') : `${n} dentro · ${at}`;
  $('#now-at').textContent = `a las ${at}`.replace(/^a las (\d+ )/, 'el $1');
}
setInterval(tick, 5000);
let wide = innerWidth;
addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(timer); timer = setTimeout(() => data && render(data), 300); });
open();
