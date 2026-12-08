// Plano que se arrastra y se amplía (hacia el cursor), con inercia y pellizco.
// Lo usa el Tablero; el estado es { x, y, s }: esquina del mundo en pantalla y escala.
import { clamp, reduced } from '../../lib.js';
export function panzoom(el, world, { min = .1, max = 4 } = {}) {
  let T = { x: 0, y: 0, s: 1 }, S = { x: 0, y: 0, s: 1 }, vx = 0, vy = 0, moved = 0, pinch = 0, lt = 0, k = 9;
  const pts = new Map();
  const zoomAt = (px, py, f) => { const ns = clamp(T.s * f, min, max); f = ns / T.s; T.x = px - (px - T.x) * f; T.y = py - (py - T.y) * f; T.s = ns; };
  const wheel = e => { e.preventDefault(); k = 9; const b = el.getBoundingClientRect(); if (e.ctrlKey || Math.abs(e.deltaY) >= Math.abs(e.deltaX)) zoomAt(e.clientX - b.left, e.clientY - b.top, Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022))); else T.x -= e.deltaX; api.onUser?.(); };
  const dn = e => { if (e.button || e.target.closest('button,a')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; vx = vy = 0; k = 9; try { el.setPointerCapture(e.pointerId); } catch {} if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
  const mv = e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1], now = performance.now(), dt = Math.max(1, now - lt); lt = now;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = el.getBoundingClientRect(); if (pinch) zoomAt((a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top, d / pinch); pinch = d; return; }
    moved += Math.hypot(dx, dy); T.x += dx; T.y += dy; S.x += dx; S.y += dy;
    vx = vx * .6 + dx / dt * 16 * .4; vy = vy * .6 + dy / dt * 16 * .4;
    if (moved > 6) { el.classList.add('is-dragging'); api.onUser?.(); }
  };
  const up = e => { if (!pts.delete(e.pointerId)) return; pinch = 0; el.classList.remove('is-dragging'); if (performance.now() - lt < 80) { T.x += vx * 14; T.y += vy * 14; } };
  el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('pointerdown', dn);
  addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const api = {
    get s() { return S.s; }, get moved() { return moved; }, onUser: null,
    // Encaja un rectángulo del mundo en pantalla, con margen; slow: vuelo lento de visita guiada
    frame(r, { pad = 60, now = false, slow = false, top = 0, bottom = 0 } = {}) {
      const W = el.clientWidth, H = el.clientHeight - top - bottom, s = clamp(Math.min((W - pad * 2) / r.w, (H - pad * 2) / r.h), min, max);
      T = { s, x: (W - r.w * s) / 2 - r.x * s, y: top + (H - r.h * s) / 2 - r.y * s }; k = slow ? 2.6 : 9;
      if (now) S = { ...T };
    },
    zoomAt,
    update(dt) {
      const a = reduced ? 1 : 1 - Math.exp(-k * dt);
      S.x += (T.x - S.x) * a; S.y += (T.y - S.y) * a; S.s += (T.s - S.s) * a;
      world.style.transform = `translate3d(${S.x.toFixed(2)}px,${S.y.toFixed(2)}px,0) scale(${S.s.toFixed(4)})`;
    },
    destroy() { el.removeEventListener('wheel', wheel); el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); },
  };
  return api;
}
