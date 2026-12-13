// ABOUT · Marcas con gravedad. Las marcas con las que ha trabajado caen como objetos: se
// amontonan, se cogen y se lanzan. Cada una es una cápsula con peso y giro. Los premios
// serían de cromo y pesarían más: como la web aún no los tiene, sus dos fichas van
// marcadas «por rellenar».
import { ticker, clamp, reduced, isNarrow } from '../../lib.js';
import { pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell } from './kit.js';
import { A, BRANDS, LOGOS, esc, pad } from './abo.js';

export function mountGravedad(root) {
  const items = [...BRANDS.map(b => ({ t: b })), ...A.awards.map(a => ({ t: a.what, award: true }))];
  const { el, $ } = shell(root, 'gravedad', {
    kicker: `${pad(BRANDS.length)} marcas · ${pad(A.awards.length)} premios por rellenar`,
    hint: isNarrow() ? 'Coge una marca y lánzala · agita con «Otra vez»' : 'Coge una marca y lánzala contra las demás · «Otra vez» las suelta de nuevo',
    html: `<div class="gv__pit" id="gv">${items.map((it, i) => `<div class="gv__b${it.award ? ' gv__b--aw' : ''}" data-i="${i}">${it.logo ? `<img src="${it.logo}" alt="${esc(it.t)}" draggable="false">` : `<span>${esc(it.t)}</span>`}</div>`).join('')}</div><button type="button" class="gv__again" id="gv-again" data-cursor-ui>Otra vez</button>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const pit = $('#gv'), B = [...pit.children].map((n, i) => ({ n, it: items[i], x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, w: 1, h: 1, m: items[i].award ? 3 : 1 }));
  let W = 1, H = 1, grab = null, gx = 0, gy = 0, px = 0, py = 0, pvx = 0, pvy = 0, lt = 0;
  const drop = () => { W = pit.clientWidth; H = pit.clientHeight; B.forEach((b, i) => { b.w = b.n.offsetWidth; b.h = b.n.offsetHeight; b.x = W * (.15 + .7 * ((i * 37) % 100) / 100); b.y = -b.h - i * 90; b.a = ((i * 53) % 60 - 30) * .02; b.vx = 0; b.vy = 0; b.va = ((i % 3) - 1) * 1.5; }); };
  requestAnimationFrame(drop); document.fonts?.ready.then(() => requestAnimationFrame(drop));
  $('#gv-again').addEventListener('click', drop);
  const dn = e => { const n = e.target.closest?.('.gv__b'); if (!n || e.button) return; grab = B[+n.dataset.i]; const r = pit.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; gx = px - grab.x; gy = py - grab.y; lt = performance.now(); try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('is-dragging'); };
  const mv = e => { if (!grab) return; const r = pit.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, now = performance.now(), dt = Math.max(1, now - lt); pvx = pvx * .5 + (x - px) / dt * 500; pvy = pvy * .5 + (y - py) / dt * 500; px = x; py = y; lt = now; };
  const up = () => { if (grab) { grab.vx = pvx; grab.vy = pvy; grab = null; el.classList.remove('is-dragging'); } };
  el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const onResize = () => { W = pit.clientWidth; H = pit.clientHeight; };
  addEventListener('resize', onResize, { passive: true });
  // Cada cápsula se toca con las demás por sus dos extremos y su centro (tres círculos)
  const pts = b => { const r = b.h / 2, l = Math.max(0, b.w / 2 - r), c = Math.cos(b.a), s = Math.sin(b.a); return [[b.x - c * l, b.y - s * l, r], [b.x, b.y, r], [b.x + c * l, b.y + s * l, r]]; };
  const stop = ticker.add(dt0 => {
    const steps = 2, dt = Math.min(dt0, .033) / steps; let e = 0;
    for (let s = 0; s < steps; s++) {
      for (const b of B) {
        if (b === grab) { b.vx = (px - gx - b.x) * 18; b.vy = (py - gy - b.y) * 18; b.va *= .9; } else b.vy += 1900 * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.vx *= .999; b.va *= .992;
        for (const [x, y, r] of pts(b)) {
          if (y + r > H) { const d = y + r - H; b.y -= d; if (b.vy > 0) { if (b.vy > 420) sound.tick?.(); b.vy *= -.22; } b.vx *= .9; b.va += (x - b.x) * -.0009 * Math.abs(b.vy) - b.va * .08; b.a -= Math.sin(b.a * 2) * .035 * (Math.abs(Math.cos(b.a)) > .2 ? 1 : 0); }
          if (x - r < 0) { b.x += r - x; b.vx = Math.abs(b.vx) * .4; } else if (x + r > W) { b.x -= x + r - W; b.vx = -Math.abs(b.vx) * .4; }
        }
      }
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
        const a = B[i], b = B[j]; if (Math.abs(a.x - b.x) > (a.w + b.w) / 2 || Math.abs(a.y - b.y) > (a.w + b.w) / 2) continue;
        for (const p of pts(a)) for (const q of pts(b)) {
          const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || .01, m = p[2] + q[2]; if (d >= m) continue;
          const nx = dx / d, ny = dy / d, ov = m - d, ta = b.m / (a.m + b.m), tb = a.m / (a.m + b.m);
          if (a !== grab) { a.x -= nx * ov * ta; a.y -= ny * ov * ta; } if (b !== grab) { b.x += nx * ov * tb; b.y += ny * ov * tb; }
          const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { const jn = -rv * 1.2; if (a !== grab) { a.vx -= nx * jn * ta; a.vy -= ny * jn * ta; a.va += ((p[0] - a.x) * ny - (p[1] - a.y) * nx) * jn * .00012 * ta; } if (b !== grab) { b.vx += nx * jn * tb; b.vy += ny * jn * tb; b.va -= ((q[0] - b.x) * ny - (q[1] - b.y) * nx) * jn * .00012 * tb; } }
        }
      }
    }
    for (const b of B) { b.n.style.transform = `translate3d(${(b.x - b.w / 2).toFixed(1)}px,${(b.y - b.h / 2).toFixed(1)}px,0) rotate(${b.a.toFixed(4)}rad)`; e += Math.hypot(b.vx, b.vy); }
    pulse.v = clamp(e / 9000, 0, 1.2);
  });
  return () => { stop(); el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('resize', onResize); pulse.v = 0; };
}
