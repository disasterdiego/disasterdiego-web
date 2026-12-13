// DESIGN · Mesa de corte. Las láminas sobre un tapete de corte, sujetas con cinta, con
// las reglas en los bordes. Se mueven arrastrando. El HUD mide de verdad lo que señalas:
// ancho y alto en milímetros (a escala 1:10 del original), posición y giro.
import { ticker, damp, clamp, isNarrow } from '../../lib.js';
import { pulse } from '../../flow.js';
import { shell } from './kit.js';
import { ALL, esc, pad } from './des.js';

const TAPE = ['rgb(0 110 255 / .78)', 'rgb(255 40 40 / .78)', 'rgb(255 205 0 / .85)', 'rgb(0 190 90 / .78)'];
export function mountCorte(root) {
  const narrow = isNarrow(), list = ALL.filter(s => !s.video && s.k < 2).slice(0, narrow ? 6 : 10);
  const { el, $ } = shell(root, 'corte', {
    kicker: 'Mesa de corte · escala 1:10',
    hint: narrow ? 'Mueve las láminas con el dedo' : 'Arrastra las láminas · el HUD mide la que señalas · doble clic la endereza',
    html: `<div class="ct__mat" id="ct-mat"><i class="ct__rx"></i><i class="ct__ry"></i><i class="ct__gx" id="ct-gx"></i><i class="ct__gy" id="ct-gy"></i>
        ${list.map((s, i) => `<figure class="ct__p" data-i="${i}"><img src="${s.src}" alt="" draggable="false"><i style="--c:${TAPE[i % 4]}"></i><i style="--c:${TAPE[(i + 2) % 4]}"></i></figure>`).join('')}
        <div class="ct__dim" id="ct-dim"><b id="ct-w"></b><b id="ct-h"></b></div></div>
      <dl class="ct__hud" id="ct-hud"><div><dt>Pieza</dt><dd id="ct-n">—</dd></div><div><dt>Ancho × alto</dt><dd id="ct-s">—</dd></div><div><dt>Posición</dt><dd id="ct-xy">—</dd></div><div><dt>Giro</dt><dd id="ct-r">—</dd></div><div><dt>Cursor</dt><dd id="ct-c">—</dd></div></dl>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const mat = $('#ct-mat'), dim = $('#ct-dim');
  let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const MM = () => mat.clientWidth / (narrow ? 260 : 620); // px por milímetro del tapete
  const P = [...mat.querySelectorAll('.ct__p')].map((n, i) => ({ n, s: list[i], x: 0, y: 0, r: (rnd() - .5) * 16, tr: 0, w: 108, h: 135, z: i }));
  const lay = () => { const cols = narrow ? 3 : 5, mmW = narrow ? 260 : 620, mmH = mat.clientHeight / MM(); P.forEach((p, i) => { const c = i % cols, r = Math.floor(i / cols), rows = Math.ceil(P.length / cols); p.x = (c + .5) / cols * (mmW - 40) + 20 - p.w / 2 + (rnd() - .5) * 14; p.y = (r + .5) / rows * (mmH - 40) + 20 - p.h / 2 + (rnd() - .5) * 12; p.tr = p.r; }); };
  lay();
  let grab = null, gx = 0, gy = 0, hov = null, top = P.length;
  const local = e => { const b = mat.getBoundingClientRect(); return [(e.clientX - b.left) / MM(), (e.clientY - b.top) / MM()]; };
  const dn = e => { const f = e.target.closest?.('.ct__p'); if (!f || e.button) return; grab = P[+f.dataset.i]; const [x, y] = local(e); gx = x - grab.x; gy = y - grab.y; grab.z = ++top; try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('is-dragging'); };
  const mv = e => { const [x, y] = local(e); $('#ct-c').textContent = `${x.toFixed(0)} · ${y.toFixed(0)} mm`; $('#ct-gx').style.transform = `translate3d(${(x * MM()).toFixed(1)}px,0,0)`; $('#ct-gy').style.transform = `translate3d(0,${(y * MM()).toFixed(1)}px,0)`; if (grab) { const ox = grab.x; grab.x = x - gx; grab.y = y - gy; grab.tr = clamp(grab.tr + (grab.x - ox) * .25, -14, 14); } else { const f = e.target.closest?.('.ct__p'); hov = f ? P[+f.dataset.i] : null; } };
  const up = () => { grab = null; el.classList.remove('is-dragging'); };
  el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const dbl = e => { const f = e.target.closest?.('.ct__p'); if (f) P[+f.dataset.i].tr = 0; };
  el.addEventListener('dblclick', dbl);
  const stop = ticker.add(dt => {
    const k = MM(), a = grab || hov;
    P.forEach(p => { p.r = damp(p.r, p.tr, 9, dt); p.n.style.width = `${p.w * k}px`; p.n.style.height = `${p.h * k}px`; p.n.style.transform = `translate3d(${(p.x * k).toFixed(1)}px,${(p.y * k).toFixed(1)}px,0) rotate(${p.r.toFixed(2)}deg) scale(${p === grab ? 1.03 : 1})`; p.n.style.zIndex = p.z; p.n.classList.toggle('is-on', p === a); });
    dim.classList.toggle('is-on', !!a);
    if (a) {
      dim.style.transform = `translate3d(${(a.x * k).toFixed(1)}px,${(a.y * k).toFixed(1)}px,0) rotate(${a.r.toFixed(2)}deg)`; dim.style.width = `${a.w * k}px`; dim.style.height = `${a.h * k}px`;
      $('#ct-w').textContent = `${a.w} mm`; $('#ct-h').textContent = `${a.h} mm`;
      $('#ct-n').textContent = `${a.s.post.title} · ${pad(a.s.k + 1)}`; $('#ct-s').textContent = `${a.w} × ${a.h} mm · 4:5`; $('#ct-xy').textContent = `${a.x.toFixed(0)} · ${a.y.toFixed(0)} mm`; $('#ct-r').textContent = `${a.r.toFixed(1)}°`;
    }
    pulse.v = grab ? .4 : 0;
  });
  return () => { stop(); el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('dblclick', dbl); pulse.v = 0; };
}
