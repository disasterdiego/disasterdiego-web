// Prueba v3 · ronda 3. La intro original, más rápida y recompuesta (unos 3,5 s; 1,6 s si ya se vio):
// 1. Los puntos de tu cara (el logo) llegan girando y se posan en el centro, como siempre.
// 2. El logo se encoge un poco y se queda en el centro.
// 3. A su izquierda se escribe «disasterdiego» letra a letra; a su derecha, una barra de carga
//    rectangular, fina (trazo de 1 px y relleno), del mismo ancho que el nombre: la composición
//    queda simétrica. En el móvil, en columna: logo, nombre y barra debajo.
// 4. Cargado, nombre y barra se apagan y los puntos del logo hacen zoom desde el centro mientras
//    se abre el círculo por el que aparece la web.
// La carga es real (fuente, fotos de la home y página): si va más lenta que el reloj, espera.
import { ticker, reduced, esc } from './lib.js';
import { DOTS, STEP } from './facedots.js';
import { tr } from './i18n.js';

const clamp01 = t => (t < 0 ? 0 : t > 1 ? 1 : t);
const quartOut = t => 1 - (1 - t) ** 4;
const inOut = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const backOut = t => { const c = 1.5, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function loading() {
  const parts = [
    document.fonts?.load("400 40px 'Syne Mono'").catch(() => {}),
    ...['sculpt', 'color'].map(n => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = `../assets/home/${n}.webp`; })),
    document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true })),
  ];
  const st = { done: 0, total: parts.length };
  parts.forEach(p => Promise.resolve(p).then(() => { st.done++; }));
  return st;
}

