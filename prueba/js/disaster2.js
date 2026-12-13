// MODO DISASTER 2 · La pantalla es un cristal y la web, su fotocopia.
// Al entrar, la barra de luz de la fotocopiadora barre la página y la deja en blanco y negro.
// · Martillo: grieta de verdad (radios y anillos), los trozos del centro saltan y caen girando
//   en 3D; por el agujero se ve el NEGATIVO de la web, vivo. El resto del cristal queda
//   desplazado, refractando lo que hay debajo.
// · Cúter: corta la pantalla de lado a lado; el trozo pequeño resbala y cae.
// · Spray: pinta en NEGATIVO: cada gota es el color invertido de lo que tiene debajo
//   (mezcla «diferencia» sobre toda la pantalla), con niebla y goteo. Se ve siempre.
// · Negativo: un pincel que abre la web en negativo.
// · Rotulador: tachón negro grueso, como quien tacha una prueba.
// · Sello: sello de goma en tinta azul neón gastada; alterna palabras (COPIA, BORRADOR,
//   DISASTER...) con tu logotipo, la cara de puntos, en un sello redondo.
// Gravedad lo tira todo; Ordenar rebobina. Nada se clona ni se captura: todo son filtros
// sobre la web real (backdrop-filter), así que debajo sigue siendo la página de verdad.
import { ticker, reduced } from './lib.js';
import { sound } from './sound.js';
import { tr, onLang } from './i18n.js';

