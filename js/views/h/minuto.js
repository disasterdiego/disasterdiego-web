// PROYECTO · Caso en 60 segundos. Modo historia: el caso se cuenta solo en un minuto, con
// una barra de tramos arriba. Mantener pulsado pausa; los lados pasan y vuelven. Las
// piezas apaisadas se recorren de lado a lado para caber enteras en el formato vertical.
import { ticker, clamp, reduced, isNarrow } from '../../lib.js';
import { shell } from './kit.js';
import { withProject, mediaTag, esc, pad } from './proj.js';

const TOTAL = 60;
export const mountMinuto = withProject((root, c, sw) => {
  const M = c.medias.slice(0, 9);
  // Tramos: cartela, piezas y cierre. Los vídeos duran más; el resto se reparte lo que queda
  const segs = [{ k: 'title' }, ...M.map(m => ({ k: 'media', m })), { k: 'end' }];
  const fixed = segs.reduce((a, s) => a + (s.k === 'title' ? 4 : s.k === 'end' ? 5 : s.m.kind === 'video' ? 9 : 0), 0), rest = segs.filter(s => s.k === 'media' && s.m.kind !== 'video').length;
  segs.forEach(s => { s.d = s.k === 'title' ? 4 : s.k === 'end' ? 5 : s.m.kind === 'video' ? 9 : Math.max(2.5, (TOTAL - fixed) / Math.max(1, rest)); });
  const total = segs.reduce((a, s) => a + s.d, 0);
  let acc = 0; segs.forEach(s => { s.t0 = acc; acc += s.d; });
  const lines = c.sentences, per = Math.max(1, Math.floor(lines.length / Math.max(1, M.length)));
  const { el, $, $$ } = shell(root, 'minuto', {
    hint: isNarrow() ? 'Mantén pulsado para pausar · toca a los lados para pasar' : 'Mantén pulsado o espacio para pausar · clic a los lados o ← → para pasar',
    html: `<div class="mi__back" id="mi-back"></div>
      <div class="mi__card" id="mi-card">
        <ol class="mi__bars">${segs.map(s => `<li style="flex:${s.d.toFixed(2)}"><i></i></li>`).join('')}</ol>
        <header class="mi__top"><b class="mi__av">D</b><span>${esc(c.title)}<small>${esc(c.cat)} · ${esc(c.date)}</small></span><em id="mi-left">01:00</em></header>
        <div class="mi__seg mi__seg--title" data-k="0"><p>${esc(c.client || 'Caso')}</p><h2 class="display">${esc(c.head)}</h2><p>${esc(c.role || c.cat)}</p></div>
        ${M.map((m, i) => `<figure class="mi__seg" data-k="${i + 1}" style="--ar:${m.ratio.toFixed(3)}">${mediaTag(m)}<figcaption>${esc(lines[Math.min(lines.length - 1, i * per)] || '')}</figcaption></figure>`).join('')}
        <div class="mi__seg mi__seg--end" data-k="${segs.length - 1}"><p>Eso era ${esc(c.title)}</p><a class="mi__go" href="${c.href}" data-cursor-ui>Ver el caso completo →</a><button type="button" class="mi__nx" id="mi-next" data-cursor-ui>Siguiente: ${esc(c.next.title)}</button></div>
        <p class="mi__state" id="mi-state" aria-hidden="true">Ⅱ</p>
      </div>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const card = $('#mi-card'), bars = $$('.mi__bars i'), nodes = $$('.mi__seg'), left = $('#mi-left'), back = $('#mi-back');
  let t = 0, hold = false, paused = false, cur = -1, shownLeft = '', downAt = 0, done = false;
  const jump = k => { k = clamp(k, 0, segs.length - 1); t = segs[k].t0 + .001; done = false; };
  const dn = e => { if (e.button || e.target.closest('a,button')) return; hold = true; downAt = performance.now(); };
  const up = e => {
    if (!hold) return; hold = false;
    if (performance.now() - downAt < 260 && !e.target.closest?.('a,button')) { const b = card.getBoundingClientRect(), x = (e.clientX - b.left) / b.width; if (x < .32) jump(cur - 1); else jump(cur + 1); }
  };
  card.addEventListener('pointerdown', dn); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const onKey = e => { if (e.metaKey || e.ctrlKey) return; if (e.key === ' ') { e.preventDefault(); paused = !paused; } else if (e.key === 'ArrowRight') jump(cur + 1); else if (e.key === 'ArrowLeft') jump(cur - 1); };
  addEventListener('keydown', onKey);
  $('#mi-next').addEventListener('click', e => { e.stopPropagation(); sw.next(); });
  const stop = ticker.add(dt => {
    const stopd = hold && performance.now() - downAt > 260 || paused || done;
    if (!stopd) t += Math.min(dt, .05);
    if (t >= total) { t = total - .001; done = true; }
    el.classList.toggle('is-paused', (hold && performance.now() - downAt > 260) || paused);
    let k = segs.length - 1; for (let i = 0; i < segs.length; i++) if (t < segs[i].t0 + segs[i].d) { k = i; break; }
    if (k !== cur) {
      cur = k;
      nodes.forEach((nd, i) => { nd.classList.toggle('is-on', i === k); const v = nd.querySelector('video'); if (v) { if (i === k) { try { v.currentTime = 0; } catch {} v.play().catch(() => {}); } else v.pause(); } });
      const m = segs[k].m; back.style.backgroundImage = m ? `url("${m.thumb}")` : '';
    }
    const p = clamp((t - segs[k].t0) / segs[k].d, 0, 1);
    bars.forEach((b, i) => { b.style.transform = `scaleX(${i < k ? 1 : i > k ? 0 : p.toFixed(4)})`; });
    // Las piezas más anchas que el marco se recorren de un lado al otro
    const im = nodes[k].querySelector('img,video'); if (im && !reduced) im.style.objectPosition = `${(18 + p * 64).toFixed(2)}% 50%`;
    const sec = Math.ceil((total - t) * TOTAL / total), s = `00:${pad(Math.min(59, sec))}`; if (s !== shownLeft) { shownLeft = s; left.textContent = sec >= 60 ? '01:00' : s; }
  });
  return () => { stop(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', onKey); nodes.forEach(nd => nd.querySelector('video')?.pause()); };
});
