// ADVERTISING · Row (ronda 14): los nombres de los proyectos, grandes, en una lista vertical
// que no se acaba nunca (rueda, arrastre o dedo). Al pasar por un nombre, su foto aparece
// junto al cursor y lo sigue con algo de retraso; al cambiar de nombre, la foto se funde con
// la siguiente. Tocar abre el proyecto. El índice lateral lleva la lista hasta ese proyecto.
import { PROJECTS } from '../data.js';
import { ticker, damp, mod, opt, esc, finePointer, reduced } from '../lib.js';
import { carryTo } from '../main.js';
import { L } from '../i18n.js';

const pad = n => String(n).padStart(2, '0');

export function mountRowList(root, { index } = {}) {
  const list = PROJECTS.advertising, n = list.length;
  root.insertAdjacentHTML('beforeend', `<div class="rw" data-gesture="y">
    <div class="rw__track"></div>
    <div class="rw__pv" aria-hidden="true"><img alt=""><img alt=""></div>
  </div>`);
  const el = root.querySelector('.rw'), track = el.querySelector('.rw__track');
  const pv = el.querySelector('.rw__pv'), imgs = [...pv.querySelectorAll('img')];
  // Las portadas se descargan ya: así aparecen al momento
  list.forEach(p => { const im = new Image(); im.src = opt(p.cover, 900); });

  // Copias suficientes para cubrir la pantalla por arriba y por abajo
  let rows = [], rowH = 100, H = 1, copies = 3;
  const build = () => {
    H = el.clientHeight;
    track.innerHTML = '';
    const probe = document.createElement('a');
    probe.className = 'rw__i'; probe.innerHTML = '<span class="rw__t">M</span>';
    track.append(probe); rowH = probe.offsetHeight || 100; probe.remove();
    copies = Math.max(2, Math.ceil((H + rowH * 2) / (rowH * n)) + 1);
    rows = [];
    for (let c = 0; c < copies; c++) list.forEach((p, i) => {
      const a = document.createElement('a');
      a.className = 'rw__i'; a.href = `#/p/${p.id}`; a.dataset.i = i; a.setAttribute('data-cursor-ui', '');
      a.innerHTML = `<span class="rw__n">${pad(i + 1)}</span><span class="rw__t">${esc(p.title)}</span><span class="rw__m">${esc(L(p, 'cat') || p.cat)} · ${esc(p.date)}</span>`;
      track.append(a); rows.push({ a, i, k: c * n + i });
    });
  };
  build();

  let y = 0, ty = 0, v = 0, hov = -1, shown = -1, px = innerWidth / 2, py = innerHeight / 2, cx = px, cy = py, cur = 0, pa = 0;
  const onWheel = e => { e.preventDefault(); ty += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 32 : 1); };
  el.addEventListener('wheel', onWheel, { passive: false });
  let down = null, moved = false;
  const dn = e => { down = { y: e.clientY, ty }; moved = false; };
  const mv = e => {
    px = e.clientX; py = e.clientY;
    if (down) { const d = e.clientY - down.y; if (Math.abs(d) > 6) moved = true; ty = down.ty - d * 1.4; }
  };
  const up = () => { down = null; };
  el.addEventListener('pointerdown', dn);
  addEventListener('pointermove', mv, { passive: true });
  addEventListener('pointerup', up);
  el.addEventListener('click', e => {
    const a = e.target.closest('.rw__i');
    if (!a) return;
    e.preventDefault();
    if (moved) return;
    const r = pv.getBoundingClientRect();
    if (shown >= 0 && pa > .5) carryTo(a.getAttribute('href'), r, opt(list[+a.dataset.i].cover, 900));
    else location.hash = a.getAttribute('href');
  });
  const over = e => { const a = e.target.closest?.('.rw__i'); hov = a ? +a.dataset.i : -1; index?.setActive(hov); };
  el.addEventListener('pointerover', over);
  el.addEventListener('pointerleave', () => { hov = -1; });
  const onResize = () => build();
  addEventListener('resize', onResize);

  const stop = ticker.add(dt => {
    const py0 = y;
    y = damp(y, ty, reduced ? 30 : 6, dt);
    v = damp(v, (y - py0) / Math.max(dt, .001), 8, dt);
    const total = rowH * n * copies, off = mod(y, rowH * n);
    for (const r of rows) {
      let yy = r.k * rowH - off;
      yy = mod(yy + rowH * 2, total) - rowH * 2;
      const mid = (yy + rowH / 2 - H / 2) / (H / 2);
      r.a.style.transform = `translate3d(0,${yy.toFixed(1)}px,0) skewY(${(-v / 900).toFixed(2)}deg)`;
      r.a.style.opacity = (1 - Math.min(1, Math.abs(mid)) ** 3 * .85).toFixed(3);
      r.a.classList.toggle('is-on', r.i === hov);
    }
    // Foto del proyecto junto al cursor (con algo de retraso) y fundido al cambiar
    if (finePointer) {
      cx = damp(cx, px, 9, dt); cy = damp(cy, py, 9, dt);
      pa = damp(pa, hov >= 0 ? 1 : 0, hov >= 0 ? 10 : 7, dt);
      if (hov >= 0 && hov !== shown) {
        shown = hov; cur = 1 - cur;
        imgs[cur].src = opt(list[hov].cover, 900);
        imgs[cur].classList.add('is-on'); imgs[1 - cur].classList.remove('is-on');
      }
      const tilt = Math.max(-8, Math.min(8, (px - cx) * .04));
      pv.style.opacity = pa.toFixed(3);
      pv.style.transform = `translate3d(${(cx + 28).toFixed(1)}px,${(cy - 90).toFixed(1)}px,0) rotate(${tilt.toFixed(2)}deg) scale(${(.85 + pa * .15).toFixed(3)})`;
    }
  });

  return {
    focus(i) { if (i < 0) return; const want = i * rowH - H / 2 + rowH / 2; const d = mod(want - ty, rowH * n); ty += d > rowH * n / 2 ? d - rowH * n : d; },
    destroy() {
      stop(); el.removeEventListener('wheel', onWheel);
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('resize', onResize);
      el.remove();
    },
  };
}
