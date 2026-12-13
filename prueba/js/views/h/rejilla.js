// DESIGN · Rejilla elástica. Todas las láminas en una rejilla que cede: la que señalas
// crece y las vecinas (de su fila y las filas de al lado) se aprietan, con muelle. Un
// clic la abre en el mismo sitio, sin corte, hasta ocupar la rejilla; otro la devuelve.
import { ticker, clamp, reduced, isNarrow } from '../../lib.js';
import { pulse } from '../../flow.js';
import { shell } from './kit.js';
import { ALL, esc, pad } from './des.js';

export function mountRejilla(root) {
  const narrow = isNarrow(), cols = narrow ? 4 : 9, list = ALL.filter(s => !s.video).slice(0, narrow ? 24 : 36), rows = Math.ceil(list.length / cols);
  const { el, $ } = shell(root, 'rejilla', {
    kicker: `Rejilla · ${pad(list.length)} láminas`,
    hint: narrow ? 'Toca una lámina: se abre en su sitio' : 'Pasa el cursor: la rejilla cede · clic para abrir la lámina sin salir de la rejilla',
    html: `<div class="rj__grid" id="rj-grid">${Array.from({ length: rows }, (_, r) => `<div class="rj__row">${list.slice(r * cols, r * cols + cols).map((s, c) => `<figure class="rj__c" data-r="${r}" data-c="${c}"><img src="${s.src}" alt="" draggable="false" loading="lazy"></figure>`).join('')}</div>`).join('')}</div><p class="ds__meta rj__meta"><span id="rj-k"></span><b id="rj-t"></b></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const rowEls = [...el.querySelectorAll('.rj__row')], cells = rowEls.map(r => [...r.children]);
  const R = rowEls.map(() => ({ g: 1, v: 0 })), C = cells.map(r => r.map(() => ({ g: 1, v: 0 })));
  let hr = -1, hc = -1, open = false;
  const over = e => { const f = e.target.closest?.('.rj__c'); if (open) return; if (f) { hr = +f.dataset.r; hc = +f.dataset.c; const s = list[hr * cols + hc]; $('#rj-k').textContent = `${s.post.n} · ${s.post.tag} · ${pad(s.k + 1)} / ${pad(s.post.slides.length)}`; $('#rj-t').textContent = s.post.title; } };
  el.addEventListener('pointerover', over);
  const leave = () => { if (!open) { hr = hc = -1; } };
  el.querySelector('#rj-grid').addEventListener('pointerleave', leave);
  const click = e => { const f = e.target.closest('.rj__c'); if (!f) { open = false; return; } if (open && +f.dataset.r === hr && +f.dataset.c === hc) open = false; else { hr = +f.dataset.r; hc = +f.dataset.c; open = true; over(e); } el.classList.toggle('is-open', open); };
  el.addEventListener('click', click);
  const onKey = e => { if (e.key === 'Escape') { open = false; el.classList.remove('is-open'); } };
  addEventListener('keydown', onKey);
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .04); let e = 0;
    const big = open ? 26 : 3.1, bigR = open ? 22 : 2.4;
    R.forEach((s, r) => {
      const t = hr < 0 ? 1 : r === hr ? bigR : Math.abs(r - hr) === 1 ? .82 : 1;
      s.v += ((t - s.g) * 120 - s.v * 15) * dt; s.g = Math.max(.02, s.g + s.v * dt); rowEls[r].style.flexGrow = s.g.toFixed(4); e += Math.abs(s.v);
      C[r].forEach((q, c) => {
        const tc = hr < 0 ? 1 : c === hc ? (r === hr ? big : 1.5) : Math.abs(c - hc) === 1 ? .8 : 1;
        q.v += ((tc - q.g) * 120 - q.v * 15) * dt; q.g = Math.max(.02, q.g + q.v * dt); cells[r][c].style.flexGrow = q.g.toFixed(4);
        cells[r][c].classList.toggle('is-on', r === hr && c === hc);
      });
    });
    pulse.v = clamp(e * .04, 0, 1);
  });
  return () => { stop(); el.removeEventListener('pointerover', over); el.removeEventListener('click', click); removeEventListener('keydown', onKey); pulse.v = 0; };
}
