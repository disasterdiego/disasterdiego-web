// ESQUINAS: lo que cae en las esquinas de la pantalla se estira hacia fuera, como en las
// capturas de referencia. Solo al moverse (ronda 12): quieto, todo recto.
// · En WebGL (Wall, Row, Cilindro, proyectos) lo hace el sombreador de vértices: EDGE en lib.js.
// · En vistas de HTML (Túnel, Arco, textos de los proyectos), ronda 13: cada tarjeta lleva una
//   transformación proyectiva (matrix3d) que lleva sus cuatro esquinas a donde las manda la
//   misma fórmula. Lo hace la tarjeta gráfica: nada de filtros (el filtro SVG hundía la web a
//   15 fotogramas por segundo). Los bordes quedan rectos; las esquinas, estiradas.
// · En WebGL, para tocar y pasar el ratón, unwarpN deshace el estirado. En HTML no hace falta:
//   el navegador ya sabe dónde está cada tarjeta transformada.
import { reduced } from './lib.js';

// Reposo y empuje con la velocidad (v normalizada: 1 ≈ rápido)
export const EDGE_REST = 0;
export const edgeAmt = (v, rest = EDGE_REST, gain = .85) => (reduced ? 0 : rest + Math.min(1, Math.abs(v)) ** 1.1 * gain);

// Inversa de edgeWarp (n.y += x²·y·k; n.x += y'²·x·k) por Newton: dado dónde se ve (sx, sy en
// -1..1), devuelve de dónde viene
export function unwarpN(sx, sy, k) {
  if (!k) return [sx, sy];
  let u = sx, v = sy;
  for (let i = 0; i < 8; i++) {
    const wy = v + k * u * u * v, wx = u + k * wy * wy * u;
    const fx = wx - sx, fy = wy - sy;
    if (Math.abs(fx) + Math.abs(fy) < 1e-5) break;
    const a = 2 * k * u * v, b = 1 + k * u * u;          // ∂wy/∂u, ∂wy/∂v
    const c = 1 + k * wy * wy + 2 * k * u * wy * a, d = 2 * k * u * wy * b; // ∂wx/∂u, ∂wx/∂v
    const det = c * b - d * a || 1e-6;
    u -= (fx * b - d * fy) / det;
    v -= (c * fy - a * fx) / det;
    u = Math.max(-3, Math.min(3, u)); v = Math.max(-3, Math.min(3, v));
  }
  return [u, v];
}

// La fórmula hacia delante, en px de un contenedor W×H (la misma que EDGE en lib.js)
export function edgeFwd(x, y, k, W, H) {
  const u = x / W * 2 - 1, v = y / H * 2 - 1;
  const wy = v + k * u * u * v, wx = u + k * wy * wy * u;
  return [(wx + 1) / 2 * W, (wy + 1) / 2 * H];
}

// Transformación proyectiva que lleva la caja w×h (esquinas 0,0 · w,0 · w,h · 0,h) a los
// cuatro puntos q (relativos a su esquina de arriba a la izquierda, con transform-origin 0 0)
export function quadCSS(w, h, q) {
  const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  let g = 0, hh = 0;
  if (Math.abs(sx) > 1e-6 || Math.abs(sy) > 1e-6) {
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1 || 1e-9;
    g = (sx * dy2 - dx2 * sy) / den; hh = (dx1 * sy - sx * dy1) / den;
  }
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
  const f = n => (Math.abs(n) < 1e-9 ? 0 : +n.toPrecision(7));
  return `matrix3d(${f(a / w)},${f(d / w)},0,${f(g / w)},${f(b / h)},${f(e / h)},0,${f(hh / h)},0,0,1,0,${f(x0)},${f(y0)},0,1)`;
}

// Proyección de un punto 3D (coordenadas del contenedor con perspectiva P y origen po)
export const persp = (pt, P, pox, poy) => {
  const s = P / Math.max(P - pt[2], 1);
  return [pox + (pt[0] - pox) * s, poy + (pt[1] - poy) * s, P - pt[2]];
};

// Textos y cajas de HTML de una página (proyectos): se estiran con la misma fórmula que las
// fotos de WebGL. ref: el elemento que se mueve (la pista); sus hijos se miden una vez (sitio
// sin transformar, relativo a la pista) y luego solo se escriben transformaciones.
export function createTextWarp(view, ref, selector) {
  if (reduced) return { set() {}, measure() {}, destroy() {} };
  let els = [], on = false;
  const rel = el => { let x = 0, y = 0, e = el; while (e && e !== ref) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return e === ref ? [x, y] : null; };
  const measure = () => {
    els = [...ref.querySelectorAll(selector)].map(el => { el.style.transformOrigin = '0 0'; const r = rel(el); return r && { el, x: r[0], y: r[1], w: el.offsetWidth, h: el.offsetHeight }; }).filter(o => o && o.w && o.h);
  };
  const ro = new ResizeObserver(() => measure());
  ro.observe(ref);
  measure();
  const clear = () => { for (const o of els) o.el.style.transform = ''; on = false; };
  return {
    measure,
    set(k) {
      if (k < .004) { if (on) clear(); return; }
      on = true;
      const vb = view.getBoundingClientRect(), rb = ref.getBoundingClientRect();
      const W = vb.width, H = vb.height, ox = rb.left - vb.left - ref.scrollLeft, oy = rb.top - vb.top - ref.scrollTop;
      for (const o of els) {
        const x = ox + o.x, y = oy + o.y;
        if (y > H + 200 || y + o.h < -200 || x > W + 200 || x + o.w < -200) { if (o.el.style.transform) o.el.style.transform = ''; continue; }
        const q = [[x, y], [x + o.w, y], [x + o.w, y + o.h], [x, y + o.h]].map(([px, py]) => { const [wx, wy] = edgeFwd(px, py, k, W, H); return [wx - x, wy - y]; });
        o.el.style.transform = quadCSS(o.w, o.h, q);
      }
    },
    destroy() { ro.disconnect(); clear(); },
  };
}
