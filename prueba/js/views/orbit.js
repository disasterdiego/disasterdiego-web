// DESIGN · Órbita: las piezas de cada post giran en 3D alrededor de la cabeza pixelada.
// Rueda, arrastre o flechas hacen girar la órbita con inercia; el ratón la inclina.
// La pieza que queda delante es el post activo: clic para abrir su carrusel.
import { DESIGN } from '../data.js';
import { setCursorLabel } from '../main.js';
import { createFlow } from '../flow.js';
import { ticker, damp, mod, isNarrow, esc, finePointer } from '../lib.js';
import { thumb } from './design.js';

const pad = n => String(n).padStart(2, '0');
const PER = 3;            // piezas por post en la órbita
const DEG = Math.PI / 180;

export function mountOrbit(host, { open, index, col }) {
  const N = DESIGN.length;
  const cards = [];
  DESIGN.forEach((d, i) => d.slides.slice(0, PER).forEach((src, k) => cards.push({ i, k, src })));
  const M = cards.length;
  // Reparto: los posts ocupan sectores iguales; dentro, sus piezas a tres alturas
  cards.forEach((c, n) => {
    c.a = ((c.i + (c.k - 1) * .27) / N) * Math.PI * 2;
    c.y = [0, -1, 1][c.k] * (.78 + ((n * 37) % 11) / 40);
    c.r = 1 + [0, .16, -.12][c.k];
    c.tilt = (((n * 53) % 13) - 6) * .9;
  });
  host.insertAdjacentHTML('beforeend', `<div class="ob" data-gesture="x">
      <div class="ob__ring">
        <div class="ob__core" aria-hidden="true"><img src="../assets/id/logo-mark.png" alt="" draggable="false"></div>
        ${cards.map((c, n) => `<button type="button" class="ob__c" data-n="${n}" aria-label="${esc(DESIGN[c.i].title)}"><img src="${thumb(c.src, 520)}" alt="" draggable="false" loading="lazy"></button>`).join('')}
      </div>
      <div class="ob__floor" aria-hidden="true"></div>
    </div>`);
  const ob = host.querySelector('.ob'), ring = ob.querySelector('.ob__ring'), core = ob.querySelector('.ob__core');
  const els = [...ob.querySelectorAll('.ob__c')];
  els.forEach(el => {
    const im = el.querySelector('img'), ok = () => el.classList.add('is-ready');
    if (im.complete && im.naturalWidth) ok(); else im.addEventListener('load', ok, { once: true });
  });
  const info = document.createElement('div');
  info.className = 'ar__info ob__info';
  info.setAttribute('aria-live', 'polite');
  info.innerHTML = '<p class="ar__pills"><span class="ar__pill" id="ob-n"></span><span class="ar__pill" id="ob-tag"></span></p><h2 id="ob-t"></h2><p class="ar__d" id="ob-d"></p>';
  col.prepend(info);

  let W = 0, H = 0, R = 0, cw = 0, lift = 0;
  const size = () => {
    W = ob.clientWidth; H = ob.clientHeight;
    const narrow = isNarrow();
    cw = narrow ? Math.min(W * .26, 130) : Math.min(H * .17, W * .1, 170);
    R = narrow ? W * .44 : Math.min(W * .27, H * .46);
    lift = H * (narrow ? .16 : .2);
    ob.style.setProperty('--cw', `${cw.toFixed(1)}px`);
    ob.style.setProperty('--core', `${Math.min(H * .4, W * .34).toFixed(1)}px`);
  };
  size();
  addEventListener('resize', size);

  const PX = 5;             // px de gesto por grado
  let cur = -1, hover = -1, mx = 0, my = 0, tmx = 0, tmy = 0;
  const setCur = i => {
    if (i === cur) return;
    cur = i;
    index.setActive(i);
    const d = DESIGN[i];
    info.querySelector('#ob-n').textContent = `${pad(i + 1)}/${pad(N)}`;
    info.querySelector('#ob-tag').textContent = d.tag || 'Post';
    info.querySelector('#ob-t').textContent = d.title;
    info.querySelector('#ob-d').textContent = d.desc || '';
    els.forEach((el, n) => el.classList.toggle('is-cur', cards[n].i === i));
  };
  const sector = 360 / N;
  const flow = createFlow(ob, {
    axis: 'x', stiffness: 6.5, step: sector * PX,
    snap: t => Math.round(t / (sector * PX)) * sector * PX,
    onTap: e => {
      const b = e.target.closest('.ob__c');
      if (!b) return;
      const c = cards[+b.dataset.n];
      if (c.i === cur) open(c.i, b.querySelector('img'));
      else api.go(c.i);
    },
  });
  const onMove = e => {
    const r = ob.getBoundingClientRect();
    tmx = ((e.clientX - r.left) / r.width - .5) * 2; tmy = ((e.clientY - r.top) / r.height - .5) * 2;
    const b = e.target.closest?.('.ob__c');
    const h = b ? +b.dataset.n : -1;
    if (h !== hover) { hover = h; setCursorLabel(h >= 0 ? (cards[h].i === cur ? 'Abrir' : esc(DESIGN[cards[h].i].title)) : ''); }
  };
  if (finePointer) ob.addEventListener('pointermove', onMove, { passive: true });
  const onOut = () => { hover = -1; tmx = tmy = 0; setCursorLabel(''); };
  ob.addEventListener('pointerleave', onOut);

  let vis = 0, spin = 0;
  const stop = ticker.add((dt, t) => {
    const v = flow.update(dt);
    vis = damp(vis, 1, 2.6, dt);
    mx = damp(mx, tmx, 4, dt); my = damp(my, tmy, 4, dt);
    const ang = -(flow.pos / PX) * DEG;                    // giro de la órbita
    spin += v * dt * 5;
    ring.style.transform = `rotateX(${(-9 + my * -5 - Math.abs(v) * 5).toFixed(2)}deg) rotateY(${(mx * 5).toFixed(2)}deg)`;
    // La cabeza mira al cursor y se sacude con la velocidad
    core.style.transform = `translate3d(${(mx * 14).toFixed(1)}px,${(my * 10).toFixed(1)}px,0) rotate(${(Math.sin(spin * 2.1) * Math.min(1, Math.abs(v) * 3) * 7).toFixed(2)}deg) scale(${(1 + Math.abs(v) * .08).toFixed(3)})`;
    core.style.setProperty('--cv', v.toFixed(3));
    let best = -2, bi = 0;
    cards.forEach((c, n) => {
      const A = c.a + ang;
      const s = Math.sin(A), co = Math.cos(A);              // co = 1 → delante
      const rr = R * c.r * (1 + (1 - vis) * .7);
      const x = s * rr * 1.22, z = co * rr * .85, y = c.y * lift + Math.sin(t * .5 + n) * 5 * (1 - Math.min(1, Math.abs(v) * 4));
      const depth = (co + 1) / 2;                           // 0 detrás · 1 delante
      if (co > best) { best = co; bi = c.i; }
      const el = els[n];
      const sc = (.74 + depth * .3) * (hover === n ? 1.07 : 1);
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${(s * -32).toFixed(2)}deg) rotateZ(${(c.tilt * (1 - depth * .7) + v * -9).toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      el.style.opacity = ((.18 + depth * .82) * vis).toFixed(3);
      el.style.setProperty('--d', depth.toFixed(3));
    });
    setCur(bi);
    ob.style.setProperty('--ov', v.toFixed(3));
    ob.style.setProperty('--oa', Math.abs(v).toFixed(3));
  });

  const api = {
    go(i) {
      // Giro más corto hasta poner delante la primera pieza del post
      const want = (DESIGN.length ? (i / N) * 360 : 0) * PX;
      const full = 360 * PX;
      flow.by(mod(want - flow.target + full / 2, full) - full / 2);
    },
    off() {
      stop();
      flow.destroy();
      setCursorLabel('');
      info.remove();
      removeEventListener('resize', size);
    },
  };
  return api;
}