const ICONS = {
  martillo: '<path d="M13 3.5l7.5 7.5-2.5 2.5L10.5 6z"/><path d="M12.2 8.8L3.5 17.5l3 3 8.700-8.700"/>',
  cuter: '<path d="M4 20l9.500-9.500 3 3L7 23z" transform="translate(0 -3)"/><path d="M13.500 7.500l4-4 3 3-4 4"/><path d="M9 12l3 3"/>',
  spray: '<rect x="6" y="9" width="8.500" height="12" rx="2"/><path d="M8 9V6h4.500v3M17 6h.500M19.500 4h.500M19.500 8h.500M21.500 6h.500"/>',
  negativo: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor"/>',
  gravedad: '<path d="M12 3v13M6.500 10.500L12 16l5.500-5.500M4 20.500h16"/>',
  ordenar: '<path d="M4.500 12a7.500 7.500 0 1 0 2.200-5.300"/><path d="M4.500 3.500v4h4"/>',
  salir: '<path d="M6 6l12 12M18 6L6 18"/>',
  rotulador: '<path d="M15 4l5 5-9.500 9.500H5.500V13.500z"/><path d="M13 6l5 5"/><path d="M4 21h8"/>',
  lapiz: '<path d="M16 3h3v3h-3zM13 6h3v3h-3zM10 9h3v3h-3zM7 12h3v3H7zM4 15h3v3H4zM4 18h3v3H4z"/>',
  sello: '<path d="M9.500 3.500h5v5.500l2.500 3h-10l2.500-3z"/><path d="M5 14.500h14v3H5zM6.500 20.500h11"/>',
  disaster: '<path d="M12 2.500l1.600 5.600 4.900-3.200-2.400 5.300 5.600.600-5 2.600 3.600 4.400-5.500-1.400-.400 5.800L12 16.900l-2.400 5.300-.400-5.800-5.500 1.400 3.600-4.400-5-2.600 5.600-.600-2.400-5.300 4.900 3.200z"/>',
};
const TOOLS = ['martillo', 'cuter', 'lapiz', 'spray', 'negativo', 'sello']; // Prueba v3: + lápiz de píxel, sin rotulador
const LABELS = {
  martillo: ['Martillo', 'Hammer'], cuter: ['Cúter', 'Cutter'], spray: ['Spray', 'Spray'], negativo: ['Negativo', 'Negative'],
  rotulador: ['Rotulador', 'Marker'], sello: ['Sello', 'Stamp'], lapiz: ['Lápiz de píxel', 'Pixel pencil'],
  gravedad: ['Gravedad', 'Gravity'], ordenar: ['Ordenar', 'Tidy up'], salir: ['Salir', 'Exit'],
};
const LABEL = k => tr(...LABELS[k]);
const STAMPS = () => [tr('COPIA', 'COPY'), 'DISASTER', tr('BORRADOR', 'DRAFT'), tr('NO VÁLIDO', 'VOID'), tr('REVISAR', 'REVISE'), tr('ORIGINAL', 'ORIGINAL')];
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]}</svg>`;
const G = 2600;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const liquid = !!window.chrome && CSS.supports('backdrop-filter', 'url(#x)');

let on = false, tool = 'martillo', layer, bar, toast, btn, hitEl, cur, shardsEl, negEl, refrEl, copyEl, scanEl, flashEl, ringsEl;
let crackC, cx, paintC, px, mapC, mx, feImg, inkC, ix, fxC, fx;
let W = 0, H = 0, D = 1;
let cells = [];        // { poly, c, off, state: 'held' | 'falling' | 'gone', el? }
let brush = [];        // círculos del pincel negativo: [x, y, r]
let bodies = [];       // trozos en caída
let drips = [];
let marks = 0, stampN = 0, lastInk = null;
// Tu logotipo (la cara de puntos) como máscara para el sello redondo
const FACE = new Image();
FACE.src = '../assets/id/face-stamp.png';
let paused = [], busy = false, ptr = { x: 0, y: 0, down: false }, cut = null, lineEl, sprayC = 0, lastBrush = null, dirty = false;

// ---------- geometría ----------
const centroid = p => { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [x / p.length, y / p.length]; };
const area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
function clipHalf(poly, a, b, keepLeft) {
  // Se queda con el lado del polígono a un lado de la recta a→b
  const f = q => ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) * (keepLeft ? 1 : -1);
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}
const pathOf = p => `M${p.map(q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')}Z`;

// ---------- construcción ----------
function build() {
  layer = document.createElement('div');
  layer.className = 'dx';
  layer.hidden = true;
  layer.innerHTML = `<div class="dx__copy"></div><div class="dx__refr"></div><div class="dx__neg"></div>
    <canvas class="dx__ink"></canvas><canvas class="dx__cracks"></canvas><canvas class="dx__fx"></canvas>
    <div class="dx__shards"></div><div class="dx__rings"></div><div class="dx__flash"></div><div class="dx__scan"></div>
    <svg class="dx__line" aria-hidden="true"><line x1="0" y1="0" x2="0" y2="0"/></svg>
    <div class="dx__hit"></div><div class="dx__cur" aria-hidden="true"></div>
    <svg class="sr" aria-hidden="true"><filter id="dx-disp" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feImage id="dx-map" x="0" y="0" width="10" height="10" preserveAspectRatio="none" result="m"/>
      <feDisplacementMap in="SourceGraphic" in2="m" scale="34" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  bar = document.createElement('div');
  bar.className = 'dzbar';
  bar.hidden = true;
  bar.setAttribute('role', 'toolbar');
  toast = document.createElement('p');
  toast.className = 'dztoast';
  const texts = () => {
    bar.setAttribute('aria-label', tr('Herramientas Disaster', 'Disaster tools'));
    bar.innerHTML = `<div class="dzbar__tools">${TOOLS.map((t, i) => `<button type="button" data-tool="${t}" data-cursor-ui aria-label="${LABEL(t)} (${i + 1})">${svg(t)}<span>${LABEL(t)} · ${i + 1}</span></button>`).join('')}</div>
    <i class="dzbar__sep"></i>
    ${['gravedad', 'ordenar', 'salir'].map(a => `<button type="button" data-act="${a}" data-cursor-ui aria-label="${LABEL(a)}" class="dzbar__a${a === 'salir' ? ' is-x' : ''}">${svg(a)}<span>${LABEL(a)}</span></button>`).join('')}`;
    toast.innerHTML = `<b>${tr('Modo Disaster', 'Disaster mode')}</b><span>${tr('La pantalla es cristal. Rómpela: debajo está el negativo.', 'The screen is glass. Break it: the negative is underneath.')}</span>`;
    if (on) setTool(tool);
  };
  texts();
  onLang(texts);
  // El spray va fuera de la capa: así su «diferencia» invierte todo lo que hay en pantalla
  paintC = document.createElement('canvas');
  paintC.className = 'dx__paint dxs';
  paintC.hidden = true;
  document.body.append(layer, paintC, bar, toast);
  const $ = s => layer.querySelector(s);
  copyEl = $('.dx__copy'); refrEl = $('.dx__refr'); negEl = $('.dx__neg'); shardsEl = $('.dx__shards'); ringsEl = $('.dx__rings');
  flashEl = $('.dx__flash'); scanEl = $('.dx__scan'); hitEl = $('.dx__hit'); cur = $('.dx__cur'); lineEl = $('.dx__line line');
  crackC = $('.dx__cracks'); cx = crackC.getContext('2d');
  px = paintC.getContext('2d');
  inkC = $('.dx__ink'); ix = inkC.getContext('2d');
  fxC = $('.dx__fx'); fx = fxC.getContext('2d');
  mapC = document.createElement('canvas'); mx = mapC.getContext('2d');
  feImg = $('#dx-map');
  if (!liquid) refrEl.remove();
  size();
  addEventListener('resize', () => { if (on) { size(); redraw(); } });

  bar.addEventListener('click', e => {
    const t = e.target.closest('[data-tool]'), a = e.target.closest('[data-act]');
    if (t) setTool(t.dataset.tool);
    if (a?.dataset.act === 'gravedad') gravity();
    if (a?.dataset.act === 'ordenar') order();
    if (a?.dataset.act === 'salir') toggle(false);
  });
  hitEl.addEventListener('pointerdown', down);
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  hitEl.addEventListener('wheel', e => e.preventDefault(), { passive: false });
  addEventListener('keydown', e => {
    if (!on || e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey) return;
    const k = TOOLS[+e.key - 1];
    if (k) setTool(k);
    if (e.key === 'g' || e.key === 'G') gravity();
    if (e.key === 'o' || e.key === 'O') order();
    if (e.key === 'Escape') toggle(false);
  });
  addEventListener('hashchange', () => { if (on) hardReset(); });
  ticker.add(step, { always: true });
}
function size() {
  W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2);
  for (const c of [crackC, paintC, inkC, fxC]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
  for (const c of [cx, px, ix, fx]) c.setTransform(D, 0, 0, D, 0, 0);
  mapC.width = Math.round(W / 2); mapC.height = Math.round(H / 2);
  feImg.setAttribute('width', W); feImg.setAttribute('height', H);
}
function setTool(t) {
  tool = t;
  layer.dataset.tool = t;
  bar.querySelectorAll('[data-tool]').forEach(b => { b.classList.toggle('is-on', b.dataset.tool === t); b.setAttribute('aria-pressed', b.dataset.tool === t); });
  cur.innerHTML = svg(t);
  sound.tick();
}

// ---------- capas derivadas: agujeros (negativo) y refracción ----------
function redraw() {
  dirty = false;
  // Agujeros: todo lo que ya no tiene cristal, más el rastro del pincel
  let d = '';
  for (const c of cells) if (c.state !== 'held') d += pathOf(c.poly);
  for (const [x, y, r] of brush) {
    let s = '';
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832; s += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`; }
    d += `${s}Z`;
  }
  negEl.style.clipPath = d ? `path("${d}")` : 'inset(50%)';
  // Refracción: cada trozo que sigue en su sitio desplaza un poco lo que hay debajo
  if (!liquid) return;
  mx.setTransform(1, 0, 0, 1, 0, 0);
  mx.fillStyle = 'rgb(128,128,0)';
  mx.fillRect(0, 0, mapC.width, mapC.height);
  mx.setTransform(.5, 0, 0, .5, 0, 0);
  let any = false;
  for (const c of cells) {
    if (c.state !== 'held') continue;
    any = true;
    mx.fillStyle = `rgb(${Math.round(128 + c.off[0] * 7.5)},${Math.round(128 + c.off[1] * 7.5)},0)`;
    mx.beginPath();
    c.poly.forEach((q, i) => (i ? mx.lineTo(q[0], q[1]) : mx.moveTo(q[0], q[1])));
    mx.closePath(); mx.fill();
  }
  refrEl.style.display = any ? '' : 'none';
  if (any) feImg.setAttribute('href', mapC.toDataURL());
}

