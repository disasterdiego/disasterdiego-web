// CONTENT · Pared de pantallas. Una pared curva de pantallas verticales, en marcha. Al
// señalar una, se acerca y el resto se desenfoca; con un clic se queda fija y entra su
// sonido (solo los vídeos propios tienen audio).
import { ticker, damp, clamp, mod, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell } from './kit.js';
import { CLIPS, NC, media, esc, pad } from './con.js';

export function mountPantallas(root) {
  const narrow = isNarrow(), COLS = narrow ? 7 : 11, ROWS = narrow ? 2 : 3, tiles = [];
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) tiles.push({ c, r, clip: CLIPS[(c * ROWS + r * 3 + c) % NC] });
  const { el, $ } = shell(root, 'pantallas', {
    gesture: 'x',
    kicker: `Pared · ${pad(tiles.length)} pantallas`,
    hint: narrow ? 'Desliza por la pared · toca una pantalla' : 'Rueda o arrastra por la pared · señala una pantalla · clic: se fija y suena',
    html: `<div class="pw__stage"><div class="pw__wall" id="pw-wall">${tiles.map((t, i) => `<figure class="pw__t" data-i="${i}">${media(t.clip)}<figcaption>${t.clip.n} ${esc(t.clip.title)}</figcaption></figure>`).join('')}</div></div>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const N = [...el.querySelectorAll('.pw__t')];
  const flow = createFlow(el, { axis: 'x', stiffness: 5, step: 300, min: -900, max: 900 });
  let hov = -1, lock = -1;
  const over = e => { const f = e.target.closest?.('.pw__t'); hov = f ? +f.dataset.i : -1; };
  el.addEventListener('pointerover', over);
  el.addEventListener('click', e => { if (flow.dragging) return; const f = e.target.closest('.pw__t'); const i = f ? +f.dataset.i : -1; lock = lock === i ? -1 : i; N.forEach((n, k) => { const v = n.querySelector('video'); if (v) v.muted = k !== lock; }); });
  const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target.querySelector('video'); if (v) { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); } }), { root: el });
  N.forEach(n => io.observe(n));
  const K = N.map(() => 0);
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), W = el.clientWidth, H = el.clientHeight;
    const th = H * (narrow ? .3 : .25), tw = th * 9 / 16, gap = 10, R = Math.max(W * .9, 900), step = (tw + gap) / R, foc = lock >= 0 ? lock : hov;
    N.forEach((n, i) => {
      const t = tiles[i], a = (t.c - (COLS - 1) / 2) * step - flow.pos / R, y = (t.r - (ROWS - 1) / 2) * (th + gap) + (t.c % 2 ? th * .16 : -th * .16);
      K[i] = damp(K[i], i === foc ? 1 : 0, 8, dt);
      n.style.width = `${tw}px`; n.style.height = `${th}px`;
      // La pared es un arco: cada pantalla mira al centro; la señalada sale hacia ti
      n.style.transform = `translate3d(${(Math.sin(a) * R - tw / 2).toFixed(1)}px,${(y - th / 2).toFixed(1)}px,${(R - Math.cos(a) * R) * -1 + K[i] * 190}px) rotateY(${(-a).toFixed(4)}rad) scale(${(1 + K[i] * .5).toFixed(3)})`;
      n.style.zIndex = Math.round(K[i] * 100); n.style.filter = foc >= 0 && !reduced ? `blur(${((1 - K[i]) * 3.2).toFixed(1)}px) brightness(${(.62 + K[i] * .38).toFixed(2)})` : '';
      n.classList.toggle('is-on', i === foc);
    });
    pulse.v = vel;
  });
  return () => { stop(); io.disconnect(); flow.destroy(); el.removeEventListener('pointerover', over); N.forEach(n => n.querySelector('video')?.pause()); };
}
