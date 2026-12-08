// HOME · Cabeza (prueba): el logotipo, esculpido y renderizado en Blender, como objeto 3D
// protagonista. Mira al cursor con un muelle, se lanza con el dedo o la rueda y cambia de
// material al tocarlo. Encima, la tinta líquida del cursor deja la página en negativo.
import { ticker, damp, clamp, reduced, isNarrow, finePointer } from '../lib.js';
import { pulse } from '../flow.js';
import { createHead } from '../head3d.js';
import { mountInk } from '../ink.js';

const TAU = Math.PI * 2;
const NAMES = { chrome: 'Cromo', ink: 'Tinta', clay: 'Yeso' };
const pad = n => String(n).padStart(2, '0');

export function mountCabeza(root) {
  root.innerHTML = `<div class="cb" id="cb">
    <p class="cb__word display" aria-hidden="true">disasterdiego</p>
    <canvas class="cb__gl" id="cb-gl"></canvas>
    <h1 class="sr">disasterdiego</h1>
    <p class="cb__k">Art direction · Design · Content</p>
    <p class="cb__mat"><span>Material</span><b id="cb-name">Cromo</b><small id="cb-n">01 / 03</small></p>
    <p class="cb__hint">${isNarrow() ? 'Arrastra para girar · toca para cambiar' : 'Arrastra o usa la rueda para girar · clic para cambiar de material'}</p>
    <a class="pt__back" href="#/lab" data-cursor-ui>← Lab</a>
  </div>`;
  const cb = root.querySelector('#cb'), canvas = root.querySelector('#cb-gl');
  const nameEl = root.querySelector('#cb-name'), nEl = root.querySelector('#cb-n');
  let head = null, alive = true, offInk = () => {};
  let W = 1, H = 1;
  const size = () => { W = cb.clientWidth; H = cb.clientHeight; head?.resize(W, H, Math.min(devicePixelRatio || 1, 1.75)); };
  addEventListener('resize', size, { passive: true });

  createHead(canvas).then(h => {
    if (!alive) { h?.destroy(); return; }
    head = h;
    if (!h) { cb.classList.add('is-flat'); return; }
    size();
    cb.classList.add('is-ready');
  }).catch(err => { console.error(err); cb.classList.add('is-flat'); });
  offInk = mountInk(cb);

  // Giro: el ratón marca hacia dónde mira; arrastrar y la rueda le dan impulso
  let yaw = reduced ? 0 : -2.6, vel = 0, pitch = .5, pv = 0, roll = 0, grow = reduced ? 1 : 0;
  let fy = 0, fp = 0, seen = 0, idle = 0;
  let down = false, moved = false, id = null, sx = 0, sy = 0, lx = 0, lt = 0, dragV = 0, pOff = 0;
  const onMove = e => {
    const b = cb.getBoundingClientRect();
    if (e.pointerType === 'mouse') { fy = ((e.clientX - b.left) / b.width - .5) * 1.05; fp = ((e.clientY - b.top) / b.height - .5) * .55; seen = 4; }
    if (!down || e.pointerId !== id) return;
    const now = performance.now(), dx = e.clientX - lx;
    if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 6) { moved = true; cb.classList.add('is-dragging'); try { cb.setPointerCapture(id); } catch {} }
    if (moved) {
      const d = dx * .0085;
      yaw += d;
      dragV = dragV * .5 + (d / Math.max(1, now - lt)) * 500;
      pOff = clamp((e.clientY - sy) / H, -.5, .5) * .9;
    }
    lx = e.clientX; lt = now;
  };
  const onDown = e => {
    if (e.button || e.target.closest('a,button')) return;
    down = true; moved = false; id = e.pointerId; sx = lx = e.clientX; sy = e.clientY; lt = performance.now(); dragV = 0; vel = 0;
  };
  const onUp = e => {
    if (!down || e.pointerId !== id) return;
    down = false; cb.classList.remove('is-dragging'); pOff = 0;
    if (moved) { if (performance.now() - lt < 90) vel = clamp(dragV, -26, 26); }
    else if (e.type === 'pointerup' && head) {
      const m = head.setMaterial(head.material + 1);
      nameEl.textContent = NAMES[m] || m; nEl.textContent = `${pad(head.material + 1)} / ${pad(head.count)}`;
      vel += 5.5; // un toque: media vuelta mientras cambia
    }
  };
  const onWheel = e => { e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; vel = clamp(vel + d * .012, -30, 30); };
  cb.addEventListener('pointerdown', onDown);
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  cb.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => {
    if (e.key === 'ArrowRight') vel += 7; else if (e.key === 'ArrowLeft') vel -= 7;
    else if (e.key === 'Enter' && head) { const m = head.setMaterial(head.material + 1); nameEl.textContent = NAMES[m] || m; nEl.textContent = `${pad(head.material + 1)} / ${pad(head.count)}`; }
  };
  addEventListener('keydown', onKey);

  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    seen = Math.max(0, seen - dt); idle += dt;
    // Sin ratón (móvil, o nadie mueve nada) se balancea solo
    const ty = seen > 0 ? fy : Math.sin(idle * .55) * .42, tp = seen > 0 ? fp : Math.sin(idle * .4 + 1) * .1;
    if (!(down && moved)) {
      if (Math.abs(vel) > 3.2) { vel *= Math.exp(-1.15 * dt); yaw += vel * dt; }
      else {
        // Muelle hacia la orientación más cercana que mira al cursor (algo de rebote)
        const goal = Math.round((yaw - ty) / TAU) * TAU + ty;
        vel += ((goal - yaw) * 46 - vel * 8.2) * dt;
        yaw += vel * dt;
      }
    }
    pv += ((tp + pOff - pitch) * 60 - pv * 10) * dt; pitch += pv * dt;
    roll = damp(roll, clamp(-vel * .014, -.22, .22), 6, dt);
    grow = damp(grow, 1, 3.2, dt);
    const nv = clamp(vel / 9, -1.4, 1.4);
    pulse.v = nv; pulse.raw = vel * 260;
    const s = (isNarrow() ? .44 : .64) * (.2 + .8 * grow);
    head?.draw({ yaw, pitch, roll, size: s, wobble: Math.min(1, Math.abs(vel) / 16), t, dt, y: isNarrow() ? .16 : .13 });
    cb.style.setProperty('--cbv', Math.min(1, Math.abs(nv)).toFixed(3));
  });

  return () => {
    alive = false;
    stop(); offInk();
    pulse.v = 0; pulse.raw = 0;
    removeEventListener('resize', size);
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onUp);
    removeEventListener('keydown', onKey);
    head?.destroy();
  };
}
