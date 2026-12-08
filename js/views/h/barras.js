// CONTENT · Código de barras. Cada reel, resumido en una tira con sus fotogramas apretados:
// de un vistazo se ve su color y su ritmo. Pasar el cursor por la tira lo recorre al
// instante (los fotogramas ya están cargados, no hay que esperar al vídeo); un clic lo
// reproduce desde ahí. Los clips de relleno no tienen vídeo y lo dicen.
import { ticker, clamp, isNarrow, loadImage } from '../../lib.js';
import { sound } from '../../sound.js';
import { shell } from './kit.js';
import { CLIPS, BARS, mm, esc, pad } from './con.js';

export function mountBarras(root) {
  const { el, $ } = shell(root, 'barras', {
    kicker: 'Un reel, una tira · 60 fotogramas',
    hint: isNarrow() ? 'Pasa el dedo por una tira: recorres el reel' : 'Pasa el cursor por una tira: recorres el reel al instante · clic: se reproduce desde ahí',
    html: `<div class="bc__prev" id="bc-prev"><canvas id="bc-cv"></canvas><video id="bc-v" muted playsinline preload="none"></video><p><b id="bc-t">—</b><span id="bc-tc"></span></p></div>
      <ol class="bc__list" id="bc-list">${CLIPS.map(c => { const k = BARS.findIndex(b => b.clip === c); return `<li class="${k < 0 ? 'is-empty' : ''}" data-b="${k}"><span><i>${c.n}</i>${esc(c.title)}</span><div class="bc__bar">${k < 0 ? '<em>Sin vídeo todavía</em>' : '<canvas></canvas><b></b>'}</div><small>${k < 0 ? '—' : mm(BARS[k].dur)}</small></li>`; }).join('')}</ol>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const pv = $('#bc-cv'), px = pv.getContext('2d'), vid = $('#bc-v'), rows = [...el.querySelectorAll('#bc-list li')];
  const imgs = []; let alive = true, cur = -1, last = -1;
  BARS.forEach((b, k) => loadImage(b.src).then(im => {
    if (!alive) return; imgs[k] = im;
    // La tira: de cada fotograma, solo su franja central, uno junto a otro
    const cv = rows.find(r => +r.dataset.b === k).querySelector('canvas'), W = 60 * 10, H = 90; cv.width = W; cv.height = H; const g = cv.getContext('2d');
    for (let i = 0; i < 60; i++) g.drawImage(im, (i % 10) * b.fw + b.fw * .38, Math.floor(i / 10) * b.fh, b.fw * .24, b.fh, i * 10, 0, 10, H);
    if (k === 0) show(0, .3);
  }).catch(() => {}));
  const show = (k, p) => {
    const b = BARS[k], im = imgs[k]; if (!im) return; const i = clamp(Math.floor(p * 60), 0, 59);
    if (k !== cur) { cur = k; $('#bc-prev').dataset.tall = b.clip.tall ? '1' : ''; pv.width = b.fw * 2; pv.height = b.fh * 2; $('#bc-t').textContent = b.clip.title; vid.classList.remove('is-on'); vid.pause(); }
    if (i !== last || k !== cur) { last = i; px.imageSmoothingQuality = 'high'; px.drawImage(im, (i % 10) * b.fw, Math.floor(i / 10) * b.fh, b.fw, b.fh, 0, 0, pv.width, pv.height); sound.tick?.(); }
    $('#bc-tc').textContent = `${mm(p * b.dur)} / ${mm(b.dur)}`; vid.classList.remove('is-on'); if (!vid.paused) vid.pause();
  };
  const at = e => { const li = e.target.closest?.('li[data-b]'); if (!li || +li.dataset.b < 0) return null; const bar = li.querySelector('.bc__bar'), r = bar.getBoundingClientRect(), p = clamp((e.clientX - r.left) / r.width, 0, .999); li.querySelector('b').style.transform = `translate3d(${(p * r.width).toFixed(1)}px,0,0)`; rows.forEach(x => x.classList.toggle('is-on', x === li)); return [+li.dataset.b, p]; };
  const mv = e => { const h = at(e); if (h) show(h[0], h[1]); };
  el.addEventListener('pointermove', mv, { passive: true });
  el.addEventListener('click', e => { const h = at(e); if (!h) return; const b = BARS[h[0]]; if (vid.dataset.u !== b.clip.video) { vid.dataset.u = b.clip.video; vid.src = b.clip.video; } const go = () => { try { vid.currentTime = h[1] * b.dur; } catch {} vid.play().catch(() => {}); vid.classList.add('is-on'); }; if (vid.readyState >= 1) go(); else vid.addEventListener('loadedmetadata', go, { once: true }); });
  return () => { alive = false; el.removeEventListener('pointermove', mv); vid.pause(); vid.removeAttribute('src'); vid.load(); };
}
