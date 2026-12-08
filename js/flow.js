// FLOW: un único motor de movimiento para toda la web.
// Rueda, arrastre (con lanzamiento), teclado y dedo empujan el mismo destino; la posición
// lo persigue con la misma inercia en todas las vistas. La velocidad se publica en `pulse`
// para que el resto de la interfaz (HUD, grano, aberración) reaccione: nada es estanco.
import { damp, clamp, reduced } from './lib.js';

// Latido global: velocidad normalizada (-1..1 aprox.) de la vista que se esté moviendo
export const pulse = { v: 0, raw: 0 };

export function createFlow(el, {
  axis = 'x',            // eje principal del gesto de arrastre
  wheel = 1,             // sensibilidad de la rueda
  drag = 1,              // sensibilidad del arrastre
  stiffness = 9,         // cuánto tarda la posición en alcanzar al destino
  snap = null,           // (destino) => destino ajustado, cuando el gesto se calma
  step = 400,            // px por pulsación de flecha
  min = -Infinity, max = Infinity,
  onTap = null,
  onOver = null,         // (px) empuje más allá de un límite: para «sigue para pasar al siguiente»
  keys = true,
} = {}) {
  let target = 0, pos = 0, vel = 0, last = 0, idle = 0, down = false, moved = false;
  let sx = 0, sy = 0, lx = 0, ly = 0, id = null, fling = 0, lt = 0;
  const horiz = axis === 'x';

  const push = d => { const want = target + d; target = clamp(want, min, max); idle = 0; if (onOver && want !== target) onOver(want - target); };

  const onWheel = e => {
    e.preventDefault();
    // El trackpad manda en cualquier dirección: se usa el eje dominante del gesto
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    push(d * (e.deltaMode === 1 ? 32 : 1) * wheel);
  };
  const dn = e => {
    if (e.button) return;
    down = true; moved = false; id = e.pointerId; fling = 0;
    sx = lx = e.clientX; sy = ly = e.clientY; lt = performance.now();
  };
  const mv = e => {
    if (!down || e.pointerId !== id) return;
    const dx = e.clientX - lx, dy = e.clientY - ly, now = performance.now();
    if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 6) {
      moved = true;
      try { el.setPointerCapture(id); } catch {}
      el.classList.add('is-dragging');
    }
    if (moved) {
      const d = -(horiz ? dx : dy) * drag;
      push(d);
      const dt = Math.max(1, now - lt);
      fling = fling * .6 + (d / dt) * .4; // px/ms, suavizado
    }
    lx = e.clientX; ly = e.clientY; lt = now;
  };
  const up = e => {
    if (!down || e.pointerId !== id) return;
    down = false;
    el.classList.remove('is-dragging');
    if (moved) {
      // Lanzamiento: el gesto sigue un poco según la velocidad con la que se soltó
      if (performance.now() - lt < 80) push(clamp(fling * 260, -1400, 1400));
    } else if (e.type === 'pointerup') onTap?.(e);
  };
  const onKey = e => {
    if (e.target.closest?.('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return;
    const fwd = horiz ? 'ArrowRight' : 'ArrowDown', back = horiz ? 'ArrowLeft' : 'ArrowUp';
    if (e.key === fwd || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) { push(step); e.preventDefault(); }
    else if (e.key === back || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) { push(-step); e.preventDefault(); }
  };

  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('pointerdown', dn);
  addEventListener('pointermove', mv, { passive: true });
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  if (keys) addEventListener('keydown', onKey);

  return {
    get pos() { return pos; },
    get target() { return target; },
    get vel() { return vel; },
    get dragging() { return down && moved; },
    // Avanza un cuadro. Devuelve la velocidad normalizada (px/s ÷ 2400, acotada)
    update(dt) {
      idle += dt;
      if (snap && !down && idle > .12) target = damp(target, snap(target), 7, dt);
      last = pos;
      pos = reduced ? target : damp(pos, target, stiffness, dt);
      const raw = (pos - last) / Math.max(dt, .001);
      vel = damp(vel, clamp(raw / 2400, -1.4, 1.4), 12, dt);
      pulse.v = vel; pulse.raw = raw;
      return vel;
    },
    to(x, now = false) { target = clamp(x, min, max); idle = 0; if (now) { pos = last = target; vel = 0; } },
    by(d) { push(d); },
    // Límites que cambian con el contenido (una tira que crece al cargar)
    setBounds(a, b) { min = a; max = b; target = clamp(target, min, max); },
    destroy() {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('pointerdown', dn);
      removeEventListener('pointermove', mv);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      removeEventListener('keydown', onKey);
      pulse.v = 0; pulse.raw = 0;
    },
  };
}
