// INTRO «ÍNDICE» (16/12/2026, la v8 de la prueba que eligió Diego). Mezcla del índice y la cara de puntos de js/intro.js.
// 1. Papel. Los puntos de la cara (los del logo) llegan girando desde fuera en un barrido de
//    manecilla y se posan con un pequeño rebote; una onda la recorre ya hecha (como la original).
// 2. La cara se encoge y va a la primera línea del índice: ocupa el sitio de la D de la firma,
//    junto a «disasterdiego». Debajo se escribe el índice (los textos reales de la home, línea a
//    línea y letra a letra) y el círculo carga; cada línea se entinta cuando el porcentaje pasa.
// 3. Listo: el círculo se abre en el papel y los textos van a su sitio de uno en uno, en el orden
//    de la home de arriba abajo (barra de arriba de izquierda a derecha, la lista lateral, la barra
//    de abajo). Todos hacen el mismo camino en L (primero salen a lo ancho de la columna, luego van
//    a su altura), con la misma duración y curva, un escalón regular y un leve solape. Lo que aún
//    no ha salido espera quieto. La cara sale la primera y se funde con el iris real de la marca.
//    En el móvil: pestañas de arriba abajo; luego la píldora de abajo (la cara a la D, contacto y
//    ajustes al Menú) y, al final, la guía, que se posa entre medias sin cruzarse con nada.
// Un único bucle (ticker). Los elementos reales solo reciben clases temporales: al acabar no
// les queda nada (ni estilos en línea, ni transform, ni opacity).
import { ticker, reduced } from './lib.js';
import { tr } from './i18n.js';
import { DOTS, STEP } from './facedots.js';

