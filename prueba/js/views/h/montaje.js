// ADVERTISING · Línea de montaje. Las campañas son clips en la línea de tiempo de un
// editor, colocadas en su mes. La línea corre bajo un cabezal fijo: al cruzar un clip, el
// monitor recorre sus fotogramas; en los huecos, barras de ajuste. Un clic en el monitor
// abre la campaña.
import { ticker, damp, clamp, reduced, isNarrow, esc } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell, pad } from './kit.js';
import { ADS, N, open } from './adv.js';

const MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const LEN = 1.7; // duración de cada clip, en meses

export function mountMontaje(root) {
  const m0 = Math.min(...ADS.map(a => a.when)) - 1, m1 = Math.max(...ADS.map(a => a.when)) + 3, months = m1 - m0;
  // Tres pistas: cada clip va a la primera en la que cabe
  const ends = [-9, -9, -9];
  const clips = [...ADS].sort((a, b) => a.when - b.when).map(a => { const s = a.when - m0; let t = ends.findIndex(e => e <= s - .15); if (t < 0) t = 0; ends[t] = s + LEN; return { a, s, e: s + LEN, t }; });
  const narrow = isNarrow(), MW = narrow ? 150 : 210;
  const { el, $, $$ } = shell(root, 'montaje', {
    gesture: 'x',
    kicker: 'Línea de montaje · AGO 2025 — AGO 2026',
    hint: narrow ? 'Arrastra la línea de tiempo · toca el monitor para abrir' : 'Rueda o arrastra: la línea corre bajo el cabezal · ← → fotograma a fotograma · clic en el monitor para abrir',
    html: `<div class="mt__mon" id="mt-mon" data-cursor-ui>
        <img id="mt-a" alt="" draggable="false"><img id="mt-b" alt="" draggable="false">
        <div class="mt__bars" id="mt-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><p>Sin clip<span id="mt-gap"></span></p></div>
        <p class="mt__osd"><b id="mt-tc">00:00:00:00</b><span id="mt-fr"></span></p>
      </div>
      <div class="mt__info"><p class="mt__n"><b id="mt-n">—</b><i>/ ${pad(N)}</i></p><h2 class="mt__t display" id="mt-t"></h2><p class="mt__d" id="mt-d"></p></div>
      <div class="mt__tl" id="mt-tl">
        <div class="mt__tracks" aria-hidden="true"><span>V3</span><span>V2</span><span>V1</span></div>
        <div class="mt__view"><div class="mt__strip" id="mt-strip" style="width:${months * MW}px">
          <ol class="mt__ruler">${Array.from({ length: months }, (_, k) => { const m = m0 + k; return `<li style="width:${MW}px"><b>${MES[m % 12]}</b><i>${Math.floor(m / 12)}</i></li>`; }).join('')}</ol>
          ${clips.map(c => `<button type="button" class="mt__clip" data-i="${c.a.i}" data-cursor-ui style="left:${c.s * MW}px;width:${LEN * MW - 3}px;--t:${2 - c.t}">
            <span class="mt__cn"><b>${c.a.n}</b>${esc(c.a.title)}</span>
            <span class="mt__th">${(c.a.frames.length ? c.a.frames : [c.a.mid]).slice(0, 6).map(f => `<img src="${f}" alt="" loading="lazy" draggable="false">`).join('')}</span>
          </button>`).join('')}
        </div><i class="mt__head" aria-hidden="true"></i></div>
      </div>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const strip = $('#mt-strip'), mon = $('#mt-mon'), A = $('#mt-a'), B = $('#mt-b'), bars = $('#mt-bars'), view = el.querySelector('.mt__view');
  const tcEl = $('#mt-tc'), frEl = $('#mt-fr'), nEl = $('#mt-n'), tEl = $('#mt-t'), dEl = $('#mt-d'), gapEl = $('#mt-gap'), clipEls = $$('.mt__clip');
  const first = clips[0];
  const flow = createFlow(el.querySelector('#mt-tl'), { axis: 'x', stiffness: 7, step: MW / 6, min: 0, max: months * MW });
  flow.to((first.s + .02) * MW, true);
  // La rueda sobre el monitor también mueve la línea
  const onWheel = e => { if (e.target.closest('#mt-tl')) return; e.preventDefault(); flow.by(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY); };
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('click', e => { const c = e.target.closest('.mt__clip'); if (c && !flow.dragging) { const k = clips.find(x => x.a.i === +c.dataset.i); flow.to((k.s + .04) * MW); } });
  let cur = null;
  mon.addEventListener('click', () => { if (cur) open(cur.a, mon.getBoundingClientRect()); });
  const onKey = e => { if (e.key === 'Enter' && cur) open(cur.a, mon.getBoundingClientRect()); };
  addEventListener('keydown', onKey);
  let src = '', front = A, shown = undefined, tc = '', lastF = -1;
  const show = url => { if (url === src) return; src = url; const back = front === A ? B : A; back.src = url; back.classList.add('is-on'); front.classList.remove('is-on'); front = back; };
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), tm = flow.pos / MW; // meses desde el origen
    strip.style.transform = `translate3d(${(-flow.pos).toFixed(2)}px,0,0)`;
    // Clip bajo el cabezal (manda la pista de arriba)
    const hit = clips.filter(c => tm >= c.s && tm < c.e).sort((a, b) => b.t - a.t)[0] || null;
    if (hit !== cur) {
      cur = hit; bars.classList.toggle('is-on', !hit); mon.classList.toggle('is-empty', !hit);
      clipEls.forEach(n => n.classList.toggle('is-on', !!hit && +n.dataset.i === hit.a.i));
      if (hit) { nEl.textContent = hit.a.n; tEl.textContent = hit.a.title; dEl.textContent = `${hit.a.cat} · ${hit.a.date}`; sound.tick?.(); }
      else { nEl.textContent = '—'; tEl.textContent = ''; dEl.textContent = ''; }
    }
    const m = m0 + Math.floor(tm), day = Math.floor((tm % 1) * 30) + 1;
    if (hit) {
      const fr = hit.a.frames.length ? hit.a.frames : [hit.a.mid], p = (tm - hit.s) / LEN, k = clamp(Math.floor(p * fr.length), 0, fr.length - 1);
      show(k === 0 ? hit.a.mid : fr[k]);
      if (k !== lastF) { lastF = k; frEl.textContent = `Fotograma ${pad(k + 1)} / ${pad(fr.length)}`; }
    } else { gapEl.textContent = ` · ${MES[((m % 12) + 12) % 12]} ${Math.floor(m / 12)}`; frEl.textContent = ''; lastF = -1; }
    const s = `${Math.floor(m / 12)}:${pad((m % 12) + 1)}:${pad(day)}:${pad(Math.floor(((tm * 30) % 1) * 24))}`;
    if (s !== tc) { tc = s; tcEl.textContent = s; }
    el.style.setProperty('--mv', Math.min(1, Math.abs(vel) * 1.4).toFixed(3));
  });
  return () => { stop(); flow.destroy(); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey); };
}
