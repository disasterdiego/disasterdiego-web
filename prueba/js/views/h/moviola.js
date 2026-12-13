// PROYECTO · Mesa de montaje. El caso como una secuencia en un editor: arriba el monitor,
// abajo tres pistas (capítulos, piezas y textos). La línea corre bajo un cabezal fijo; el
// monitor enseña la pieza que cruza y, si es un vídeo propio, lo recorre con el cabezal.
import { ticker, clamp, reduced, isNarrow } from '../../lib.js';
import { createFlow } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell } from './kit.js';
import { withProject, esc, pad } from './proj.js';

export const mountMoviola = withProject((root, c, sw) => {
  const narrow = isNarrow(), U = narrow ? 130 : 170; // px por unidad (una imagen = 1; un vídeo = 3)
  let x = 0; const clips = c.medias.map((m, i) => { const w = m.kind === 'video' ? 3 : 1, o = { m, i, s: x, e: x + w }; x += w; return o; });
  const total = x;
  const chap = c.chapters.map((ch, k) => ({ t: ch.title, s: clips[ch.at]?.s ?? 0, e: clips[(c.chapters[k + 1]?.at ?? clips.length) - 1]?.e ?? total, k }));
  const texts = c.blocks.map((b, k) => ({ b, s: total * k / c.blocks.length, e: total * (k + 1) / c.blocks.length - .08 }));
  const tcOf = u => { const s = u * 4; return `00:${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}:${pad(Math.floor((s % 1) * 24))}`; };
  const { el, $, $$ } = shell(root, 'moviola', {
    gesture: 'x',
    hint: narrow ? 'Arrastra la línea de tiempo' : 'Rueda o arrastra: la línea corre bajo el cabezal · clic en un clip para ir a él · clic en el monitor abre el caso',
    html: `<div class="mt__mon" id="mv-mon" data-cursor-ui><img id="mv-a" alt="" draggable="false"><img id="mv-b" alt="" draggable="false"><video id="mv-v" muted playsinline preload="metadata" crossorigin="anonymous"></video>
        <p class="mv__sub" id="mv-sub"></p><p class="mt__osd"><b id="mv-tc">00:00:00:00</b><span id="mv-fr"></span></p></div>
      <div class="mt__info"><p class="mt__n"><b>${c.n}</b><i>/ ${c.total}</i></p><h2 class="mt__t display">${esc(c.title)}</h2><p class="mt__d" id="mv-ch"></p></div>
      <div class="mt__tl" id="mv-tl">
        <div class="mt__tracks" aria-hidden="true"><span>Cap</span><span>V1</span><span>T1</span></div>
        <div class="mt__view"><div class="mt__strip" id="mv-strip" style="width:${total * U}px">
          <ol class="mt__ruler">${Array.from({ length: Math.ceil(total) }, (_, k) => `<li style="width:${U}px"><b>${tcOf(k).slice(3, 8)}</b></li>`).join('')}</ol>
          ${chap.map(h => `<span class="mt__clip mv__chap" style="left:${h.s * U}px;width:${(h.e - h.s) * U - 3}px;--t:0"><span class="mt__cn"><b>${pad(h.k + 1)}</b>${esc(h.t)}</span></span>`).join('')}
          ${clips.map(k => `<button type="button" class="mt__clip" data-i="${k.i}" data-cursor-ui style="left:${k.s * U}px;width:${(k.e - k.s) * U - 3}px;--t:1"><span class="mt__cn"><b>${pad(k.i + 1)}</b>${k.m.kind === 'video' ? 'Vídeo' : esc(k.m.label || 'Pieza')}</span><span class="mt__th">${Array.from({ length: k.m.kind === 'video' ? 3 : 1 }, () => `<img src="${k.m.thumb}" alt="" loading="lazy" draggable="false">`).join('')}</span></button>`).join('')}
          ${texts.map((t, k) => `<span class="mt__clip mv__text" style="left:${t.s * U}px;width:${(t.e - t.s) * U - 3}px;--t:2"><span class="mt__cn"><b>T${k + 1}</b>${esc(t.b[0])}</span><em>${esc(t.b[1].slice(0, 90))}</em></span>`).join('')}
        </div><i class="mt__head" aria-hidden="true"></i></div>
      </div>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready', 'hx--montaje');
  const strip = $('#mv-strip'), mon = $('#mv-mon'), A = $('#mv-a'), B = $('#mv-b'), V = $('#mv-v'), sub = $('#mv-sub'), tcEl = $('#mv-tc'), frEl = $('#mv-fr'), chEl = $('#mv-ch'), clipEls = $$('.mt__clip[data-i]');
  const flow = createFlow($('#mv-tl'), { axis: 'x', stiffness: 7, step: U / 4, min: 0, max: total * U - 1 });
  flow.to(.02 * U, true);
  const onWheel = e => { if (e.target.closest('#mv-tl')) return; e.preventDefault(); flow.by(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY); };
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('click', e => { const b = e.target.closest('.mt__clip[data-i]'); if (b && !flow.dragging) flow.to((clips[+b.dataset.i].s + .03) * U); });
  mon.addEventListener('click', () => { location.hash = c.href; });
  let cur = null, src = '', front = A, tc = '', line = -1, chk = -1, lastSeek = 0;
  const show = url => { if (url === src) return; src = url; const back = front === A ? B : A; back.src = url; back.classList.add('is-on'); front.classList.remove('is-on'); front = back; };
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), u = clamp(flow.pos / U, 0, total - .001);
    strip.style.transform = `translate3d(${(-flow.pos).toFixed(2)}px,0,0)`;
    const hit = clips.find(k => u >= k.s && u < k.e);
    if (hit !== cur) {
      cur = hit; clipEls.forEach(n => n.classList.toggle('is-on', +n.dataset.i === hit.i)); sound.tick?.();
      show(hit.m.src); frEl.textContent = `Pieza ${pad(hit.i + 1)} / ${pad(clips.length)}`;
      if (hit.m.kind === 'video') { if (V.dataset.u !== hit.m.url) { V.dataset.u = hit.m.url; V.src = hit.m.url; } V.classList.add('is-on'); } else { V.classList.remove('is-on'); V.pause(); }
    }
    // El vídeo sigue al cabezal: su tiempo es el avance dentro del clip
    if (hit.m.kind === 'video' && V.readyState >= 1 && V.duration) {
      const want = clamp((u - hit.s) / (hit.e - hit.s), 0, .999) * V.duration;
      if (Math.abs(vel) < .02 && !flow.dragging) { if (V.paused) V.play().catch(() => {}); if (!V.paused && V.currentTime > 0) flow.to(hit.s * U + (V.currentTime / V.duration) * (hit.e - hit.s) * U, true); }
      else { if (!V.paused) V.pause(); if (t - lastSeek > .09 && Math.abs(V.currentTime - want) > .08) { lastSeek = t; try { V.currentTime = want; } catch {} } }
    }
    const ti = texts.findIndex(x => u >= x.s && u < x.e);
    if (ti !== line) { line = ti; sub.textContent = ti >= 0 ? texts[ti].b[1].split(/(?<=[.!?])\s+/)[0] : ''; }
    const ci = chap.findIndex(h => u >= h.s && u < h.e); if (ci !== chk) { chk = ci; chEl.textContent = ci >= 0 ? `Capítulo ${pad(ci + 1)} · ${chap[ci].t}` : ''; }
    const s = tcOf(u); if (s !== tc) { tc = s; tcEl.textContent = s; }
    el.style.setProperty('--mv', Math.min(1, Math.abs(vel) * 1.4).toFixed(3));
  });
  return () => { stop(); flow.destroy(); el.removeEventListener('wheel', onWheel); V.pause(); V.removeAttribute('src'); V.load(); };
});
