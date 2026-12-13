// GOTA (ronda 14): el botón activo de cada grupo (menú de arriba, conmutadores) lleva debajo
// una gota de cristal como la del cursor. Al cambiar de botón la gota no salta: se estira
// hacia el nuevo (el borde que va delante corre más que el de atrás) y se recoge al llegar,
// como un líquido que pasa de un botón a otro. Un solo bucle para todos los grupos.
import { ticker, reduced } from './lib.js';

const GROUPS = [
  { sel: '.nav__links', item: '.nav__link', active: el => el.classList.contains('is-active') || (document.body.dataset.route === 'project' && el.dataset.world === 'advertising') },
  { sel: '.switch', item: 'button', active: el => el.classList.contains('is-active') },
];

const HOVER = [{ sel: '.nav__links', item: '.nav__link' }, { sel: '.social', item: 'a' }];
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

const state = new WeakMap(), hov = new WeakMap();
const spring = (s, target, k, dt) => { s.v += ((target - s.x) * k - s.v * 2 * Math.sqrt(k) * .9) * dt; s.x += s.v * dt; };

ticker.add(dt => {
  dt = Math.min(dt, 1 / 30);
  for (const g of GROUPS) {
    document.querySelectorAll(g.sel).forEach(box => {
      let st = state.get(box);
      if (!st) {
        const drop = document.createElement('i');
        drop.className = 'lq';
        drop.setAttribute('aria-hidden', 'true');
        box.classList.add('has-lq');
        // Sin mover el grupo: solo se le da posición si no tenía (el menú de arriba ya va centrado)
        if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
        box.prepend(drop);
        st = { drop, L: { x: 0, v: 0 }, R: { x: 0, v: 0 }, T: { x: 0, v: 0 }, B: { x: 0, v: 0 }, a: 0, init: false, still: 0 };
        state.set(box, st);
      }
      const act = [...box.querySelectorAll(g.item)].find(g.active);
      st.a += ((act ? 1 : 0) - st.a) * Math.min(1, dt * 10);
      if (act) {
        const bb = box.getBoundingClientRect(), r = act.getBoundingClientRect();
        const l = r.left - bb.left, rr = r.right - bb.left, t = r.top - bb.top, b = r.bottom - bb.top;
        if (!st.init || reduced) { st.L.x = l; st.R.x = rr; st.T.x = t; st.B.x = b; st.init = true; }
        // El borde que va delante, rápido; el de atrás, más lento: la gota se estira
        const right = rr > st.R.x + .5, left = l < st.L.x - .5;
        spring(st.R, rr, right ? 420 : 140, dt);
        spring(st.L, l, left ? 420 : 140, dt);
        spring(st.T, t, 300, dt); spring(st.B, b, 300, dt);
      }
      const w = Math.max(0, st.R.x - st.L.x), h = Math.max(0, st.B.x - st.T.x);
      const fullW = act ? act.offsetWidth : w;
      // Al estirarse adelgaza un poco (conserva su volumen)
      const squash = Math.min(.3, Math.max(0, (w - fullW) / Math.max(fullW, 1)) * .35);
      const s = st.drop.style;
      s.opacity = st.a.toFixed(3);
      s.width = `${w.toFixed(1)}px`;
      s.height = `${h.toFixed(1)}px`;
      s.transform = `translate3d(${st.L.x.toFixed(1)}px,${(st.T.x + h * squash / 2).toFixed(1)}px,0) scaleY(${(1 - squash).toFixed(3)})`;
    });
  }
  // Burbuja de hover (ronda 16b): sale al pasar por un nombre y, al ir al siguiente, no salta:
  // se estira y se engancha al nuevo como el líquido. Al salir del grupo se desvanece.
  for (const g of HOVER) {
    document.querySelectorAll(g.sel).forEach(box => {
      let st = hov.get(box);
      if (!st) {
        const drop = document.createElement('i');
        drop.className = 'lq lq--hov';
        drop.setAttribute('aria-hidden', 'true');
        box.classList.add('has-lq');
        if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
        box.prepend(drop);
        st = { drop, L: { x: 0, v: 0 }, R: { x: 0, v: 0 }, T: { x: 0, v: 0 }, B: { x: 0, v: 0 }, a: 0, init: false, last: null };
        hov.set(box, st);
      }
      const act = fine ? box.querySelector(g.item + ':hover') : null;
      if (act) st.last = act;
      st.a += ((act ? 1 : 0) - st.a) * Math.min(1, dt * (act ? 12 : 6));
      const el = act || st.last;
      if (el && st.a > .002) {
        const bb = box.getBoundingClientRect(), r = el.getBoundingClientRect();
        const l = r.left - bb.left, rr = r.right - bb.left, t = r.top - bb.top, b = r.bottom - bb.top;
        // Si estaba apagada, nace en su sitio (no viaja desde el anterior)
        if (!st.init || reduced || st.a < .05) { st.L.x = l; st.R.x = rr; st.T.x = t; st.B.x = b; st.L.v = st.R.v = 0; st.init = true; }
        const right = rr > st.R.x + .5, left = l < st.L.x - .5;
        spring(st.R, rr, right ? 380 : 120, dt);
        spring(st.L, l, left ? 380 : 120, dt);
        spring(st.T, t, 300, dt); spring(st.B, b, 300, dt);
        const w = Math.max(0, st.R.x - st.L.x), h = Math.max(0, st.B.x - st.T.x);
        const squash = Math.min(.32, Math.max(0, (w - el.offsetWidth) / Math.max(el.offsetWidth, 1)) * .4);
        const grow = .82 + .18 * st.a;
        const s = st.drop.style;
        s.opacity = st.a.toFixed(3);
        s.width = `${w.toFixed(1)}px`;
        s.height = `${h.toFixed(1)}px`;
        s.transform = `translate3d(${st.L.x.toFixed(1)}px,${(st.T.x + h * squash / 2).toFixed(1)}px,0) scale(${grow.toFixed(3)},${((1 - squash) * grow).toFixed(3)})`;
      } else if (st.drop.style.opacity !== '0') st.drop.style.opacity = '0';
    });
  }
}, { always: true });
