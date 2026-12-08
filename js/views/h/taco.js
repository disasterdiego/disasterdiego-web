// DESIGN · Taco de pósters. Una pila de láminas. La de arriba se coge y se lanza como una
// carta: sale con el peso y el giro que le des, y vuelve al fondo del taco; las de debajo
// suben con un muelle. La rueda lanza sola.
import { ticker, damp, clamp, reduced, isNarrow } from '../../lib.js';
import { pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell } from './kit.js';
import { ALL, esc, pad } from './des.js';

export function mountTaco(root) {
  const cards = ALL.filter((s, i) => !s.video).slice(0, 24);
  const { el, $ } = shell(root, 'taco', {
    kicker: `Taco · ${pad(cards.length)} láminas`,
    hint: isNarrow() ? 'Coge la de arriba y lánzala' : 'Coge la lámina de arriba y lánzala · la rueda o → lanzan solas',
    html: `<div class="tc__pile" id="tc-pile">${cards.map((s, i) => `<figure class="tc__c" data-i="${i}"><img src="${s.src}" alt="" draggable="false" loading="${i < 4 ? 'eager' : 'lazy'}"></figure>`).join('')}</div><p class="ds__meta"><span id="tc-k"></span><b id="tc-t"></b></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
  const C = [...el.querySelectorAll('.tc__c')].map((n, i) => ({ n, s: cards[i], x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, fly: 0, jr: rnd() * 9, jx: rnd() * 16, jy: rnd() * 12, d: i }));
  let order = C.slice(), grab = null, gx = 0, gy = 0, lx = 0, ly = 0, lt = 0, sx = 0, sy = 0, shown = null;
  const label = () => { const c = order[0]; if (c === shown) return; shown = c; $('#tc-k').textContent = `${c.s.post.n} · ${c.s.post.tag} · lámina ${pad(c.s.k + 1)} / ${pad(c.s.post.slides.length)}`; $('#tc-t').textContent = c.s.post.title; };
  label();
  const throwTop = (vx, vy, vr) => { const c = order[0]; if (c.fly) return; c.fly = 1; c.vx = vx; c.vy = vy; c.vr = vr; sound.tick?.(); };
  const dn = e => { if (e.button || e.target.closest('button,a')) return; const c = order[0]; if (c.fly || !e.target.closest('.tc__c')) return; grab = c; gx = e.clientX - c.x; gy = e.clientY - c.y; lx = e.clientX; ly = e.clientY; lt = performance.now(); sx = sy = 0; try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('is-dragging'); };
  const mv = e => { if (!grab) return; const now = performance.now(), dt = Math.max(1, now - lt); sx = sx * .5 + (e.clientX - lx) / dt * 500; sy = sy * .5 + (e.clientY - ly) / dt * 500; lx = e.clientX; ly = e.clientY; lt = now; grab.x = e.clientX - gx; grab.y = e.clientY - gy; grab.r = grab.x * .035; };
  const up = () => { if (!grab) return; const c = grab; grab = null; el.classList.remove('is-dragging'); if (Math.hypot(sx, sy) > 520 || Math.hypot(c.x, c.y) > 170) throwTop(sx * 1.6 || c.x * 4, sy * 1.6 || c.y * 4, sx * .25); };
  el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  let acc = 0; const onWheel = e => { e.preventDefault(); acc += Math.abs(e.deltaY) + Math.abs(e.deltaX); if (acc > 110) { acc = 0; const d = e.deltaY + e.deltaX > 0 ? 1 : -1; throwTop(d * (1500 + Math.random() * 500), -500 - Math.random() * 500, d * 260); } };
  el.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); throwTop(1700, -600, 280); } else if (e.key === 'ArrowLeft') throwTop(-1700, -600, -280); };
  addEventListener('keydown', onKey);
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const W = el.clientWidth, H = el.clientHeight; let e = 0;
    order.forEach((c, k) => {
      if (c.fly) {
        c.vy += 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; c.vx *= Math.exp(-.6 * dt);
        if (Math.abs(c.x) > W * .75 || c.y > H * .8) { c.fly = 0; order.splice(order.indexOf(c), 1); order.push(c); c.x = c.jx; c.y = 60; c.r = c.jr; c.back = 1; label(); }
        e += Math.hypot(c.vx, c.vy);
      } else if (c !== grab) { // muelle hacia su sitio en el taco
        const tx = k ? c.jx * Math.min(k, 6) * .22 : 0, ty = k ? c.jy * .3 + Math.min(k, 8) * 3.2 : 0, tr = k ? c.jr * Math.min(1, k * .5) : 0;
        c.x = damp(c.x, tx, 9, dt); c.y = damp(c.y, ty, 9, dt); c.r = damp(c.r, tr, 9, dt);
      }
      c.back = damp(c.back || 0, 0, 5, dt);
      const depth = c.fly ? 99 : cards.length - k;
      c.n.style.zIndex = depth; c.n.style.transform = `translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,0) rotate(${c.r.toFixed(2)}deg) scale(${(1 - Math.min(k, 8) * .006 - c.back * .06).toFixed(4)})`;
      c.n.style.opacity = k > 9 && !c.fly ? 0 : 1; c.n.style.filter = k && !c.fly ? `brightness(${(1 - Math.min(k, 8) * .035).toFixed(3)})` : '';
    });
    pulse.v = clamp(e / 2600, 0, 1.2);
  });
  return () => { stop(); el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey); pulse.v = 0; };
}