// ---------- grietas (lápiz) ----------
function crackLine(pts, w = 1.2, alpha = 1) {
  const stroke = (ox, oy, style, lw) => {
    cx.strokeStyle = style; cx.lineWidth = lw;
    cx.beginPath();
    pts.forEach((q, i) => (i ? cx.lineTo(q[0] + ox, q[1] + oy) : cx.moveTo(q[0] + ox, q[1] + oy)));
    cx.stroke();
  };
  cx.lineCap = 'round'; cx.lineJoin = 'round';
  stroke(0, 0, `rgba(14,14,14,${.72 * alpha})`, w);
  stroke(.9, -.9, `rgba(255,255,255,${.95 * alpha})`, Math.max(.6, w * .55));
}

// ---------- martillo ----------
function smash(x, y, power = 1) {
  const n = Math.round(rnd(11, 15));
  const base = rnd(6.28), angs = Array.from({ length: n }, (_, i) => base + ((i + rnd(-.28, .28)) / n) * 6.2832);
  const scale = rnd(.85, 1.3) * power;
  const radii = [rnd(26, 38), rnd(64, 86), rnd(124, 160), rnd(210, 270)].map(r => r * scale);
  const reach = angs.map(() => (Math.random() < .25 ? 2 : Math.random() < .6 ? 3 : 4));   // hasta qué anillo llega cada radio
  const P = [x, y];
  const pt = angs.map((a, i) => radii.map((r, k) => {
    const aa = a + rnd(-.07, .07) * (k + 1) * .6, rr = r * rnd(.86, 1.16);
    return [x + Math.cos(aa) * rr, y + Math.sin(aa) * rr];
  }));
  const fresh = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, kMax = Math.min(reach[i], reach[j]);
    for (let k = 0; k < kMax; k++) {
      const poly = k === 0 ? [P, pt[i][0], pt[j][0]] : [pt[i][k - 1], pt[i][k], pt[j][k], pt[j][k - 1]];
      const c = centroid(poly), dx = c[0] - x, dy = c[1] - y, dl = Math.hypot(dx, dy) || 1;
      const m = rnd(2.5, 7) * (1 - k * .16);
      const cell = { poly, c, off: [(dx / dl) * m + rnd(-1.5, 1.5), (dy / dl) * m + rnd(-1.5, 1.5)], state: 'held', k, hit: P };
      cells.push(cell); fresh.push(cell);
    }
    // Radio: del centro hasta su último anillo, y una cola fina que se pierde
    const line = [P, ...pt[i].slice(0, reach[i])];
    const last = line[line.length - 1], a = angs[i] + rnd(-.2, .2), L = rnd(40, 240) * scale;
    const tail = [last, [last[0] + Math.cos(a) * L * .5 + rnd(-8, 8), last[1] + Math.sin(a) * L * .5 + rnd(-8, 8)], [last[0] + Math.cos(a + rnd(-.25, .25)) * L, last[1] + Math.sin(a + rnd(-.25, .25)) * L]];
    crackLine(line, rnd(1.1, 1.9));
    crackLine(tail, .8, .7);
    for (let k = 0; k < kMax; k++) crackLine([pt[i][k], pt[j][k]], rnd(.8, 1.3), .9);
  }
  // Polvo de cristal en el punto de impacto
  for (let i = 0; i < 46; i++) {
    const a = rnd(6.28), r = rnd(2, radii[0] * 1.5);
    cx.fillStyle = `rgba(255,255,255,${rnd(.5, 1)})`;
    cx.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, rnd(.6, 2), rnd(.6, 2));
  }
  // El centro salta y cae; el resto se queda agrietado
  fresh.forEach(c => { if (c.k === 0 || (c.k === 1 && Math.random() < .42)) drop(c, x, y, rnd(.6, 1.2)); });
  redraw();
  impact(x, y, power);
}
function impact(x, y, power = 1) {
  flashEl.classList.remove('is-on'); void flashEl.offsetWidth; flashEl.classList.add('is-on');
  const r = document.createElement('i');
  r.className = 'dx__ring';
  r.style.left = `${x}px`; r.style.top = `${y}px`;
  ringsEl.append(r);
  setTimeout(() => r.remove(), 700);
  if (!reduced) document.body.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${7 * power}px,${-5 * power}px)` }, { transform: `translate(${-5 * power}px,${4 * power}px)` }, { transform: `translate(${3 * power}px,${-2 * power}px)` }, { transform: 'translate(0,0)' }], { duration: 240, easing: 'ease-out' });
  cur.classList.remove('is-hit'); void cur.offsetWidth; cur.classList.add('is-hit');
  sound.smash();
  glass();
}
// Cristal de verdad (dos tomas CC0), si el sonido está encendido
const samples = ['../assets/sfx/glass1.mp3', '../assets/sfx/glass2.mp3'].map(src => { const a = new Audio(); a.preload = 'none'; a.src = src; return a; });
let si = 0;
function glass(vol = .5) {
  if (!sound.on) return;
  try { const a = samples[si++ % samples.length].cloneNode(); a.volume = vol; a.play().catch(() => {}); } catch {}
}

// ---------- trozos que caen ----------
function shardEl(poly) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const q of poly) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
  const w = x1 - x0, h = y1 - y0, local = poly.map(q => [q[0] - x0, q[1] - y0]), c = centroid(local);
  const el = document.createElement('div');
  el.className = 'dx__shard';
  el.style.cssText = `left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform-origin:${c[0].toFixed(1)}px ${c[1].toFixed(1)}px`;
  const pts = local.map(q => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ');
  el.innerHTML = `<i style="clip-path:polygon(${local.map(q => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`).join(',')})"></i>
    <svg viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"><polygon class="b" points="${pts}"/><polygon class="r" points="${pts}"/><polygon points="${pts}"/></svg>`;
  return el;
}
function drop(cell, fx, fy, kick = 1, delay = 0) {
  if (cell.state !== 'held') return;
  cell.state = 'falling';
  // Sin cristal no hay grieta: se borran las que cruzaban este trozo
  cx.save();
  cx.globalCompositeOperation = 'destination-out';
  cx.lineWidth = 5; cx.lineJoin = 'round';
  cx.beginPath();
  cell.poly.forEach((q, i) => (i ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1])));
  cx.closePath(); cx.fill(); cx.stroke();
  cx.restore();
  const el = shardEl(cell.poly);
  shardsEl.append(el);
  const dx = cell.c[0] - fx, dy = cell.c[1] - fy, dl = Math.hypot(dx, dy) || 1;
  bodies.push({ cell, el, x: 0, y: 0, vx: (dx / dl) * rnd(90, 320) * kick, vy: (dy / dl) * rnd(40, 160) * kick - rnd(60, 240) * kick,
    rx: 0, ry: 0, rz: 0, wx: rnd(-7, 7), wy: rnd(-7, 7), wz: rnd(-3, 3), s: 1, t: -delay, sz: Math.sqrt(area(cell.poly)) });
  dirty = true;
}

