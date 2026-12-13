// CARGA (ronda 13). Unos 14 s la primera vez (el doble que la anterior); unos 3 s si ya se
// vio en esta sesión.
// 1. Papel en blanco, nada más.
// 2. Los puntos de tu cara (los del logo, tools/head/logo2dots.py) llegan girando desde fuera,
//    en un barrido como el de una manecilla, y se posan con un pequeño rebote. Una onda la
//    recorre cuando ya está hecha.
// 3. La cara se va a la izquierda del todo: composición muy horizontal, a lo ancho.
// 4. Se escribe «disasterdiego» letra a letra (cada una se enfoca) y debajo el texto de apoyo.
// 5. A la derecha del todo, una ruedecita de puntos (como la cara) carga: se encienden sus
//    puntos, gira un anillo de marcas, el centro da el porcentaje y debajo los segundos que
//    quedan. Una línea fina une el texto con la rueda y se llena a la vez.
// 6. Cargado (ronda 14), la rueda borra todo lo demás, va al centro y se abre en círculo
//    sobre la web. Unos 6,5 s en total; 2,5 s si ya se vio.
// Todo va por tiempo dentro de un único bucle. La carga es real: no termina hasta que la
// fuente, el relieve de la home y la página están listos.
import { ticker, reduced, esc } from './lib.js';
import { DOTS, STEP } from './facedots.js';
import { tr } from './i18n.js';