export function runIntroNueva({ quick = false, mount = () => {}, open = () => {} } = {}) {
  const loader = document.getElementById('loader');
  loader.classList.add('ld--n');
  const cv = document.getElementById('loader-dots');
  const box = document.getElementById('loader-type');
  const nameEl = document.getElementById('loader-name');
  const meter = document.getElementById('loader-meter');
  const pcEl = document.getElementById('loader-pc');
  const lblEl = document.getElementById('loader-lbl');
  const ctx = cv.getContext('2d');
  const real = loading();
  nameEl.innerHTML = [...'disasterdiego'].map(ch => `<span class="ld__ch">${esc(ch)}</span>`).join('');
  const letters = [...nameEl.children];
  const LOADING = tr('Cargando', 'Loading');

  // Tiempos (s)
  const T = reduced
    ? { blank: 0, spread: 0, travel: .01, ripple: -9, shrink: 0, shrinkDur: 0, name: 0, gapL: 0, bar: 0, pFrom: 0, pTo: .5, hold: .05, out: .2, zoom: .4 }
    : quick
      ? { blank: .05, spread: .25, travel: .45, ripple: -9, shrink: .35, shrinkDur: .35, name: .3, gapL: .015, bar: .35, pFrom: .4, pTo: 1, hold: .05, out: .25, zoom: .7 }
      : { blank: .12, spread: .55, travel: .7, ripple: 1.3, shrink: 1.15, shrinkDur: .6, name: 1.4, gapL: .035, bar: 1.5, pFrom: 1.6, pTo: 2.9, hold: .12, out: .3, zoom: .95 };

  const N = DOTS.length;
  const dots = DOTS.map(([x, y], i) => {
    const a = Math.atan2(y, x), d = Math.hypot(x, y);
    const sweep = ((a + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2);
    return { x, y, a, d, delay: T.blank + (sweep * .82 + rnd(i) * .18) * T.spread, spin: 1.1 + rnd(i + 9) * .7, far: .55 + rnd(i + 3) * .45 };
  });

  let W = 1, H = 1, dpr = 1, ink = '#111', L = null;
  const layout = () => {
    const narrow = W < 820;
    const tw = Math.ceil(nameEl.offsetWidth), th = Math.ceil(nameEl.offsetHeight);
    const F = narrow ? Math.round(Math.min(118, W * .3)) : Math.round(Math.max(84, Math.min(124, W * .075)));
    const F0 = Math.min(W, H) * (narrow ? .5 : .34);
    const gap = narrow ? 26 : Math.round(Math.max(28, Math.min(52, W * .03)));
    const bh = Math.max(12, Math.round(th * .62));
    let fx, fy, tx, ty, bx, by;
    if (narrow) {
      fx = W / 2; fy = H * .42;
      tx = W / 2 - tw / 2; ty = fy + F / 2 + gap;
      bx = W / 2 - tw / 2; by = ty + th + 30;
    } else {
      fx = W / 2; fy = H / 2;
      tx = fx - F / 2 - gap - tw; ty = fy - th / 2;
      bx = fx + F / 2 + gap; by = fy - bh / 2;
    }
    L = { F, F0, fx, fy, bx: Math.round(bx), by: Math.round(by), bw: tw, bh };
    box.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0)`;
    meter.style.transform = `translate3d(${L.bx}px,${L.by}px,0)`;
    meter.style.width = `${L.bw}px`;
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

  let named = 0, mounted = 0, doneAt = 0, opened = false, shown = 0;
  const t0 = performance.now();
  return new Promise(done => {
    const stop = ticker.add(dt => {
      const t = (performance.now() - t0) / 1000;
      // Carga: lo menor entre la real y el reloj
      const realP = real.done / real.total;
      const timeP = T.pTo > T.pFrom ? clamp01((t - T.pFrom) / (T.pTo - T.pFrom)) : 1;
      const target = Math.min(realP, timeP);
      shown += (target - shown) * Math.min(1, dt * 12);
      if (target >= 1 && shown > .995) shown = 1;
      const fin = doneAt ? t - doneAt - T.hold : -1;
      const outP = fin > 0 ? clamp01(fin / T.out) : 0;                 // nombre y barra se van
      const zp = fin > 0 ? clamp01((fin - T.out * .55) / T.zoom) : 0;  // zoom y círculo

      // Logo: grande al llegar, luego un poco más pequeño; al final, zoom desde el centro
      const sp = T.shrinkDur ? inOut(clamp01((t - T.shrink) / T.shrinkDur)) : 1;
      const F = L.F0 + (L.F - L.F0) * sp, u = F / 2;
      const cx = L.fx, cy = L.fy;
      const Rmax = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 40;
      const zEnd = Rmax / (u * .85);
      const z = 1 + (zEnd - 1) * zp ** 2.4;
      const r0 = Math.max(1.1, STEP * u * .42);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = ink; ctx.strokeStyle = ink;
      const reach = Math.min(W, H) * (quick || reduced ? .16 : .55);
      const faceA = 1 - clamp01((zp - .25) / .75) ** 1.4;
      for (let i = 0; i < N; i++) {
        const D = dots[i];
        const p = reduced ? 1 : clamp01((t - D.delay) / T.travel);
        if (p <= 0) continue;
        const e = quartOut(p);
        const ang = D.a - D.spin * (1 - e) ** 1.6;
        const dist = (D.d * u + D.far * reach * (1 - e)) * z;
        let r = r0 * backOut(clamp01((p - .3) / .7)) * (1 + (z - 1) * .35);
        const s = t - T.ripple - (D.x + 1) * .14;
        if (s > 0 && s < .28) r *= 1 + .5 * Math.sin(Math.PI * s / .28);
        const al = clamp01(p * 3) * (.4 + .6 * clamp01((p - .3) / .7)) * faceA;
        if (al <= .01) continue;
        ctx.globalAlpha = al;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // El círculo que destapa la web crece con el logo
      if (zp > 0) {
        loader.style.setProperty('--hx', `${cx.toFixed(1)}px`);
        loader.style.setProperty('--hy', `${cy.toFixed(1)}px`);
        loader.style.setProperty('--hole', `${((Rmax + 2) * (z - 1) / (zEnd - 1)).toFixed(1)}px`);
      }

      // Barra de carga: rectángulo de 1 px que se dibuja de izquierda a derecha; dentro, el relleno
      const wIn = reduced ? 1 : clamp01((t - T.bar) / .45);
      if (wIn > 0) {
        const { bx, by, bw, bh } = L, ba = (1 - outP);
        const ow = bw * inOut(clamp01(wIn * 1.15));
        ctx.globalAlpha = .9 * ba; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx + .5, by + .5); ctx.lineTo(bx + .5 + ow, by + .5);
        ctx.moveTo(bx + .5, by + bh - .5); ctx.lineTo(bx + .5 + ow, by + bh - .5);
        ctx.moveTo(bx + .5, by + .5); ctx.lineTo(bx + .5, by + bh - .5);
        if (wIn >= 1) { ctx.moveTo(bx + bw - .5, by + .5); ctx.lineTo(bx + bw - .5, by + bh - .5); }
        ctx.stroke();
        // Relleno con un pelo de aire dentro del marco, y marcas finas cada 10 %
        ctx.globalAlpha = ba;
        const ins = 3, fw = (bw - ins * 2) * shown;
        if (fw > 0) ctx.fillRect(bx + ins, by + ins, fw, bh - ins * 2);
        ctx.globalAlpha = .22 * ba * wIn;
        ctx.beginPath();
        for (let k = 1; k < 10; k++) { const x = Math.round(bx + bw * k / 10) + .5; ctx.moveTo(x, by + bh + 4); ctx.lineTo(x, by + bh + (k === 5 ? 9 : 7)); }
        ctx.stroke();
        meter.style.opacity = (wIn * ba).toFixed(3);
        pcEl.textContent = `${String(Math.round(shown * 100)).padStart(3, '0')} %`;
        lblEl.textContent = shown >= 1 ? tr('Listo', 'Ready') : LOADING;
      }
      ctx.globalAlpha = 1;

      while (named < letters.length && t >= T.name + named * T.gapL) letters[named++].classList.add('is-on');
      if (!mounted && shown > .9) { mounted = t; mount(); }
      const homeReady = !document.querySelector('#view .rl') || document.querySelector('#view .rl.is-ready') || t - mounted > 1.5;
      if (shown >= 1 && mounted && homeReady && !doneAt) doneAt = t;
      if (fin > 0 && !loader.classList.contains('is-out')) loader.classList.add('is-out');
      if (zp > 0 && !opened) { opened = true; open(); }
      if (zp >= 1) {
        stop();
        removeEventListener('resize', size);
        loader.remove();
        done();
      }
    }, { always: true });
  });
}