// ---------- cúter ----------
function slice(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  if (L < 40) return;
  const ux = dx / L, uy = dy / L, far = W + H;
  const A = [a[0] - ux * far, a[1] - uy * far], B = [b[0] + ux * far, b[1] + uy * far];
  const screen = [[0, 0], [W, 0], [W, H], [0, H]];
  const left = clipHalf(screen, A, B, true), right = clipHalf(screen, A, B, false);
  if (left.length < 3 || right.length < 3) return;
  // La línea de corte, limpia y recta
  crackLine([A, B], 1.4);
  const small = area(left) < area(right) ? left : right;
  const other = small === left ? right : left;
  const co = centroid(other), cs = centroid(small);
  // Los trozos agrietados que queden en el lado pequeño se van con él
  cells.forEach(c => { if (c.state === 'held' && ((B[0] - A[0]) * (c.c[1] - A[1]) - (B[1] - A[1]) * (c.c[0] - A[0])) * ((B[0] - A[0]) * (cs[1] - A[1]) - (B[1] - A[1]) * (cs[0] - A[0])) > 0) c.state = 'gone'; });
  const cell = { poly: small, c: cs, off: [0, 0], state: 'held', k: 9, hit: co };
  cells.push(cell);
  // Resbala a lo largo del corte y cae, pesado
  cell.state = 'falling';
  const el = shardEl(small);
  shardsEl.append(el);
  const dir = uy > 0 ? 1 : -1;
  bodies.push({ cell, el, x: 0, y: 0, vx: ux * dir * 140 + (cs[0] - co[0]) * .12, vy: Math.abs(uy) * 160 + 30, rx: 0, ry: 0, rz: 0, wx: rnd(-.5, .5), wy: rnd(-.6, .6), wz: rnd(-.5, .5) + (cs[0] > co[0] ? .35 : -.35), s: 1, t: -.08, sz: 900, heavy: true });
  redraw();
  sound.snip();
  setTimeout(() => glass(.3), 220);
}

