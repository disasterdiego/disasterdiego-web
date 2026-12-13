// ADVERTISING · Marco: los proyectos uno debajo de otro, cada uno en un marco fijo.
// La imagen es más grande que su marco y se desplaza por dentro con el scroll; al llegar
// al centro «enfoca» (se asienta la escala). El título va por delante y a otra velocidad.
// Con la velocidad los marcos se inclinan y el color se separa. Sin final: vuelve a empezar.
import { PROJECTS } from '../data.js';
import { setCursorLabel, carryTo } from '../main.js';
import { createFlow } from '../flow.js';
import { ticker, damp, clamp, opt, esc, isNarrow, mod } from '../lib.js';

const pad = n => String(n).padStart(2, '0');

export function mountFrames(root, { index } = {}) {
  const list = PROJECTS.advertising, N = list.length;
  root.innerHTML = `<div class="mks" data-gesture="y">${list.map((p, i) => `
    <article class="mk mk--${i % 2 ? 'r' : 'l'}" data-i="${i}">
      <a class="mk__frame" href="#/p/${p.id}" aria-label="${esc(p.title)}" draggable="false">
        <img src="${opt(p.cover, isNarrow() ? 900 : 1600)}" alt="" decoding="async" draggable="false">
      </a>
      <div class="mk__txt" aria-hidden="true">
        <p class="mk__n">${pad(i + 1)}<i>/ ${pad(N)}</i></p>
        <h2 class="mk__t display">${esc(p.title)}</h2>
        <p class="mk__d"><span>${esc(p.cat || '')}</span><span>${esc(p.date || '')}</span></p>
      </div>
    </article>`).join('')}</div>`;
  const wrapEl = root.querySelector('.mks');
  const blocks = [...root.querySelectorAll('.mk')].map(el => ({
    el, frame: el.querySelector('.mk__frame'), img: el.querySelector('img'), txt: el.querySelector('.mk__txt'), p: 0, k: 0,
  }));
  blocks.forEach(b => {
    const done = () => b.frame.classList.add('is-ready');
    if (b.img.complete && b.img.naturalWidth) done(); else b.img.addEventListener('load', done, { once: true });
  });

  let H = 0, pitch = 0;
  const size = () => { H = root.clientHeight; pitch = Math.round(H * (isNarrow() ? .62 : .8)); };
  size();
  addEventListener('resize', size);

  let active = -1, hover = null;
  const flow = createFlow(root, {
    axis: 'y', stiffness: 7.5, keys: false,
    onTap: e => {
      const fr = e.target.closest('.mk__frame');
      if (!fr) return;
      e.preventDefault();
      const r = fr.getBoundingClientRect(), i = +fr.parentElement.dataset.i;
      carryTo(fr.getAttribute('href'), r, opt(list[i].cover, 1600));
    },
  });
  // El paso de teclado depende del alto de pantalla
  const key = e => {
    if (e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') { flow.by(pitch); e.preventDefault(); }
    if (e.key === 'ArrowUp' || e.key === 'PageUp') { flow.by(-pitch); e.preventDefault(); }
    if (e.key === 'Enter' && active >= 0 && !e.target.closest?.('a,button')) location.hash = `#/p/${list[active].id}`;
  };
  addEventListener('keydown', key);
  // Los enlaces siguen siendo enlaces (teclado, clic central), pero el clic normal lo lleva el gesto
  const noNav = e => { if (e.target.closest('.mk__frame') && !e.metaKey && !e.ctrlKey) e.preventDefault(); };
  wrapEl.addEventListener('click', noNav);
  const over = e => {
    const fr = e.target.closest?.('.mk__frame') || null;
    if (fr === hover) return;
    hover = fr;
    setCursorLabel(fr ? 'Abrir' : '');
  };
  wrapEl.addEventListener('pointerover', over);
  wrapEl.addEventListener('pointerleave', () => { hover = null; setCursorLabel(''); });

  let vis = 0;
  const stop = ticker.add(dt => {
    const v = flow.update(dt);
    vis = damp(vis, 1, 3.5, dt);
    const T = N * pitch;
    let best = 1e9, bi = 0;
    blocks.forEach((b, i) => {
      const y = mod(i * pitch - flow.pos + T / 2, T) - T / 2;      // centro del bloque respecto al centro de pantalla
      const p = clamp(y / H, -1.2, 1.2);                            // -1 arriba · 0 centro · 1 abajo
      if (Math.abs(y) < best) { best = Math.abs(y); bi = i; }
      const on = Math.abs(y) < H * .95;
      b.el.style.visibility = on ? 'visible' : 'hidden';
      if (!on) return;
      const enter = (1 - vis) * 120;
      b.el.style.transform = `translate3d(0,${(y + enter).toFixed(1)}px,0)`;
      // Marco: se inclina con la velocidad
      b.frame.style.transform = `skewY(${(v * -3.2).toFixed(3)}deg)`;
      // Imagen: recorre el marco en sentido contrario y enfoca al centro
      const focus = 1 - Math.min(1, Math.abs(p) * 1.25);
      b.img.style.transform = `translate3d(0,${(p * -7.5).toFixed(3)}%,0) scale(${(1.2 - focus * .06 + Math.abs(v) * .04).toFixed(4)})`;
      // Título: va por delante, más rápido que el marco
      b.txt.style.transform = `translate3d(0,${(p * 90 + v * 40).toFixed(1)}px,0)`;
      b.txt.style.opacity = clamp(1.25 - Math.abs(p) * 2.1, 0, 1).toFixed(3);
    });
    if (bi !== active) { active = bi; index?.setActive(bi); blocks.forEach((b, i) => b.el.classList.toggle('is-active', i === bi)); }
    wrapEl.style.setProperty('--fv', v.toFixed(3));
    wrapEl.style.setProperty('--fa', Math.abs(v).toFixed(3));
  });

  return {
    focus(i) {
      if (i < 0) return;
      const T = N * pitch, d = mod(i * pitch - flow.target + T / 2, T) - T / 2;
      flow.by(d);
    },
    destroy() {
      stop();
      flow.destroy();
      setCursorLabel('');
      removeEventListener('resize', size);
      removeEventListener('keydown', key);
    },
  };
}
