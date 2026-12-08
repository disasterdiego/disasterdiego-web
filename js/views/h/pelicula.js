// PROYECTO · Película. El caso como una pieza dirigida: cada pieza es una escena a
// sangre en 2,39:1, el scroll es el tiempo, los textos entran como subtítulos a su ritmo
// y abajo hay una barra de capítulos. Los vídeos propios se reproducen al llegar.
import { ticker, damp, clamp, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell } from './kit.js';
import { withProject, mediaTag, esc, pad } from './proj.js';

const STEP = 620;
export const mountPelicula = withProject((root, c, sw) => {
  const S = c.medias.slice(0, 14), n = S.length;
  const { el, $, $$ } = shell(root, 'pelicula', {
    gesture: 'y',
    hint: isNarrow() ? 'Desliza: el scroll es el tiempo' : 'Rueda o ↑ ↓: el scroll es el tiempo · clic en un capítulo para saltar · al final, sigue para el siguiente caso',
    html: `<div class="pf__stage" id="pf-stage">${S.map((m, i) => `<figure class="pf__sc" data-i="${i}">${mediaTag(m)}</figure>`).join('')}</div>
      <i class="pf__bar pf__bar--t"></i><i class="pf__bar pf__bar--b"></i>
      <header class="pf__slate"><p>${esc(c.client || c.cat)} · ${esc(c.date)}</p><h2 class="display">${esc(c.head)}</h2><p class="pf__role">${esc(c.role || c.cat)}</p></header>
      <p class="pf__sub" id="pf-sub" aria-live="polite"></p>
      <p class="pf__tc"><b id="pf-n">01</b> / ${pad(n)}<span id="pf-tc">00:00:00</span></p>
      <nav class="pf__ch" id="pf-ch" aria-label="Capítulos">${c.chapters.map((ch, k) => { const end = c.chapters[k + 1]?.at ?? n; return `<button type="button" data-at="${ch.at}" data-cursor-ui style="flex:${Math.max(1, Math.min(end, n) - ch.at)}"><i>${pad(k + 1)}</i><span>${esc(ch.title)}</span></button>`; }).join('')}<b class="pf__head" id="pf-head"></b></nav>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const scenes = $$('.pf__sc'), sub = $('#pf-sub'), nEl = $('#pf-n'), tcEl = $('#pf-tc'), head = $('#pf-head'), chs = $$('#pf-ch button'), slate = el.querySelector('.pf__slate');
  let over = 0;
  const flow = createFlow(el, { axis: 'y', stiffness: 5, step: STEP, min: 0, max: (n - 1) * STEP, snap: t => { const k = Math.round(t / STEP); return Math.abs(t / STEP - k) < .22 ? k * STEP : t; },
    onOver: d => { if (d > 0) { over += d; if (over > 500) { over = -1e9; sw.next(); } } } });
  $('#pf-ch').addEventListener('click', e => { const b = e.target.closest('[data-at]'); if (b) flow.to(+b.dataset.at * STEP); });
  let cur = -1, line = -1, tc = '';
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), s = clamp(flow.pos / STEP, 0, n - 1), near = Math.round(s);
    over = Math.max(0, over - dt * 300);
    scenes.forEach((f, i) => {
      const d = s - i, a = clamp(1 - Math.abs(d) * 1.6, 0, 1);
      if (a <= 0 && Math.abs(d) > 1) { if (f.style.visibility !== 'hidden') f.style.visibility = 'hidden'; return; }
      f.style.visibility = 'visible'; f.style.opacity = (a * a * (3 - 2 * a)).toFixed(3); f.style.zIndex = i === near ? 2 : 1;
      // Cada escena empuja despacio hacia dentro mientras dura, y sale desenfocada
      f.firstElementChild.style.transform = `scale(${(1.05 + d * .07).toFixed(4)})`;
      f.style.filter = Math.abs(d) > .04 && !reduced ? `blur(${(Math.abs(d) * 14).toFixed(1)}px)` : '';
    });
    if (near !== cur) {
      cur = near; nEl.textContent = pad(near + 1);
      scenes.forEach((f, i) => { const v = f.querySelector('video'); if (v) { if (i === near) v.play().catch(() => {}); else v.pause(); } });
      let k = 0; c.chapters.forEach((ch, j) => { if (near >= ch.at) k = j; }); chs.forEach((b, j) => b.classList.toggle('is-on', j === k));
    }
    // Subtítulos: las frases del caso repartidas a lo largo del metraje
    const li = c.sentences.length ? clamp(Math.floor((s / Math.max(1, n - 1)) * c.sentences.length * .999), 0, c.sentences.length - 1) : -1;
    if (li !== line) { line = li; sub.classList.remove('is-on'); void sub.offsetWidth; sub.textContent = li >= 0 ? c.sentences[li] : ''; sub.classList.add('is-on'); }
    slate.style.opacity = clamp(1 - s * 2.4, 0, 1).toFixed(3); slate.style.transform = `translate3d(0,${(-s * 60).toFixed(1)}px,0)`;
    head.style.left = `${(s / Math.max(1, n - 1) * 100).toFixed(3)}%`;
    const secs = s * 6, t = `00:${pad(Math.floor(secs))}:${pad(Math.floor((secs % 1) * 24))}`; if (t !== tc) { tc = t; tcEl.textContent = t; }
    el.style.setProperty('--pv2', Math.min(1, Math.abs(vel)).toFixed(3));
  });
  return () => { stop(); flow.destroy(); scenes.forEach(f => f.querySelector('video')?.pause()); };
});