// ---------- gravedad y ordenar ----------
function gravity() {
  if (busy) return;
  // Lo que quede entero se agrieta en una malla y cae en oleada desde el último golpe
  const o = cells.length ? cells[cells.length - 1].hit || [W / 2, H / 2] : [ptr.x || W / 2, ptr.y || H / 2];
  const cols = Math.max(6, Math.round(W / 170)), rows = Math.max(4, Math.round(H / 170));
  const P = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const edgeX = i === 0 || i === cols, edgeY = j === 0 || j === rows;
    P.push([(i / cols) * W + (edgeX ? 0 : rnd(-.33, .33) * (W / cols)), (j / rows) * H + (edgeY ? 0 : rnd(-.33, .33) * (H / rows))]);
  }
  const at = (i, j) => P[j * (cols + 1) + i];
  const fresh = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    // Cada cuadro se parte en dos triángulos, en diagonal al azar
    const tris = Math.random() < .5 ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [[q[0], q[1], q[3]], [q[1], q[2], q[3]]];
    tris.forEach(poly => { const cell = { poly, c: centroid(poly), off: [0, 0], state: 'held', k: 5, hit: o }; cells.push(cell); fresh.push(cell); crackLine([...poly, poly[0]], .8, .8); });
  }
  const far = Math.hypot(W, H);
  cells.forEach(c => { if (c.state === 'held') drop(c, o[0], o[1], rnd(.25, .7), (Math.hypot(c.c[0] - o[0], c.c[1] - o[1]) / far) * .85); });
  redraw();
  impact(o[0], o[1], 1.6);
  sound.rumble();
  setTimeout(() => glass(.6), 180);
}
function order(done) {
  if (busy) return;
  const lost = cells.filter(c => c.state !== 'held');
  if (!lost.length && !brush.length && !sprayC && !marks) { done?.(); return; }
  busy = true;
  bodies.forEach(b => b.el.remove());
  bodies = []; drips = [];
  sound.rebuild();
  // Rebobina: los trozos suben desde abajo y encajan; al llegar, tapan su agujero
  const max = 140, dur = 760;
  lost.sort(() => Math.random() - .5);
  lost.forEach((c, i) => {
    if (i >= max || reduced) { c.state = 'held'; return; }
    const el = shardEl(c.poly);
    shardsEl.append(el);
    const delay = (i / Math.min(lost.length, max)) * 520;
    el.animate([
      { transform: `translate3d(${rnd(-260, 260).toFixed(0)}px,${(H - c.c[1] + rnd(120, 420)).toFixed(0)}px,0) rotateX(${rnd(-260, 260).toFixed(0)}deg) rotateY(${rnd(-260, 260).toFixed(0)}deg) rotateZ(${rnd(-90, 90).toFixed(0)}deg) scale(1.2)`, opacity: 1 },
      { transform: 'translate3d(0,0,0) rotateX(0) rotateY(0) rotateZ(0) scale(1)', opacity: 1 },
    ], { duration: dur, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }).finished.then(() => { c.state = 'held'; dirty = true; el.remove(); }).catch(() => el.remove());
  });
  brush = [];
  redraw();
  for (const c of [crackC, paintC, inkC]) c.classList.add('is-fade');
  fx.clearRect(0, 0, W, H);
  setTimeout(() => {
    cells = []; sprayC = 0; marks = 0;
    for (const c of [cx, px, ix]) c.clearRect(0, 0, W, H);
    for (const c of [crackC, paintC, inkC]) c.classList.remove('is-fade');
    shardsEl.innerHTML = '';
    redraw();
    flashEl.classList.remove('is-on'); void flashEl.offsetWidth; flashEl.classList.add('is-on');
    busy = false;
    done?.();
  }, reduced ? 60 : dur + 620);
}
function hardReset() {
  bodies.forEach(b => b.el.remove());
  bodies = []; drips = []; cells = []; brush = []; sprayC = 0; marks = 0; busy = false;
  for (const c of [cx, px, ix, fx]) c?.clearRect(0, 0, W, H);
  if (paintC) paintC.hidden = true;
  if (shardsEl) shardsEl.innerHTML = '';
  on = false;
  freeze(false);
  layer.hidden = bar.hidden = true;
  document.body.classList.remove('dz-on', 'dx-on');
  btn?.classList.remove('is-on');
  btn?.setAttribute('aria-pressed', 'false');
}