const clamp01 = t => (t < 0 ? 0 : t > 1 ? 1 : t);
const smooth = t => t * t * (3 - 2 * t);
const inOut = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const quartOut = t => 1 - (1 - t) ** 4;
const backOut = t => { const c = 1.5, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// El camino: primero a lo ancho, luego a su altura, con la esquina redondeada (las dos mitades se
// solapan un poco). Misma curva para todos
// 16/12/2026: todos salen a la vez y van en línea recta a su sitio con una curva de arranque
// suave y llegada larga (sin camino en L ni escalones)
// cubic-bezier(.62, 0, .12, 1): arranca suave, acelera y se posa despacio
const bez = (x1, y1, x2, y2) => t => {
  if (t <= 0) return 0; if (t >= 1) return 1;
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  let u = t;
  for (let k = 0; k < 6; k++) { const x = ((ax * u + bx) * u + cx) * u - t, d = (3 * ax * u + 2 * bx) * u + cx; if (Math.abs(d) < 1e-6) break; u -= x / d; }
  u = clamp01(u);
  return ((ay * u + by) * u + cy) * u;
};
const glide = bez(.62, 0, .12, 1);
const legX = pr => glide(clamp01(pr));
const legY = legX;
const TICKS = 24;

// Lo que de verdad hay que cargar antes de abrir (como js/intro.js)
function loading() {
  const parts = [
    document.fonts?.load("400 40px 'Syne Mono'").catch(() => {}),
    ...['sculpt', 'color'].map(n => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = `assets/home/${n}.webp`; })),
    document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true })),
  ];
  const st = { done: 0, total: parts.length };
  parts.forEach(p => Promise.resolve(p).then(() => { st.done++; }));
  return st;
}

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
// Tipografía que se copia del elemento real al fantasma: mismo cuerpo, tracking, interlínea y color
const TYPE = ['font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'line-height', 'text-transform', 'font-variant-numeric', 'font-feature-settings', 'word-spacing', 'text-align', 'color'];
const pseudo = (el, w) => {
  const c = getComputedStyle(el, w).content;
  if (!c || c === 'none' || c === 'normal') return '';
  try { return JSON.parse(c); } catch { return ''; }
};
const shown_ = r => r.width > 0 && r.height > 0;

export function run({ speed = 1 / .65, quick = false, mount = () => {}, open = () => {} } = {}) {
  const loader = document.getElementById('loader');
  const cv = document.getElementById('loader-dots');
  const meter = document.getElementById('loader-meter');
  const pcEl = document.getElementById('loader-pc');
  const lblEl = document.getElementById('loader-lbl');
  const ctx = cv.getContext('2d');
  // K: cuánto dura cada segundo de la composición (1 al ritmo que pasa main.js)
  const K = (reduced ? .06 : quick ? .55 : 1) * (1 / .65) / (speed || 1 / .65);
  loader.style.setProperty('--v8k', K.toFixed(3));
  const real = loading();
  const LOADING = tr('Cargando', 'Loading');
  const layer = document.createElement('div');
  layer.className = 'v8i';
  loader.append(layer);

  // Tiempos de la composición (s, antes de K)
  const T = {
    // La cara (los tiempos de la original al ritmo de main.js)
    blank: .12, spread: .66, travel: .56, ripple: 1.3, move: 1.5, moveDur: .58,
    // El índice
    row0: 1.78, rowGap: .058, chGap: .012, ring: 1.95, pFrom: 2.05, pTo: 3.25, hold: .12, guideIn: .3, readyFade: .15,
    // La apertura y la colocación
    open: .9, lead: .04, stag: 0, fly: .78, fade: .26, faint: .36,
  };

  // ---------- La cara de puntos ----------
  const N = DOTS.length;
  const dots = DOTS.map(([x, y], i) => {
    const a = Math.atan2(y, x), d = Math.hypot(x, y);
    const sweep = ((a + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
    return { x, y, a, d, delay: T.blank + (sweep * .82 + rnd(i) * .18) * T.spread, spin: 1.1 + rnd(i + 9) * .7, far: .55 + rnd(i + 3) * .45 };
  });
  const face = { x: 0, y: 0, F: 1, a: 1 };
  const drawFace = (tau, cx, cy, F, alpha) => {
    if (alpha <= .01) return;
    const u = F / 2;
    // Pequeña, la cara es una trama fina; grande, los puntos de la original
    const r0 = Math.max(F < 90 ? .62 : 1.1, STEP * u * .42);
    const reach = Math.min(W, H) * .62;
    for (let i = 0; i < N; i++) {
      const D = dots[i];
      const p = reduced ? 1 : clamp01((tau - D.delay) / T.travel);
      if (p <= 0) continue;
      const e = quartOut(p);
      const ang = D.a - D.spin * (1 - e) ** 1.6;
      const dist = D.d * u + D.far * reach * (1 - e);
      let r = r0 * backOut(clamp01((p - .3) / .7));
      // La onda: cruza la cara de izquierda a derecha cuando ya está hecha
      const s = tau - T.ripple - (D.x + 1) * .13;
      if (s > 0 && s < .21) r *= 1 + .5 * Math.sin(Math.PI * s / .21);
      const al = clamp01(p * 3) * (.4 + .6 * clamp01((p - .3) / .7)) * alpha;
      if (al <= .01 || r <= 0) continue;
      ctx.globalAlpha = al;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  // ---------- Piezas: un fantasma por cada texto real ----------
  let narrow = innerWidth < 820;
  let rows = [], groups = {}, pieces = [], live = [], units = [], facePiece = null;
  const piece = (src, group, opt = {}) => {
    const g = document.createElement('span');
    g.className = 'v8g';
    const inner = document.createElement('span');
    inner.className = 'v8t';
    g.append(inner);
    const p = { src, group, g, inner, kind: 'text', text: '', w: 0, h: 0, fs: 12, lh: 14, ix: 0, iy: 0, x: NaN, y: NaN, s: 1, o: 1, req: true, landed: false, gone: false, tr: '', op: '', ...opt };
    if (p.kind === 'dash') inner.classList.add('v8-box', 'v8-dash');
    pieces.push(p);
    groups[group]?.pieces.push(p);
    return p;
  };
  // Letra a letra, como el nombre de la intro actual; las palabras no se parten
  const letters = (p, text, d0) => {
    p.inner.textContent = '';
    let i = 0;
    text.split(/( +)/).forEach(chunk => {
      if (!chunk) return;
      if (/^ +$/.test(chunk)) { p.inner.append(chunk); i += chunk.length; return; }
      const w = document.createElement('span');
      w.className = 'v8w';
      for (const ch of chunk) {
        const c = document.createElement('span');
        c.className = 'v8c';
        c.textContent = ch;
        c.style.setProperty('--d', ((d0 + i++) * T.chGap * K).toFixed(3) + 's');
        w.append(c);
      }
      p.inner.append(w);
    });
    return i;
  };
  // Copia el aspecto del elemento real (se repite tras montar la home y al cambiar de tamaño)
  const dress = p => {
    if (p.kind === 'face') { p.w = p.h = faceSlot(); return; }
    const src = p.src, cs = getComputedStyle(src), r = src.getBoundingClientRect(), st = p.g.style;
    if (p.kind === 'dash') {
      const b = getComputedStyle(src, '::before');
      p.w = parseFloat(b.width) || 7; p.h = parseFloat(b.height) || 1;
      st.width = `${p.w}px`; st.height = `${p.h}px`; st.color = cs.color;
      p.inner.style.opacity = b.opacity;
      p.fs = p.lh = p.h;
      return;
    }
    for (const k of TYPE) st.setProperty(k, cs.getPropertyValue(k));
    p.fs = parseFloat(cs.fontSize) || 12;
    p.lh = parseFloat(cs.lineHeight) || p.fs * 1.25;
    const vis = shown_(r);
    const grid = /grid|flex/.test(cs.display) && vis && r.width > 0 && Math.abs(r.width - r.height) < 6;
    if (vis && (r.height > p.lh * 1.5 || grid)) {
      // Varias líneas (la guía en el móvil) o una celda centrada (ES/EN): misma caja
      st.width = `${r.width}px`; st.whiteSpace = grid ? 'pre' : 'normal';
      if (grid) { st.height = `${r.height}px`; st.display = 'grid'; st.placeItems = 'center'; }
      p.cell = grid;
      p.w = r.width; p.h = r.height;
    } else {
      st.whiteSpace = 'pre';
      // Si en la home no se ve (el número de sección en el móvil), su propia medida
      p.w = vis ? r.width : p.g.offsetWidth; p.h = vis ? r.height : p.g.offsetHeight;
    }
  };
  const textOf = p => (p.pre || '') + (p.src.textContent || '') + (p.post || '');
  // Tamaño de la cara dentro del índice (en el sitio de la D de la firma)
  const faceSlot = () => (narrow ? 40 : 46);

  const grp = (id, hold, fade, extra = {}) => (groups[id] = { id, hold: hold.filter(Boolean), fade, pieces: [], released: false, swapped: false, far: 0, ...extra });
  const row = (id, zone, list, extra = {}) => { const r = { id, zone, pieces: list.filter(Boolean), on: false, flat: false, t0: 0, n: 0, ...extra }; for (const p of r.pieces) p.row = r; rows.push(r); return r; };
  const navEl = $('.nav');
  const unitOf = (...ids) => ({ rows: ids, go: false, at: 0 });

  function build() {
    rows = []; groups = {}; pieces = []; live = [];
    layer.textContent = '';
    narrow = innerWidth < 820;
    const links = $$('#nav-links .nav__link');
    const P = (sel, group, opt) => { const el = typeof sel === 'string' ? $(sel) : sel; return el ? piece(el, group, opt) : null; };
    const brandFace = g => { facePiece = piece($('.nav__brand .nav__iris'), g, { kind: 'face' }); return facePiece; };
    if (!narrow) {
      grp('brand', [$('.nav__brand')], true);
      grp('nav', [$('#nav-links')], true);
      grp('social', [$('#socials')], true);
      grp('hud', [$('.hud')], false);
      grp('dz', [$('.dzbtn')], true);
      grp('lang', [$('.langb'), $('#night')], true);
      row('brand', 'top', [brandFace('brand'), P('.nav__brand span', 'brand')]);
      links.forEach((a, i) => row(`sec${i}`, 'top', [P(a.querySelector('.nav__n'), 'nav'), P(a.querySelector('.nav__t'), 'nav')], { block: 'sec', i }));
      row('social', 'top', $$('#socials .long').map(e => P(e, 'social')));
      row('hud', 'bot', [P('#hud-t', 'hud', { live: true }), P('#hud-l', 'hud', { live: true })]);
      row('ctrl', 'bot', [P('.dzbtn span', 'dz'), P('.langb [data-l="es"]', 'lang'), P('.langb [data-l="en"]', 'lang')]);
      // La guía llega al montar la home: su línea, la última
      row('guide', 'bot', [], { reserve: 14 });
      // Orden de salida: la home de arriba abajo (y, en cada barra, de izquierda a derecha)
      units = [unitOf('brand'), ...links.map((_, i) => unitOf(`sec${i}`)), unitOf('social'), unitOf('side'), unitOf('hud'), unitOf('guide'), unitOf('ctrl')];
    } else {
      // Móvil: pestañas arriba y, abajo, la píldora con la D y el Menú (el contacto vive dentro)
      grp('pill', [$('.nav__brand'), $('.nav__toggle'), $('#socials'), $('.dzbtn'), $('.langb'), $('#night')], true, { bg: navEl, see: [$('.nav__brand'), $('.nav__toggle')] });
      grp('tabs', [$('#nav-links')], true);
      links.forEach((a, i) => {
        const t = P(a.querySelector('.nav__t'), 'tabs');
        const n = P(a.querySelector('.nav__n'), 'tabs', { follow: t, req: false });
        row(`sec${i}`, 'top', [n, t], { block: 'sec', i });
      });
      // Debajo del círculo: la guía, el contacto y los ajustes (viven en el Menú) y la firma
      row('guide', 'bot', [], { reserve: 27 });
      row('social', 'bot', $$('#socials .long').map(e => P(e, 'pill', { to: 'menu', req: false })));
      row('ctrl', 'bot', [P('.dzbtn span', 'pill', { to: 'menu', req: false }), P('.langb [data-l="es"]', 'pill', { to: 'menu', req: false }), P('.langb [data-l="en"]', 'pill', { to: 'menu', req: false })]);
      row('brand', 'bot', [brandFace('pill'), P('.nav__brand span', 'pill', { to: 'iris', req: false })], { gapBefore: 18 });
      // Pestañas de arriba abajo; luego la píldora desde abajo (de fuera hacia dentro: nada se
      // cruza) y, la última, la guía, que se posa entre las dos
      units = [...links.map((_, i) => unitOf(`sec${i}`)), unitOf('brand'), unitOf('ctrl'), unitOf('social'), unitOf('guide')];
    }
    for (const p of pieces) {
      if (p.kind === 'face') { dress(p); continue; }
      if (p.kind === 'text') { p.pre = pseudo(p.src, '::before'); p.post = pseudo(p.src, '::after'); p.text = textOf(p); }
      if (p.live) live.push(p);
      layer.append(p.g);
      dress(p);
    }
    // Entrada: primero la firma (junto a la cara), luego el resto de arriba abajo
    const order = [rows.find(r => r.id === 'brand'), ...rows.filter(r => r.id !== 'brand')];
    const inked = order.filter(r => r.pieces.length && r.id !== 'brand');
    inked.forEach((r, k) => { r.th = .04 + k / inked.length * .84; });
    order.forEach((r, k) => {
      r.t0 = T.row0 + k * T.rowGap;
      let n = 0;
      for (const p of r.pieces) if (p.kind === 'text') n += letters(p, p.text, n);
      r.n = n;
    });
    hold(true);
  }

  // Lo que aparece cuando ya está montada la home: la guía y, en escritorio, la lista lateral
  let guideRow = null, extrasDone = false;
  function extras() {
    if (extrasDone) return;
    extrasDone = true;
    const small = $('#view .dguide--home small');
    if (small) {
      grp('guide', [$('#view .dguide--home')], true);
      const p = piece(small, 'guide');
      p.pre = pseudo(small, '::before'); p.post = pseudo(small, '::after'); p.text = textOf(p);
      layer.append(p.g); dress(p);
      guideRow = rows.find(r => r.id === 'guide') || row('guide', 'bot', []);
      guideRow.pieces = [p]; p.row = guideRow;
      guideRow.n = letters(p, p.text, 0);
      guideRow.t0 = tau + .02;
      guideRow.on = false; guideRow.flat = false;
    }
    const side = $$('#view .home__side a');
    if (!narrow && side.length) {
      grp('side', [$('#view .home__side')], false);
      const twins = [];
      side.forEach((a, i) => {
        const r = rows.find(x => x.id === `sec${i}`);
        if (!r) return;
        // El desdoble: cada sección tiene su gemelo de la lista lateral (guion, número y nombre, a
        // media tinta); salen juntos, después de la barra de arriba
        r.twins = [piece(a, 'side', { kind: 'dash', twin: true }), piece(a.querySelector('i'), 'side', { twin: true }), piece(a.querySelector('span'), 'side', { twin: true })].filter(p => p.src);
        for (const p of r.twins) {
          p.sec = r;
          if (p.kind === 'text') { p.pre = pseudo(p.src, '::before'); p.post = pseudo(p.src, '::after'); p.text = textOf(p); p.inner.textContent = p.text; }
          p.o = 0; p.g.style.opacity = '0'; p.op = '0';
          p.g.classList.add('is-on');
          layer.append(p.g); dress(p);
          twins.push(p);
        }
      });
      row('side', 'none', twins);
    }
    hold(true);
  }

  // Los elementos reales esperan ocultos (clases temporales; nada en línea)
  const held = new Set();
  function hold(on) {
    for (const g of Object.values(groups)) {
      if (g.released) continue;
      for (const el of g.hold) { el.classList.toggle('v8-hold', on); on ? held.add(el) : held.delete(el); }
      if (g.bg) g.bg.classList.toggle('v8-hb', on);
    }
    for (const p of pieces) if (!p.gone && p.kind !== 'face') p.src.classList.toggle('v8-src', on);
  }
  const cleanReal = () => {
    for (const el of [...held, ...$$('.v8-hold, .v8-in, .v8-now, .v8-src, .v8-hb, .v8-ib')]) el.classList.remove('v8-hold', 'v8-in', 'v8-now', 'v8-src', 'v8-hb', 'v8-ib');
    held.clear();
  };

  // ---------- Composición del índice ----------
  let W = 1, H = 1, dpr = 1, ink = '#111', L = null;
  // Caja visual de una pieza (sin el interlineado de su caja real)
  const vbox = (p, x, y) => {
    if (p.kind !== 'text') return [x, y, x + p.w, y + p.h];
    if (p.cell) return [x, y + p.h / 2 - p.fs * .6, x + p.w, y + p.h / 2 + p.fs * .6];
    const lead = Math.max(0, (p.lh - p.fs) / 2), w = p.w || p.g.offsetWidth, h = p.h || p.g.offsetHeight;
    return [x, y + lead - p.fs * .08, x + w, y + h - lead + p.fs * .08];
  };
  function layoutIndex() {
    const cx = W / 2, R = L.R;
    // 16/12/2026: la composición entera (índice + círculo) queda centrada en vertical; primero se
    // coloca con el círculo en el centro y luego se desplaza todo lo que sobre arriba o abajo
    let cy = H / 2;
    for (const p of pieces) if (!p.w && p.kind === 'text') { p.w = p.g.offsetWidth; p.h = p.g.offsetHeight; }
    // Dentro de cada línea, las piezas guardan la separación que tienen en la home; si no se ven
    // ahí (móvil, o la firma con la cara), se ponen seguidas y centradas en su línea
    const local = r => {
      if (r.zone === 'none') return;
      if (!r.pieces.length) { r.box = [0, 0, 0, r.reserve || 0]; return; }
      const list = r.pieces.filter(p => !p.follow);
      const rects = list.map(p => (p.kind === 'face' ? { width: 0, height: 0 } : p.src.getBoundingClientRect()));
      const rigid = !narrow && rects.every(shown_);
      let pos;
      if (rigid) pos = rects.map(q => [q.left - rects[0].left, q.top - rects[0].top]);
      else {
        const gap = r.id === 'brand' ? 12 : r.id === 'social' ? 14 : 12;
        let x = 0; const hmax = Math.max(...list.map(p => p.h));
        pos = list.map(p => { const v = [x, (hmax - p.h) / 2]; x += p.w + gap; return v; });
      }
      list.forEach((p, k) => { p.lx = pos[k][0]; p.ly = pos[k][1]; });
      // Número de sección (móvil): delante de su nombre, en su línea base
      for (const p of r.pieces) if (p.follow) { const t = p.follow; p.lx = t.lx - 6 - p.w; p.ly = t.ly + t.h / 2 - p.h / 2 + (t.fs - p.fs) * .32; }
      if (r.block === 'sec' && !rigid) { for (const p of r.pieces) p.lx += (r.pieces.find(q => q.follow)?.w || 0) + 6; }
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of r.pieces) { const b = vbox(p, p.lx, p.ly); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
      r.box = [x0, y0, x1, y1];
    };
    rows.forEach(local);
    const secW = Math.max(0, ...rows.filter(r => r.block).map(r => r.box[2] - r.box[0]));
    const gIn = 9, gOut = narrow ? 20 : 22;
    const place = (r, top) => {
      const w = r.box[2] - r.box[0];
      const left = r.block ? cx - secW / 2 : cx - w / 2;
      const ox = left - r.box[0], oy = top - r.box[1];
      for (const p of r.pieces) { p.ix = p.lx + ox; p.iy = p.ly + oy; }
      r.ib = [r.box[0] + ox, top, r.box[2] + ox, top + r.box[3] - r.box[1]];
    };
    // Arriba, de abajo hacia arriba desde el círculo
    const tops = rows.filter(r => r.zone === 'top');
    let y = cy - R - (narrow ? 40 : 46);
    for (let k = tops.length - 1; k >= 0; k--) {
      const r = tops[k], h = r.box[3] - r.box[1];
      const next = tops[k + 1];
      if (next) y -= (next.block && r.block) ? gIn : gOut;
      y -= h; place(r, y);
    }
    // Abajo, tras la etiqueta del círculo
    y = cy + L.lbl + 14 + (narrow ? 26 : 30);
    let prev = null;
    for (const r of rows.filter(r => r.zone === 'bot')) {
      if (prev) y += r.gapBefore || gIn + 3;
      place(r, y); y += r.box[3] - r.box[1]; prev = r;
    }
    let y0 = cy - R, y1 = cy + L.lbl + 12;
    for (const r of rows) if (r.ib && r.zone !== 'none') { y0 = Math.min(y0, r.ib[1]); y1 = Math.max(y1, r.ib[3]); }
    const oy = Math.round(H / 2 - (y0 + y1) / 2);
    for (const r of rows) {
      if (!r.ib || r.zone === 'none') continue;
      r.ib[1] += oy; r.ib[3] += oy;
      for (const p of r.pieces) p.iy += oy;
    }
    L.cy = cy + oy;
    meter.style.transform = `translate3d(${(W / 2).toFixed(1)}px,${L.cy.toFixed(1)}px,0)`;
  }

  // Dónde acaba cada fantasma: la caja real del texto en la home
  function measure() {
    for (const p of pieces) if (!p.gone) dress(p);
    const iris = $('.nav__brand .nav__iris')?.getBoundingClientRect();
    const menu = ($('.nav__dots') || $('.nav__toggle'))?.getBoundingClientRect();
    const center = (q, p, s) => ({ x: q.left + q.width / 2 - p.w / 2, y: q.top + q.height / 2 - p.h / 2, s });
    for (const p of pieces) {
      if (p.kind === 'face') {
        // La cara acaba con el tamaño del iris, justo encima de él
        p.dest = iris && shown_(iris) ? { x: iris.left, y: iris.top, s: Math.min(iris.width, iris.height) / p.w } : null;
        continue;
      }
      if (p.kind === 'dash') {
        const a = p.src.getBoundingClientRect(), b = getComputedStyle(p.src, '::before');
        p.dest = { x: a.left + (parseFloat(b.left) || 0), y: a.top + (parseFloat(b.top) || a.height / 2), s: 1 };
        continue;
      }
      if (p.follow) continue;
      const r = p.src.getBoundingClientRect();
      if (p.to === 'iris' && iris) p.dest = center(iris, p, .22);
      else if (p.to === 'menu' && menu) {
        // La línea entera se recoge en el Menú, sin que sus palabras se monten
        const r = p.row, [x0, , x1] = r.ib || [0, 0, 0], rc = (x0 + x1) / 2, s = .6;
        p.dest = { x: menu.left + menu.width / 2 + (p.ix + p.w / 2 - rc) * s - p.w / 2, y: menu.top + menu.height / 2 - p.h / 2, s };
      }
      else if (shown_(r)) p.dest = { x: r.left, y: r.top, s: 1 };
      else p.dest = null;
    }
    // El grupo se descubre cuando el agujero ha pasado por todo él
    const cx = W / 2, cy = L.cy ?? H / 2;
    for (const g of Object.values(groups)) {
      g.far = 0;
      for (const el of g.see || g.hold) {
        const q = el.getBoundingClientRect();
        if (!shown_(q)) continue;
        for (const [x, y] of [[q.left, q.top], [q.right, q.top], [q.left, q.bottom], [q.right, q.bottom]]) g.far = Math.max(g.far, Math.hypot(x - cx, y - cy));
      }
    }
    measured = true;
  }

  const size = () => {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ink = getComputedStyle(loader).color || ink;
    L = { R: narrow ? 30 : 34, lbl: narrow ? 44 : 50 };
    meter.style.transform = `translate3d(${(W / 2).toFixed(1)}px,${(H / 2).toFixed(1)}px,0)`;
  };

  let measured = false, revealAt = 0, done_ = false;
  const onResize = () => {
    const was = narrow;
    if ((innerWidth < 820) !== was) {
      // Cambia de móvil a escritorio (o al revés): si aún no se abre, se rehace el índice ya
      // escrito; si se está abriendo, se termina en el acto
      if (revealAt) { finishNow(); return; }
      hold(false); build(); extrasDone = false; if (mounted) extras();
      for (const r of rows) if (tau >= r.t0) { r.on = true; r.flat = true; r.onAt = -9; for (const p of r.pieces) { p.g.classList.add('is-on'); if (p.kind === 'text') p.inner.textContent = p.text; } }
    }
    size(); layoutIndex();
    if (mounted) measure();
  };
  addEventListener('resize', onResize, { passive: true });

  size();
  build();
  layoutIndex();
  document.fonts?.ready.then(() => { if (!revealAt) { for (const p of pieces) if (p.kind === 'text' && !p.twin) { dress(p); if (!p.w) { p.w = p.g.offsetWidth; p.h = p.g.offsetHeight; } } layoutIndex(); } });

  let lastMA = '', tau = 0, shown = 0, doneAt = 0, mounted = 0, mountedReal = 0, readyAt = 0, opened = false, rot = 0, last = performance.now(), hp = 0, Rmax = 1, finishing = false;
  const t0 = performance.now();
  let resolve;
  const finished = new Promise(r => { resolve = r; });

  // Fin inmediato (cambio de móvil a escritorio a media apertura, o si algo no llega)
  function finishNow() {
    finishing = true;
    for (const g of Object.values(groups)) { g.released = true; g.swapped = true; }
    for (const p of pieces) { p.gone = true; p.g.remove(); }
    cleanReal();
  }

  const release = g => {
    g.released = true; g.relAt = performance.now();
    for (const el of g.hold) { el.classList.add(g.fade ? 'v8-in' : 'v8-now'); el.classList.remove('v8-hold'); held.delete(el); }
    if (g.bg) { g.bg.classList.add('v8-ib'); g.bg.classList.remove('v8-hb'); }
  };
  const swap = g => {
    g.swapped = true;
    for (const p of g.pieces) {
      if (p.kind !== 'face') p.src.classList.remove('v8-src');
      if (!p.gone) { p.gone = true; p.g.remove(); }
    }
    for (const el of g.hold) el.classList.remove('v8-in', 'v8-now');
    if (g.bg) g.bg.classList.remove('v8-ib');
  };

  const stop = ticker.add(() => {
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000);
    last = now;
    const el = (now - t0) / 1000;
    tau = el / K;
    const cx = W / 2, cy = L.cy ?? H / 2, R = L.R;

    // 1. Índice: línea a línea; al terminar su enfoque, cada línea vuelve a ser texto corrido
    for (const r of rows) {
      if (r.zone === 'none') continue;
      if (!r.on && tau >= r.t0) { r.on = true; r.onAt = el; for (const p of r.pieces) p.g.classList.add('is-on'); }
      if (r.on && !r.flat && el - r.onAt > (r.n * T.chGap + 1.05) * K) { r.flat = true; for (const p of r.pieces) if (p.kind === 'text') p.inner.textContent = p.text; }
    }
    // El reloj de Madrid sigue en hora dentro del índice
    for (const p of live) {
      if (p.gone) continue;
      const s = textOf(p);
      if (s === p.text) continue;
      p.text = s;
      if (p.row?.flat) p.inner.textContent = s;
      else { const cs = p.inner.querySelectorAll('.v8c'), chars = [...s.replace(/ +/g, '')]; if (cs.length === chars.length) cs.forEach((c, k) => { if (c.textContent !== chars[k]) c.textContent = chars[k]; }); }
    }

    // 2. Carga: real y al ritmo de la composición; el círculo enseña lo menor
    const realP = real.done / real.total;
    const timeP = T.pTo > T.pFrom ? clamp01((tau - T.pFrom) / (T.pTo - T.pFrom)) : 1;
    const target = Math.min(realP, timeP);
    shown += (target - shown) * Math.min(1, dt * 10 / K);
    if (target >= 1 && shown > .996) shown = 1;
    if (shown >= 1 && !doneAt) doneAt = tau;
    // Casi lleno, la home se monta bajo el papel (el índice ya está quieto: el tirón no se ve)
    if (!mounted && (shown > .86 || doneAt)) {
      mounted = tau; mountedReal = now;
      try { mount(); } catch (e) { console.error(e); }
      extras();
      layoutIndex();
      measure();
    }
    if (mounted && !readyAt) {
      const rl = $('#view .rl');
      if (!rl || rl.classList.contains('is-ready') || now - mountedReal > 1500) readyAt = now;
    }
    const guideOk = !guideRow || tau - guideRow.t0 > T.guideIn;
    if (!revealAt && doneAt && readyAt && guideOk && tau - doneAt > T.hold && now - readyAt > T.readyFade * 1000 * Math.min(1, K)) {
      revealAt = tau;
      measure();
    }
    // El radio final sigue a la ventana (si se agranda a media apertura, el agujero llega igual a las esquinas)
    Rmax = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 30;

    // 3. Apertura: el círculo se abre en el papel; su línea es el borde
    const op = revealAt ? clamp01((tau - revealAt) / T.open) : 0;
    hp = revealAt ? inOut(op) : 0;
    const h = R + (Rmax - R) * hp;
    if (revealAt && !opened) { opened = true; try { open(); } catch (e) { console.error(e); } }
    if (revealAt) {
      loader.style.setProperty('--hx', `${cx.toFixed(1)}px`);
      loader.style.setProperty('--hy', `${cy.toFixed(1)}px`);
      loader.style.setProperty('--hole', `${Math.max(0, h - 1).toFixed(1)}px`);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = ink; ctx.fillStyle = ink;

    // El círculo de carga
    const wIn = reduced ? 1 : clamp01((tau - T.ring) / .55);
    if (wIn > 0 && hp < 1) {
      const ringA = 1 - clamp01((hp - .45) / .55);
      ctx.lineCap = 'round';
      ctx.globalAlpha = .16 * wIn * ringA; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, h, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp01(wIn * 1.2)); ctx.stroke();
      if (shown > 0) {
        ctx.globalAlpha = wIn * ringA; ctx.lineWidth = revealAt ? 1.2 : 1.5;
        ctx.beginPath(); ctx.arc(cx, cy, h, -Math.PI / 2 + hp * .6, -Math.PI / 2 + hp * .6 + Math.PI * 2 * shown); ctx.stroke();
        if (shown < 1) { const ha = -Math.PI / 2 + Math.PI * 2 * shown; ctx.beginPath(); ctx.arc(cx + Math.cos(ha) * h, cy + Math.sin(ha) * h, 2.2, 0, Math.PI * 2); ctx.fill(); }
      }
      // Marcas que giran mientras carga y se paran al llegar a 100
      rot += dt / K * 1.1 * (1 - shown) ** .45;
      const tickA = .42 * wIn * (1 - clamp01(op * 4));
      if (tickA > .01) {
        ctx.globalAlpha = tickA; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < TICKS; i++) {
          const a = rot + i / TICKS * Math.PI * 2, r1 = R * .7, r2 = R * (i % 6 ? .76 : .82);
          ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        }
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    const mA = (wIn * (1 - clamp01(op * 3.5))).toFixed(3);
    if (mA !== lastMA) { lastMA = mA; meter.style.opacity = mA; }
    const pc = String(Math.round(shown * 100)).padStart(3, '0');
    if (pcEl.textContent !== pc) pcEl.textContent = pc;
    const left = Math.max(0, (1 - timeP) * (T.pTo - T.pFrom)) * K;
    const lbl = shown >= 1 ? tr('Listo', 'Ready') : `${LOADING} · ${left.toFixed(1).replace('.', tr(',', '.'))} s`;
    if (lblEl.textContent !== lbl) lblEl.textContent = lbl;

    // 4. Salidas en orden: cada unidad (una línea, o la lista lateral entera) a su turno
    if (revealAt && measured && !finishing) {
      let k = 0;
      for (const u of units) {
        const us = u.rows.map(id => rows.find(r => r.id === id)).filter(r => r && r.pieces.length);
        if (!us.length) continue;
        const at = revealAt + T.lead + k * T.stag;
        k++;
        if (u.go || tau < at) continue;
        u.go = true;
        for (const r of us) {
          // La lista lateral: el eco del menú. Nace, a media tinta, donde estaban las secciones
          // del índice (ya vacío) y sale entera hacia la izquierda
          if (r.id === 'side') {
            for (const sec of rows) {
              if (!sec.twins) continue;
              const lab = sec.pieces[sec.pieces.length - 1], tl = sec.twins[sec.twins.length - 1];
              const bx = lab.ix, by = lab.iy + lab.h / 2 - tl.h / 2;
              for (const p of sec.twins) { p.sx = bx + (p.dest.x - tl.dest.x); p.sy = by + (p.dest.y - tl.dest.y); p.lt = at; }
            }
            continue;
          }
          for (const p of r.pieces) { p.lt = at; p.sx = p.x; p.sy = p.y; }
        }
      }
    }

    // 5. La cara: se monta en el centro, sube a la firma del índice y, al abrir, vuela al iris
    {
      const fp = facePiece;
      const Fi = faceSlot();
      const F0 = narrow ? Math.min(W * .5, 190) : Math.min(Math.min(W, H) * .3, 260);
      const sx = fp && !Number.isNaN(fp.ix) ? fp.ix + Fi / 2 : W / 2, sy = fp ? fp.iy + Fi / 2 : H / 2;
      const pm = reduced ? 1 : inOut(clamp01((tau - T.move) / T.moveDur));
      const fcy = H / 2;
      let fx = cx + (sx - cx) * pm, fy = fcy + (sy - fcy) * pm, F = F0 + (Fi - F0) * pm, fa = 1;
      if (fp && fp.lt !== undefined) {
        const pr = clamp01((tau - fp.lt) / T.fly);
        const d = fp.dest || { x: fp.ix, y: fp.iy, s: 1 };
        const tx = d.x + Fi * d.s / 2, ty = d.y + Fi * d.s / 2;
        fx = sx + (tx - sx) * legX(pr); fy = sy + (ty - sy) * legY(pr);
        F = Fi + (Fi * d.s - Fi) * smooth(pr);
        if (pr >= .86) fp.near = true;
        if (pr >= 1) fp.landed = true;
        // Se funde con el iris real: mientras este aparece, los puntos se apagan
        const g = groups[fp.group];
        if (g?.released) fa = 1 - clamp01((now - g.relAt) / (T.fade * K * 1000));
        if (g?.swapped) fa = 0;
      }
      if (fa > 0) drawFace(tau, fx, fy, F, fa);
    }

    // 6. Los fantasmas
    for (const p of pieces) {
      if (p.gone || p.kind === 'face') continue;
      let x, y, s = 1, o = 1;
      if (p.twin) {
        // Gemelo: invisible hasta que sale la lista
        if (p.lt === undefined) { x = -999; y = -999; o = 0; }
      } else if (p.lt === undefined) {
        const r = p.row; o = r && r.th !== undefined ? T.faint + (1 - T.faint) * smooth(clamp01((shown - r.th) / .12)) : 1;
      }
      if (p.lt === undefined) {
        if (!p.twin) {
          // En el índice; si este se recoloca (llega la guía, cambia el tamaño), se desliza
          const k = Number.isNaN(p.x) ? 1 : 1 - Math.exp(-dt / K * 11);
          x = Math.abs(p.ix - p.x) < .05 || k === 1 ? p.ix : p.x + (p.ix - p.x) * k;
          y = Math.abs(p.iy - p.y) < .05 || k === 1 ? p.iy : p.y + (p.iy - p.y) * k;
        }
      } else {
        const pr = clamp01((tau - p.lt) / T.fly);
        let d = p.dest;
        if (p.follow) { const f = p.follow; d = f.dest ? { x: f.dest.x + (p.sx - f.sx), y: f.dest.y + (p.sy - f.sy), s: 1 } : null; }
        if (!d) d = { x: p.sx, y: p.sy, s: 1 };
        x = p.sx + (d.x - p.sx) * legX(pr); y = p.sy + (d.y - p.sy) * legY(pr);
        // La escala sigue al tramo horizontal: lo que se recoge en el Menú no se monta
        s = 1 + ((d.s || 1) - 1) * legX(pr);
        if (p.twin) o = .5 * smooth(clamp01(pr / .3));
        if (p.to === 'menu') o = 1 - smooth(clamp01((pr - .45) / .5));
        else if (p.to) o = 1 - smooth(clamp01((pr - .35) / .55));
        if (p.follow) o = 1 - smooth(clamp01(pr / .4));
        if (pr >= .86) p.near = true;
        if (pr >= 1) {
          if (!p.landed) p.landed = true;
          if (!p.req && (p.to || p.follow)) { p.gone = true; p.g.remove(); p.src.classList.remove('v8-src'); continue; }
        }
      }
      if (x !== p.x || y !== p.y || s !== p.s) {
        p.x = x; p.y = y; p.s = s;
        const t = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)${s !== 1 ? ` scale(${s.toFixed(3)})` : ''}`;
        if (t !== p.tr) { p.tr = t; p.g.style.transform = t; }
      }
      const os = o >= 1 ? '' : o.toFixed(3);
      if (os !== p.op) { p.op = os; p.g.style.opacity = os; }
    }

    // 7. El relevo: con todos sus textos en su sitio y el agujero ya encima, aparece el elemento
    // real debajo (píldoras e iconos se funden) y el fantasma se va en el mismo fotograma
    if (revealAt && !finishing) {
      for (const g of Object.values(groups)) {
        if (!g.released && g.pieces.every(p => !p.req || p.near || p.gone) && h >= g.far) release(g);
        if (g.released && !g.swapped && now - g.relAt >= (g.fade ? T.fade * K * 1000 + 34 : 34) && g.pieces.every(p => (p.req ? p.landed : p.gone) || p.gone)) swap(g);
      }
    }
    // Por si algo no llegara nunca a su sitio
    if (revealAt && !finishing && tau - revealAt > T.open + T.lead + units.length * T.stag + T.fly + 2) finishNow();

    if (revealAt && op >= 1 && Object.values(groups).every(g => g.swapped) && !done_) {
      done_ = true;
      stop();
      removeEventListener('resize', onResize);
      for (const p of pieces) if (p.g.isConnected) p.g.remove();
      cleanReal();
      loader.remove();
      resolve();
    }
  }, { always: true });

  return finished;
}
