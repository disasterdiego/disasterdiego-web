// PROYECTO · Tablero. Todo el caso en un único tablero, como el panel que se cuelga en la
// pared de la agencia: título, textos y todas las piezas, agrupadas por capítulo. Se
// arrastra y se amplía; la visita guiada vuela de parada en parada con su pie.
import { ticker, clamp, isNarrow } from '../../lib.js';
import { shell } from './kit.js';
import { withProject, mediaTag, esc, pad } from './proj.js';
import { panzoom } from './panzoom.js';

const BW = 3800, RH = 430, GAP = 34;
export const mountTablero = withProject((root, c, sw) => {
  // Composición: columna de título y textos a la izquierda; piezas en filas, por capítulo
  const colW = 560, x0 = 120 + colW + 110;
  let y = 150; const items = [], groups = [];
  c.chapters.forEach((ch, k) => {
    const end = c.chapters[k + 1]?.at ?? c.medias.length, list = c.medias.slice(ch.at, end);
    if (!list.length) return;
    const gy = y; let x = x0, rowH = k === 0 ? 760 : RH, gx1 = x0;
    items.push({ k: 'tag', x: x0, y: y - 62, t: `${pad(k + 1)} ${ch.title}` });
    list.forEach((m, j) => {
      const h = k === 0 && j === 0 ? 760 : rowH, w = h * m.ratio;
      if (x + w > BW - 120 && x > x0) { x = x0; y += rowH + GAP; rowH = RH; }
      const hh = k === 0 && j === 0 ? 760 : rowH, ww = hh * m.ratio;
      items.push({ k: 'm', m, x, y, w: ww, h: hh }); x += ww + GAP; gx1 = Math.max(gx1, x);
      if (k === 0 && j === 0) { x = x0; y += 760 + GAP; rowH = RH; }
    });
    y += rowH + 150;
    groups.push({ title: ch.title, r: { x: x0 - 40, y: gy - 90, w: gx1 - x0 + 40, h: y - gy - 40 } });
  });
  const BH = Math.max(y + 60, 1500);
  const stops = [{ t: 'El caso entero', d: `${pad(c.medias.length)} piezas · ${pad(c.chapters.length)} capítulos`, r: { x: 0, y: 0, w: BW, h: BH } },
    { t: c.blocks[0]?.[0] || 'Qué es', d: c.blocks[0]?.[1] || '', r: { x: 60, y: 60, w: colW + 130, h: 1180 } },
    ...groups.map((g, k) => ({ t: g.title, d: c.blocks[k + 1]?.[1] || '', r: g.r }))];
  const { el, $, $$ } = shell(root, 'tablero', {
    kicker: `Tablero · <b>${pad(c.medias.length)}</b> piezas`,
    hint: isNarrow() ? 'Arrastra y pellizca · «Visita guiada» te lleva' : 'Arrastra · rueda para ampliar hacia el cursor · clic en una pieza para acercarte · ← → en la visita',
    html: `<div class="tb__world" id="tb-world" style="width:${BW}px;height:${BH}px">
        <header class="tb__title" style="left:120px;top:130px;width:${colW}px"><p>${esc(c.client || c.cat)} · ${esc(c.date)}</p><h2 class="display">${esc(c.head)}</h2><p>${esc(c.role || c.cat)}</p></header>
        <div class="tb__texts" style="left:120px;top:560px;width:${colW}px">${c.blocks.map((b, k) => `<section><h3><i>${pad(k + 1)}</i>${esc(b[0])}</h3><p>${esc(b[1])}</p></section>`).join('')}</div>
        ${items.map(it => it.k === 'tag' ? `<p class="tb__tag" style="left:${it.x}px;top:${it.y}px">${esc(it.t)}</p>` : `<figure class="tb__m" style="left:${it.x.toFixed(0)}px;top:${it.y.toFixed(0)}px;width:${it.w.toFixed(0)}px;height:${it.h.toFixed(0)}px">${mediaTag(it.m)}</figure>`).join('')}
      </div>
      <div class="tb__tour" id="tb-tour"><button type="button" id="tb-prev" data-cursor-ui aria-label="Parada anterior">←</button>
        <p><b id="tb-k">Visita guiada</b><span id="tb-d">Te llevo por el caso en ${stops.length} paradas.</span></p>
        <button type="button" id="tb-next" data-cursor-ui>Empezar →</button></div>
      <button type="button" class="tb__fit" id="tb-fit" data-cursor-ui>Ver todo</button>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const world = $('#tb-world'), pz = panzoom(el, world, { min: .08, max: 3 });
  const top = isNarrow() ? 90 : 110, bottom = isNarrow() ? 220 : 170;
  pz.frame(stops[0].r, { now: true, top, bottom });
  let stop = -1;
  const kEl = $('#tb-k'), dEl = $('#tb-d'), nx = $('#tb-next'), tour = $('#tb-tour');
  const goStop = i => {
    stop = (i + stops.length) % stops.length; const s = stops[stop];
    kEl.textContent = `${pad(stop + 1)} / ${pad(stops.length)} · ${s.t}`; dEl.textContent = s.d.length > 170 ? s.d.slice(0, 168).replace(/\s+\S*$/, '') + '…' : s.d;
    nx.textContent = stop === stops.length - 1 ? 'Otra vez →' : 'Sigue →'; tour.classList.add('is-on');
    pz.frame(s.r, { slow: true, top, bottom, pad: isNarrow() ? 16 : 70 });
  };
  nx.addEventListener('click', () => goStop(stop + 1)); $('#tb-prev').addEventListener('click', () => goStop(stop - 1));
  $('#tb-fit').addEventListener('click', () => pz.frame(stops[0].r, { top, bottom }));
  const onKey = e => { if (e.metaKey || e.ctrlKey) return; if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); goStop(stop + 1); } else if (e.key === 'ArrowLeft') goStop(stop - 1); else if (e.key === '0') pz.frame(stops[0].r, { top, bottom }); };
  addEventListener('keydown', onKey);
  const onClick = e => { const f = e.target.closest('.tb__m'); if (!f || pz.moved > 6) return; const r = { x: f.offsetLeft, y: f.offsetTop, w: f.offsetWidth, h: f.offsetHeight }; pz.frame(r, { top, bottom, pad: isNarrow() ? 14 : 90 }); f.querySelector('video')?.play().catch(() => {}); };
  el.addEventListener('click', onClick);
  let lod = '';
  const off = ticker.add(dt => { pz.update(Math.min(dt, .05)); const l = pz.s < .22 ? 'far' : 'near'; if (l !== lod) { lod = l; el.dataset.lod = l; } world.style.setProperty('--inv', (1 / pz.s).toFixed(3)); });
  return () => { off(); pz.destroy(); removeEventListener('keydown', onKey); el.removeEventListener('click', onClick); };
});