// ---------- puntero ----------
// Spray en negativo: se pinta en blanco sobre un lienzo con mezcla «diferencia», así cada
// gota sale del color contrario al que tiene debajo (negro sobre papel, blanco sobre tinta)
function sprayAt(x, y) {
  for (let i = 0; i < 34; i++) {
    const a = rnd(6.28), r = Math.abs(rnd(-1, 1) + rnd(-1, 1) + rnd(-1, 1)) * 15;
    px.fillStyle = `rgba(255,255,255,${rnd(.55, 1)})`;
    px.beginPath(); px.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, rnd(.6, 2.6), 0, 6.3); px.fill();
  }
  px.fillStyle = 'rgba(255,255,255,.34)';
  px.beginPath(); px.arc(x, y, 10, 0, 6.3); px.fill();
  px.fillStyle = 'rgba(255,255,255,.5)';
  px.beginPath(); px.arc(x, y, 5.5, 0, 6.3); px.fill();
  sprayC++; marks++;
  if (Math.random() < .05) drips.push({ x: x + rnd(-6, 6), y: y + 7, v: rnd(70, 170), w: rnd(1.8, 3.6), life: rnd(.9, 2.4) });
  if (sprayC % 7 === 0) sound.psst();
}
// Prueba v3 · Lápiz de píxel (como el garabato de pricharielp.space): línea dentada, sin
// suavizado, píxel a píxel sobre una rejilla. Va en el lienzo de «diferencia» del spray, así
// que sale invertido: negro sobre papel, blanco sobre tinta y del color contrario en las fotos
let lastPx = null;
const PXC = () => (innerWidth < 820 ? 3 : 2);
function pixelTo(x, y) {
  const c = PXC(), gx = Math.round(x / c), gy = Math.round(y / c);
  px.fillStyle = '#fff';
  if (!lastPx) { px.fillRect(gx * c, gy * c, c, c); lastPx = [gx, gy]; marks++; return; }
  let [x0, y0] = lastPx;
  const dx = Math.abs(gx - x0), dy = -Math.abs(gy - y0), sx = x0 < gx ? 1 : -1, sy = y0 < gy ? 1 : -1;
  let err = dx + dy, n = 0;
  // Bresenham: escalones limpios, sin antialias
  for (;;) {
    px.fillRect(x0 * c, y0 * c, c, c);
    if (x0 === gx && y0 === gy) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
    if (++n > 4000) break;
  }
  lastPx = [gx, gy]; marks++;
}
// Rotulador: tachón negro con canto irregular (tres pasadas desplazadas)
function markerTo(x, y) {
  if (!lastInk) { lastInk = [x, y]; return; }
  const [ax, ay] = lastInk;
  if (Math.hypot(x - ax, y - ay) < 2) return;
  ix.lineCap = 'round'; ix.lineJoin = 'round';
  for (const [o, w, al] of [[0, 15, .9], [1.6, 11, .5], [-1.8, 9, .35]]) {
    ix.strokeStyle = `rgba(12,12,12,${al})`; ix.lineWidth = w;
    ix.beginPath(); ix.moveTo(ax + o * .4, ay + o); ix.lineTo(x + o * .4, y + o); ix.stroke();
  }
  lastInk = [x, y]; marks++;
}
// Sello de goma en tinta azul neón gastada. Alterna: una palabra en marco doble y tu
// logotipo (la cara de puntos) en un sello redondo con DISASTERDIEGO alrededor
const INK = 'rgba(28,70,255,.94)', GLOW = 'rgba(40,110,255,.7)';
let faceInk = null;
const tintedFace = () => {
  if (faceInk || !FACE.complete || !FACE.naturalWidth) return faceInk;
  const c = document.createElement('canvas');
  c.width = FACE.naturalWidth; c.height = FACE.naturalHeight;
  const x = c.getContext('2d');
  x.drawImage(FACE, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = INK; x.fillRect(0, 0, c.width, c.height);
  return (faceInk = c);
};
function wear(w, h, n) {
  ix.shadowBlur = 0;
  ix.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < n; i++) { ix.fillStyle = `rgba(0,0,0,${rnd(.3, 1)})`; ix.fillRect(rnd(-w / 2, w / 2), rnd(-h / 2, h / 2), rnd(.8, 3.4), rnd(.8, 2.2)); }
}
function stampAt(x, y) {
  const face = stampN % 2 === 1 ? tintedFace() : null;
  ix.save();
  ix.translate(x, y); ix.rotate(rnd(-.26, .26));
  ix.strokeStyle = ix.fillStyle = INK;
  ix.shadowColor = GLOW; ix.shadowBlur = 9;
  if (face) {
    // Sello redondo: dos aros, el nombre dando la vuelta y la cara en el centro
    const R = 62;
    ix.lineWidth = 3.2; ix.beginPath(); ix.arc(0, 0, R, 0, 6.2832); ix.stroke();
    ix.lineWidth = 1.2; ix.beginPath(); ix.arc(0, 0, R - 17, 0, 6.2832); ix.stroke();
    ix.font = '600 11px "Syne Mono", ui-monospace, monospace';
    ix.textAlign = 'center'; ix.textBaseline = 'middle';
    const txt = 'DISASTERDIEGO · DISASTERDIEGO · ', step = 6.2832 / txt.length;
    for (let i = 0; i < txt.length; i++) {
      ix.save(); ix.rotate(i * step - Math.PI / 2); ix.translate(0, -(R - 8.5)); ix.fillText(txt[i], 0, 0); ix.restore();
    }
    const fw = 72, fh = fw * face.height / face.width;
    ix.shadowBlur = 6;
    ix.drawImage(face, -fw / 2, -fh / 2 + 2, fw, fh);
    wear(R * 2, R * 2, 190);
  } else {
    const word = STAMPS()[(stampN >> 1) % STAMPS().length];
    ix.font = '600 30px "Syne Mono", ui-monospace, monospace';
    const w = ix.measureText(word).width + 40, h = 58;
    ix.lineWidth = 3.2; ix.strokeRect(-w / 2, -h / 2, w, h);
    ix.lineWidth = 1.2; ix.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);
    ix.textAlign = 'center'; ix.textBaseline = 'middle';
    ix.fillText(word, 0, 2);
    // Desgaste: la tinta no llega a todas partes
    wear(w, h, 260);
  }
  stampN++;
  ix.restore();
  marks++;
  cur.classList.remove('is-hit'); void cur.offsetWidth; cur.classList.add('is-hit');
  sound.smash();
}
function brushAt(x, y) {
  if (lastBrush && Math.hypot(x - lastBrush[0], y - lastBrush[1]) < 13) return;
  lastBrush = [x, y];
  brush.push([x, y, rnd(30, 44)]);
  if (brush.length > 420) brush.shift();
  dirty = true;
}
function down(e) {
  if (e.button || busy) return;
  ptr.down = true; ptr.x = e.clientX; ptr.y = e.clientY;
  try { hitEl.setPointerCapture(e.pointerId); } catch {}
  if (tool === 'martillo') smash(ptr.x, ptr.y);
  else if (tool === 'cuter') { cut = [ptr.x, ptr.y]; layer.classList.add('is-cutting'); lineEl.setAttribute('x1', ptr.x); lineEl.setAttribute('y1', ptr.y); lineEl.setAttribute('x2', ptr.x); lineEl.setAttribute('y2', ptr.y); }
  else if (tool === 'spray') sprayAt(ptr.x, ptr.y);
  else if (tool === 'lapiz') { lastPx = null; pixelTo(ptr.x, ptr.y); sound.tick(); }
  else if (tool === 'negativo') { lastBrush = null; brushAt(ptr.x, ptr.y); sound.tick(); }
  else if (tool === 'rotulador') { lastInk = null; ix.fillStyle = 'rgba(12,12,12,.9)'; ix.beginPath(); ix.arc(ptr.x, ptr.y, 7.5, 0, 6.3); ix.fill(); marks++; markerTo(ptr.x, ptr.y); sound.tick(); }
  else if (tool === 'sello') stampAt(ptr.x, ptr.y);
}
function move(e) {
  if (!on) return;
  const lx = ptr.x, ly = ptr.y;
  ptr.x = e.clientX; ptr.y = e.clientY;
  cur.style.transform = `translate3d(${ptr.x}px,${ptr.y}px,0)`;
  if (!ptr.down) return;
  if (tool === 'cuter' && cut) { lineEl.setAttribute('x2', ptr.x); lineEl.setAttribute('y2', ptr.y); }
  else if (tool === 'rotulador') markerTo(ptr.x, ptr.y);
  else if (tool === 'lapiz') pixelTo(ptr.x, ptr.y);
  else if (tool === 'spray' || tool === 'negativo') {
    const f = { spray: sprayAt, negativo: brushAt }[tool];
    const d = Math.hypot(ptr.x - lx, ptr.y - ly), n = Math.max(1, Math.round(d / 7));
    for (let i = 1; i <= n; i++) f(lx + ((ptr.x - lx) * i) / n, ly + ((ptr.y - ly) * i) / n);
  }
}
function up() {
  if (!ptr.down) return;
  ptr.down = false;
  if (tool === 'cuter' && cut) { layer.classList.remove('is-cutting'); slice(cut, [ptr.x, ptr.y]); cut = null; }
}