const clamp01 = t => (t < 0 ? 0 : t > 1 ? 1 : t);
const quartOut = t => 1 - (1 - t) ** 4;
const inOut = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const backOut = t => { const c = 1.5, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const TICKS = 24;

// Lo que de verdad hay que cargar antes de abrir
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

// speed: 1 = el ritmo original; >1, más rápido (todo: puntos, nombre, rueda y apertura)
export function runIntro({ quick = false, speed = 1, mount = () => {}, open = () => {} } = {}) {
  const loader = document.getElementById('loader');
  const cv = document.getElementById('loader-dots');
  const box = document.getElementById('loader-type');
  const nameEl = document.getElementById('loader-name');
  const lineEl = document.getElementById('loader-line');
  const meter = document.getElementById('loader-meter');
  const pcEl = document.getElementById('loader-pc');
  const lblEl = document.getElementById('loader-lbl');
  const ctx = cv.getContext('2d');
  // Las transiciones CSS de las letras van al mismo ritmo
  if (speed !== 1) loader.style.setProperty('--ld-k', (1 / speed).toFixed(3));
  const real = loading();
  nameEl.innerHTML = [...'disasterdiego'].map(ch => `<span class="ld__ch">${esc(ch)}</span>`).join('');
  const letters = [...nameEl.children];
  const sub = tr('Dirección de arte — publicidad, diseño y contenido', 'Art direction — advertising, design and content');
  lineEl.innerHTML = [...sub].map(ch => `<span class="ld__c2">${ch === ' ' ? ' ' : esc(ch)}</span>`).join('');
  const chars = [...lineEl.children];
  const LOADING = tr('Cargando', 'Loading');

  // Tiempos (s). pFrom/pTo: la rueda va de 0 a 100 en ese tramo (si la carga real va más
  // despacio, espera a la carga real)
  const T = reduced
    ? { blank: 0, spread: 0, travel: .01, ripple: -9, move: 0, moveDur: 0, name: 0, gapL: 0, line: 0, gapC: 0, wheel: 0, pFrom: 0, pTo: .6, hold: .1, gather: .01, open: .3 }
    : quick
      ? { blank: .1, spread: .3, travel: .6, ripple: -9, move: 0, moveDur: 0, name: .2, gapL: .02, line: .4, gapC: .005, wheel: .3, pFrom: .45, pTo: 1.4, hold: .1, gather: .45, open: .65 }
      : { blank: .35, spread: 1.1, travel: .95, ripple: 2.45, move: 2.75, moveDur: .9, name: 3.15, gapL: .045, line: 3.75, gapC: .01, wheel: 3.25, pFrom: 3.5, pTo: 5.1, hold: .15, gather: .6, open: .85 };

  const N = DOTS.length;
  const dots = DOTS.map(([x, y], i) => {
    const a = Math.atan2(y, x), d = Math.hypot(x, y);
    const sweep = ((a + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
    return { x, y, a, d, delay: T.blank + (sweep * .82 + rnd(i) * .18) * T.spread, spin: 1.1 + rnd(i + 9) * .7, far: .55 + rnd(i + 3) * .45 };
  });

  // Composición: escritorio, todo en una línea a lo ancho; móvil, en columna
  let W = 1, H = 1, dpr = 1, ink = '#111', L = null;
  const layout = () => {
    const narrow = W < 820;
    const M = narrow ? 24 : Math.max(28, Math.min(72, W * .04));
    const F = narrow ? Math.min(140, W * .34) : Math.max(104, Math.min(150, W * .09));
    const gap = narrow ? 22 : Math.max(24, Math.min(40, W * .024));
    const tw = box.offsetWidth, th = box.offsetHeight;
    const Rw = narrow ? 30 : 34;
    let fx, fy, tx, ty, wx, wy, line;
    if (narrow) {
      fx = W / 2; fy = H * .3; tx = W / 2 - tw / 2; ty = fy + F / 2 + gap;
      wx = W / 2; wy = Math.max(ty + th + 90, H * .76);
      line = [W / 2, ty + th + 22, W / 2, wy - Rw - 16];
    } else {
      fx = M + F / 2; fy = H / 2; tx = W / 2 - tw / 2; ty = H / 2 - th / 2;
      wx = W - M - Rw; wy = H / 2;
      line = [tx + tw + 40, H / 2, wx - Rw - 22, H / 2];
    }
    L = { F, fx, fy, tx, ty, wx, wy, Rw, line, narrow, F0: Math.min(F * 1.7, Math.min(W, H) * .42) };
    box.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0)`;
    meter.style.transform = `translate3d(${wx.toFixed(1)}px,${wy.toFixed(1)}px,0)`;
  };
  const size = () => {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ink = getComputedStyle(loader).color || ink;
    layout();
  };
  size();
  addEventListener('resize', size, { passive: true });
  document.fonts?.ready.then(() => layout());

  let ringA_ = 1, named = 0, lined = 0, mounted = 0, doneAt = 0, closing = false, opened = false, shown = 0;
  const t0 = performance.now();
  return new Promise(done => {
    const stop = ticker.add(dt => {
      const t = (performance.now() - t0) / 1000 * speed;
      dt *= speed;
      // Cara: empieza en el centro, más grande, y se va a su sitio
      const pm = T.moveDur ? inOut(clamp01((t - T.move) / T.moveDur)) : 1;
      const cx = W / 2 + (L.fx - W / 2) * pm, cy = H / 2 + (L.fy - H / 2) * pm;
      const F = L.F0 + (L.F - L.F0) * pm, u = F / 2;
      const r0 = Math.max(1.1, STEP * u * .42);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = ink; ctx.strokeStyle = ink;
      const reach = Math.min(W, H) * (quick || reduced ? .14 : .62);
      // Al final la cara se apaga mientras la rueda va al centro
      const faceA = closing ? 1 - clamp01((t - doneAt - T.hold) / .35) : 1;
      for (let i = 0; i < N; i++) {
        const D = dots[i];
        const p = reduced ? 1 : clamp01((t - D.delay) / T.travel);
        if (p <= 0) continue;
        const e = quartOut(p);
        const ang = D.a - D.spin * (1 - e) ** 1.6;
        const dist = D.d * u + D.far * reach * (1 - e);
        let r = r0 * backOut(clamp01((p - .3) / .7));
        // La onda: cruza la cara de izquierda a derecha cuando ya está hecha
        const s = t - T.ripple - (D.x + 1) * .2;
        if (s > 0 && s < .32) r *= 1 + .5 * Math.sin(Math.PI * s / .32);
        const al = clamp01(p * 3) * (.4 + .6 * clamp01((p - .3) / .7)) * faceA;
        if (al <= .01) continue;
        ctx.globalAlpha = al;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Carga: real y al ritmo de la composición; la rueda muestra lo menor de las dos
      const realP = real.done / real.total;
      const timeP = T.pTo > T.pFrom ? clamp01((t - T.pFrom) / (T.pTo - T.pFrom)) : 1;
      const target = Math.min(realP, timeP);
      shown += (target - shown) * Math.min(1, dt * 10);
      if (target >= 1 && shown > .995) shown = 1;
      // Final: la rueda borra lo demás, va al centro y se abre en círculo sobre la web
      const fin = closing ? t - doneAt - T.hold : -1;
      const gp = fin > 0 ? inOut(clamp01(fin / T.gather)) : 0;
      const op = fin > 0 ? clamp01((fin - T.gather * .8) / T.open) : 0, hp = inOut(op);
      const wIn = reduced ? 1 : clamp01((t - T.wheel) / .5);
      if (wIn > 0) {
        const { Rw, line } = L;
        const wx = L.wx + (W / 2 - L.wx) * gp, wy = L.wy + (H / 2 - L.wy) * gp;
        const Rmax = Math.hypot(Math.max(wx, W - wx), Math.max(wy, H - wy)) + 30;
        const h = Rw + (Rmax - Rw) * hp;
        if (op > 0) {
          loader.style.setProperty('--hx', `${wx.toFixed(1)}px`);
          loader.style.setProperty('--hy', `${wy.toFixed(1)}px`);
          loader.style.setProperty('--hole', `${Math.max(0, h - 1).toFixed(1)}px`);
        }
        // Rueda (ronda 15): una línea fina, como el filo del iris entre proyectos. Debajo, el
        // círculo entero muy tenue; encima, el tramo cargado. Al abrir, la línea es el borde
        ringA_ = 1 - clamp01((hp - .45) / .55);
        ctx.lineCap = 'round';
        ctx.globalAlpha = .16 * wIn * ringA_; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(wx, wy, h, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp01(wIn * 1.2)); ctx.stroke();
        if (shown > 0) {
          ctx.globalAlpha = wIn * ringA_; ctx.lineWidth = op > 0 ? 1.2 : 1.6;
          ctx.beginPath(); ctx.arc(wx, wy, h, -Math.PI / 2 + hp * .6, -Math.PI / 2 + hp * .6 + Math.PI * 2 * shown); ctx.stroke();
          // La cabeza del tramo: un punto que corre por la línea
          if (shown < 1) { const ha = -Math.PI / 2 + Math.PI * 2 * shown; ctx.beginPath(); ctx.arc(wx + Math.cos(ha) * h, wy + Math.sin(ha) * h, 2.2, 0, Math.PI * 2); ctx.fill(); }
        }
        // Anillo de marcas que gira mientras carga (como los diales del túnel)
        const rot = t * .35 + shown * Math.PI * 1.5;
        ctx.globalAlpha = .45 * wIn * (1 - clamp01(op * 4)); ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < TICKS; i++) {
          const a = rot + i / TICKS * Math.PI * 2, r1 = Rw * .7, r2 = Rw * (i % 6 ? .76 : .82);
          ctx.moveTo(wx + Math.cos(a) * r1, wy + Math.sin(a) * r1); ctx.lineTo(wx + Math.cos(a) * r2, wy + Math.sin(a) * r2);
        }
        ctx.stroke();
        // Línea fina que une el texto con la rueda; se llena con la carga (y se va al final)
        const la = 1 - clamp01(fin / .3);
        const [x1, y1, x2, y2] = line, lp = clamp01(wIn * 1.3);
        const ex = x1 + (x2 - x1) * lp, ey = y1 + (y2 - y1) * lp;
        ctx.globalAlpha = .14 * la; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(ex, ey); ctx.stroke();
        const fx2 = x1 + (x2 - x1) * shown, fy2 = y1 + (y2 - y1) * shown;
        if (shown > 0 && la > 0) {
          ctx.globalAlpha = .85 * la; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(fx2, fy2); ctx.stroke();
          ctx.globalAlpha = la; ctx.beginPath(); ctx.arc(fx2, fy2, 2, 0, Math.PI * 2); ctx.fill();
        }
        // Porcentaje y segundos que quedan (viajan con la rueda y se apagan al abrir)
        meter.style.opacity = (wIn * (1 - clamp01(op * 3))).toFixed(3);
        meter.style.transform = `translate3d(${wx.toFixed(1)}px,${wy.toFixed(1)}px,0)`;
        pcEl.textContent = String(Math.round(shown * 100)).padStart(3, '0');
        const left = Math.max(0, (1 - timeP) * (T.pTo - T.pFrom)) / speed;
        lblEl.textContent = shown >= 1 ? tr('Listo', 'Ready') : `${LOADING} · ${left.toFixed(1).replace('.', tr(',', '.'))} s`;
      }
      ctx.globalAlpha = 1;

      // Nombre letra a letra; debajo, el texto de apoyo
      while (named < letters.length && t >= T.name + named * T.gapL) letters[named++].classList.add('is-on');
      while (lined < chars.length && t >= T.line + lined * T.gapC) chars[lined++].classList.add('is-on');
      // La web se monta tapada por el papel antes de abrir
      if (!mounted && shown > .9) { mounted = t; mount(); }
      const homeReady = !document.querySelector('#view .rl') || document.querySelector('#view .rl.is-ready') || t - mounted > 1.5;
      if (shown >= 1 && mounted && homeReady && !doneAt) { doneAt = t; closing = true; }
      if (fin > 0 && !loader.classList.contains('is-out')) loader.classList.add('is-out');
      if (op > 0 && !opened) { opened = true; open(); }
      if (op >= 1) {
        stop();
        removeEventListener('resize', size);
        loader.remove();
        done();
      }
    }, { always: true });
  });
}
