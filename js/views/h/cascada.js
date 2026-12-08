// CONTENT · Cascada. Columnas de reels que caen cada una a su ritmo. Cada columna tiene su
// propia inercia: se arrastra por separado, se lanza y sigue; la rueda mueve la que
// tienes debajo. Las que no tocas siguen bajando solas.
import { ticker, damp, clamp, mod, reduced, isNarrow } from '../../lib.js';
import { pulse } from '../../flow.js';
import { shell } from './kit.js';
import { CLIPS, NC, media, esc, pad } from './con.js';

export function mountCascada(root) {
  const narrow = isNarrow(), NCOL = narrow ? 3 : 5, PER = 6;
  const { el } = shell(root, 'cascada', {
    kicker: 'Cascada · cada columna, su inercia',
    hint: narrow ? 'Arrastra cada columna por separado' : 'Arrastra y lanza cada columna por separado · la rueda mueve la que señalas',
    html: `<div class="cs2__cols" id="cs2">${Array.from({ length: NCOL }, (_, c) => `<div class="cs2__col" data-c="${c}">${Array.from({ length: PER }, (_, k) => { const cl = CLIPS[(c * 3 + k * (c % 2 ? 3 : 5)) % NC]; return `<figure class="cs2__t">${media(cl)}<figcaption><b>${cl.n}</b>${esc(cl.title)}</figcaption></figure>`; }).join('')}</div>`).join('')}</div>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const cols = [...el.querySelectorAll('.cs2__col')].map((n, c) => ({ n, tiles: [...n.children], pos: c * 137, v: 0, drift: (c % 2 ? -1 : 1) * (26 + c * 9), grab: false, ly: 0, lt: 0, idle: 9 }));
  let hov = null;
  const dn = e => { const n = e.target.closest?.('.cs2__col'); if (!n || e.button) return; const c = cols[+n.dataset.c]; c.grab = true; c.ly = e.clientY; c.lt = performance.now(); c.v = 0; c.id = e.pointerId; try { n.setPointerCapture(e.pointerId); } catch {} };
  const mv = e => { const n = e.target.closest?.('.cs2__col'); hov = n ? cols[+n.dataset.c] : hov; for (const c of cols) if (c.grab && c.id === e.pointerId) { const now = performance.now(), d = e.clientY - c.ly; c.pos -= d; c.v = c.v * .5 - d / Math.max(1, now - c.lt) * 500; c.ly = e.clientY; c.lt = now; c.idle = 0; } };
  const up = e => { for (const c of cols) if (c.id === e.pointerId) c.grab = false; };
  el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const onWheel = e => { e.preventDefault(); const c = hov || cols[Math.floor(NCOL / 2)]; c.v += e.deltaY * 9; c.idle = 0; };
  el.addEventListener('wheel', onWheel, { passive: false });
  const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target.querySelector('video'); if (v) { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); } }), { root: el });
  cols.forEach(c => c.tiles.forEach(t => io.observe(t)));
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const H = el.clientHeight, W = el.clientWidth, cw = (W - (narrow ? 16 : 40) - (NCOL - 1) * 10) / NCOL, th = cw * 16 / 9, pitch = th + 10, total = PER * pitch; let e = 0;
    cols.forEach(c => {
      c.idle += dt;
      if (!c.grab) { c.v *= Math.exp(-1.6 * dt); c.pos += (c.v + (reduced ? 0 : c.drift * clamp(c.idle - .8, 0, 1))) * dt; }
      e += Math.abs(c.v);
      const stretch = reduced ? 1 : 1 + clamp(Math.abs(c.v) / 9000, 0, .12);
      c.tiles.forEach((t, k) => { const y = mod(k * pitch - c.pos + pitch, total) - pitch; t.style.height = `${th}px`; t.style.transform = `translate3d(0,${y.toFixed(1)}px,0) scaleY(${stretch.toFixed(4)})`; });
    });
    pulse.v = clamp(e / 6000, 0, 1.2);
  });
  return () => { stop(); io.disconnect(); el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('wheel', onWheel); pulse.v = 0; };
}