// ---------- cuadro a cuadro ----------
function step(dt) {
  if (!on) return;
  if (ptr.down && tool === 'spray') sprayAt(ptr.x + rnd(-1, 1), ptr.y + rnd(-1, 1));
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    b.t += dt;
    if (b.t < 0) continue;
    const g = b.heavy ? G * .55 : G;
    b.vy += g * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.rx += b.wx * dt; b.ry += b.wy * dt; b.rz += b.wz * dt;
    b.s += dt * (b.heavy ? .05 : .22);
    b.el.style.transform = `translate3d(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px,0) rotateX(${b.rx.toFixed(3)}rad) rotateY(${b.ry.toFixed(3)}rad) rotateZ(${b.rz.toFixed(3)}rad) scale(${b.s.toFixed(3)})`;
    if (b.cell.c[1] + b.y - b.sz > H + 120) { b.el.remove(); b.cell.state = 'gone'; bodies.splice(i, 1); }
  }
  for (let i = drips.length - 1; i >= 0; i--) {
    const d = drips[i];
    d.life -= dt; d.v *= 1 - dt * .9;
    const ny = d.y + d.v * dt;
    px.strokeStyle = 'rgba(255,255,255,.85)'; px.lineWidth = d.w; px.lineCap = 'round';
    px.beginPath(); px.moveTo(d.x, d.y); px.lineTo(d.x, ny); px.stroke();
    d.y = ny;
    if (d.life <= 0 || d.v < 6) drips.splice(i, 1);
  }
  fx.clearRect(0, 0, W, H);
  if (dirty) redraw();
}

