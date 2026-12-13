// PROYECTO · Lectura dividida. A un lado la pieza, fija; al otro, el caso contado por
// partes, que pasa con el scroll. Cada parte trae su pieza. La ficha cuenta lo que hay:
// cliente, papel, fecha y cuántas piezas y vídeos tiene el caso (las cifras de resultados
// no están en la web y no se inventan).
import { ticker, clamp, reduced, isNarrow } from '../../lib.js';
import { smoothScroll } from '../../smooth.js';
import { pulse } from '../../flow.js';
import { shell } from './kit.js';
import { withProject, mediaTag, esc, pad } from './proj.js';

export const mountLectura = withProject((root, c, sw) => {
  const B = c.blocks, M = c.medias, pick = k => M[Math.min(M.length - 1, Math.round(k * (M.length - 1) / Math.max(1, B.length)))];
  const used = B.map((_, k) => pick(k)); used.push(M[M.length - 1]);
  const { el, $, $$ } = shell(root, 'lectura', {
    html: `<div class="ld__pic" id="ld-pic">${used.map((m, k) => `<figure data-k="${k}">${mediaTag(m)}</figure>`).join('')}<p class="ld__cap"><b id="ld-n">01</b> / ${pad(used.length)}</p></div>
      <div class="ld__text" id="ld-text" data-own-scroll>
        <header class="ld__head"><p>${esc(c.client || c.cat)} · ${esc(c.date)}</p><h2 class="display">${esc(c.head)}</h2></header>
        ${B.map((b, k) => `<section class="ld__sec" data-k="${k}"><p class="ld__num">${pad(k + 1)}</p><h3 class="display">${esc(b[0])}</h3><p class="ld__p">${esc(b[1])}</p></section>`).join('')}
        <section class="ld__sec ld__sec--facts" data-k="${B.length}"><p class="ld__num">${pad(B.length + 1)}</p><h3 class="display">Ficha</h3>
          <dl><div><dt>Cliente</dt><dd>${esc(c.client || '—')}</dd></div><div><dt>Papel</dt><dd>${esc(c.role || c.cat)}</dd></div><div><dt>Fecha</dt><dd>${esc(c.date)}</dd></div></dl>
          <p class="ld__figs"><span><b data-to="${M.length}">00</b>piezas</span><span><b data-to="${c.videos}">00</b>vídeos</span><span><b data-to="${c.chapters.length}">00</b>capítulos</span></p>
          <p class="ld__end"><a href="${c.href}" data-cursor-ui>Ver el caso completo →</a><button type="button" id="ld-next" data-cursor-ui>Siguiente: ${esc(c.next.title)}</button></p>
        </section>
        <i class="ld__rail" aria-hidden="true"><i id="ld-rail"></i></i>
      </div>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const sc = $('#ld-text'), figs = $$('#ld-pic figure'), secs = $$('.ld__sec'), nEl = $('#ld-n'), rail = $('#ld-rail');
  const sm = smoothScroll(sc);
  $('#ld-next').addEventListener('click', () => sw.next());
  let cur = -1, counted = false, last = 0, v = 0;
  const stop = ticker.add(dt => {
    const y = sc.scrollTop, H = sc.clientHeight, mid = y + H * .45;
    let k = 0; secs.forEach((s, i) => { if (s.offsetTop <= mid) k = i; });
    if (k !== cur) { cur = k; nEl.textContent = pad(k + 1); figs.forEach((f, i) => { f.classList.toggle('is-on', i === k); const vd = f.querySelector('video'); if (vd) { if (i === k) vd.play().catch(() => {}); else vd.pause(); } }); secs.forEach((s, i) => s.classList.toggle('is-on', i === k)); }
    rail.style.transform = `scaleY(${clamp(y / Math.max(1, sc.scrollHeight - H), 0, 1).toFixed(4)})`;
    // Las cifras cuentan al llegar a la ficha
    if (!counted && k === secs.length - 1) { counted = true; $$('.ld__figs b').forEach(b => { const to = +b.dataset.to, t0 = performance.now(); const tick = () => { const p = clamp((performance.now() - t0) / 900, 0, 1), e = 1 - (1 - p) ** 3; b.textContent = pad(Math.round(to * e)); if (p < 1) requestAnimationFrame(tick); }; reduced ? (b.textContent = pad(to)) : tick(); }); }
    const raw = (y - last) / Math.max(dt, .001); last = y; v += (clamp(raw / 2400, -1.4, 1.4) - v) * Math.min(1, dt * 10); pulse.v = v; pulse.raw = raw;
  });
  return () => { stop(); sm.destroy?.(); pulse.v = 0; pulse.raw = 0; figs.forEach(f => f.querySelector('video')?.pause()); };
});