// ---------- entrar y salir ----------
function freeze(f) {
  ticker.frozen = f;
  if (f) { paused = [...document.querySelectorAll('.view video, .lb video')].filter(v => !v.paused); paused.forEach(v => v.pause()); }
  else { paused.forEach(v => v.isConnected && v.play().catch(() => {})); paused = []; }
  document.body.classList.toggle('dz-frozen', f);
}
// Barrido de fotocopiadora: la barra de luz pasa y deja (o quita) el blanco y negro
function scan(toCopy) {
  return new Promise(res => {
    if (reduced) { copyEl.style.clipPath = toCopy ? 'inset(0)' : 'inset(0 0 100% 0)'; res(); return; }
    const dur = 820, o = { duration: dur, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' };
    scanEl.animate(toCopy ? [{ transform: 'translateY(-12vh)', opacity: 1 }, { transform: 'translateY(100vh)', opacity: 1 }] : [{ transform: 'translateY(100vh)', opacity: 1 }, { transform: 'translateY(-12vh)', opacity: 1 }], { ...o, fill: 'none' });
    copyEl.animate(toCopy ? [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }] : [{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], o).finished.then(res).catch(res);
  });
}
export function toggle(force) {
  const next = force ?? !on;
  if (next === on || busy) return;
  if (!layer) build();
  btn?.setAttribute('aria-pressed', next);
  btn?.classList.toggle('is-on', next);
  if (next) {
    if (document.body.classList.contains('menu-open')) document.getElementById('menu-toggle')?.click();
    on = true;
    size();
    freeze(true);
    layer.hidden = bar.hidden = paintC.hidden = false;
    document.body.classList.add('dz-on', 'dx-on');
    setTool(tool);
    redraw();
    sound.copier();
    scan(true);
    toast.classList.remove('is-on'); void toast.offsetWidth; toast.classList.add('is-on');
  } else {
    order(() => {
      sound.copier();
      scan(false).then(() => {
        on = false;
        freeze(false);
        layer.hidden = bar.hidden = paintC.hidden = true;
        document.body.classList.remove('dz-on', 'dx-on');
      });
    });
  }
}

// Botón de entrada (main.js lo coloca junto al sol/luna)
export function initDisaster() {
  btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dzbtn';
  btn.id = 'dz-btn';
  btn.setAttribute('data-cursor-ui', '');
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', tr('Modo Disaster', 'Disaster mode'));
  onLang(() => btn.setAttribute('aria-label', tr('Modo Disaster', 'Disaster mode')));
  btn.innerHTML = `${svg('disaster')}<span>Disaster</span>`;
  btn.addEventListener('click', () => toggle());
  document.body.append(btn);
  return btn;
}
