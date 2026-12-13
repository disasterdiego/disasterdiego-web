// ADVERTISING · Atlas. Todo el trabajo en un plano que se arrastra y se amplía, con el
// tiempo en horizontal y el tipo de trabajo en vertical. De lejos, puntos; al acercarte,
// portadas; más cerca, los fotogramas de cada campaña. El zoom va hacia donde señalas.
import { ticker, damp, clamp, reduced, isNarrow, esc } from '../../lib.js';
import { pulse } from '../../flow.js';
import { shell, pad } from './kit.js';
import { ADS, N, open } from './adv.js';

const MW = 230, RH = 300, CW = 300, CH = 188; // px por mes, alto de fila, portada
const MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

export function mountAtlas(root) {
  const m0 = Math.min(...ADS.map(a => a.when)) - 1, m1 = Math.max(...ADS.map(a => a.when)) + 2;
  const cats = [...new Set(ADS.map(a => a.cat))];
  const X = a => (a.when - m0 + .5) * MW, Y = a => (cats.indexOf(a.cat) + .5) * RH;
  const WW = (m1 - m0) * MW, WH = cats.length * RH;
  const { el, $, $$ } = shell(root, 'atlas', {
    kicker: `Atlas · ${pad(N)} campañas · <b id="at-z">×1.0</b>`,
    hint: isNarrow() ? 'Arrastra y pellizca · toca una portada' : 'Arrastra para moverte · rueda para ampliar hacia el cursor · doble clic para acercarte · clic en una portada para abrirla',
    html: `<div class="at__world" id="at-world" style="width:${WW}px;height:${WH}px">
        ${ADS.map((a, i) => `<article class="at__it" data-i="${i}" style="left:${X(a)}px;top:${Y(a)}px">
          <i class="at__dot"></i>
          <p class="at__lab"><b>${a.n}</b> ${esc(a.title)}<small>${esc(a.date)}</small></p>
          <a class="at__cov" href="${a.href}" data-i="${i}" data-cursor-ui aria-label="${esc(a.title)}"><img src="${a.mid}" alt="" loading="lazy" draggable="false"></a>
          <div class="at__fr">${a.frames.slice(1, 9).map(f => `<span><img data-src="${f}" alt="" draggable="false"></span>`).join('')}</div>
        </article>`).join('')}
      </div>
      <ol class="at__time" id="at-time" aria-hidden="true">${Array.from({ length: m1 - m0 }, (_, k) => { const m = m0 + k; return `<li><b>${MES[m % 12]}</b>${m % 12 === 0 || k === 0 ? `<i>${Math.floor(m / 12)}</i>` : ''}</li>`; }).join('')}</ol>
      <ol class="at__cats" id="at-cats" aria-hidden="true">${cats.map(c => `<li>${esc(c)}</li>`).join('')}</ol>
      <button type="button" class="at__fit" id="at-fit" data-cursor-ui>Ver todo</button>`,
  });
  el.querySelector('#hx-gl').remove();
  el.classList.add('is-ready');
  const world = $('#at-world'), time = $$('#at-time li'), catEls = $$('#at-cats li'), zEl = $('#at-z');
  let W = el.clientWidth, H = el.clientHeight;
  // Estado: destino y posición actual (x, y de la esquina del mundo en pantalla, y escala)
  const fit = () => { const s = Math.min((W - (isNarrow() ? 40 : 220)) / WW, (H - 280) / WH); return { s, x: (W - WW * s) / 2 + (isNarrow() ? 0 : 40), y: (H - WH * s) / 2 + 10 }; };
  let T = fit(), S = { ...T, s: T.s * .8 }, vx = 0, vy = 0;
  const zoomAt = (px, py, k) => { const ns = clamp(T.s * k, fit().s * .7, 5); k = ns / T.s; T.x = px - (px - T.x) * k; T.y = py - (py - T.y) * k; T.s = ns; };
  const onWheel = e => { e.preventDefault(); const b = el.getBoundingClientRect(); if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX)) zoomAt(e.clientX - b.left, e.clientY - b.top, Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022))); else T.x -= e.deltaX; };
  el.addEventListener('wheel', onWheel, { passive: false });
  // Arrastre con inercia y pellizco
  const pts = new Map(); let moved = 0, pinch = 0, lt = 0;
  const dn = e => { if (e.button || e.target.closest('button')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; vx = vy = 0; try { el.setPointerCapture(e.pointerId); } catch {} if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } };
  const mv = e => {
    const p = pts.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1], now = performance.now(), dt = Math.max(1, now - lt); lt = now;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = el.getBoundingClientRect(); if (pinch) zoomAt((a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top, d / pinch); pinch = d; return; }
    moved += Math.hypot(dx, dy); T.x += dx; T.y += dy; S.x += dx; S.y += dy;
    vx = vx * .6 + dx / dt * 16 * .4; vy = vy * .6 + dy / dt * 16 * .4;
    if (moved > 6) el.classList.add('is-dragging');
  };
  const up = e => { if (!pts.delete(e.pointerId)) return; pinch = 0; el.classList.remove('is-dragging'); if (performance.now() - lt < 80) { T.x += vx * 14; T.y += vy * 14; } };
  el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const onClick = e => {
    const a = e.target.closest('.at__cov, .at__it');
    if (moved > 6) { e.preventDefault(); return; }
    if (!a) return;
    e.preventDefault();
    const it = a.closest('.at__it'), ad = ADS[+it.dataset.i];
    // De lejos, el primer toque acerca; ya cerca, abre
    if (S.s < .5) { const b = el.getBoundingClientRect(); const s = 1.05; T = { s, x: W / 2 - X(ad) * s, y: H / 2 - (Y(ad) + 40) * s }; return; }
    open(ad, it.querySelector('.at__cov').getBoundingClientRect());
  };
  el.addEventListener('click', onClick);
  const onDbl = e => { const b = el.getBoundingClientRect(); zoomAt(e.clientX - b.left, e.clientY - b.top, 1.9); };
  el.addEventListener('dblclick', onDbl);
  $('#at-fit').addEventListener('click', () => { T = fit(); });
  const onKey = e => { if (e.metaKey || e.ctrlKey) return; if (e.key === '+' || e.key === '=') zoomAt(W / 2, H / 2, 1.4); else if (e.key === '-') zoomAt(W / 2, H / 2, 1 / 1.4); else if (e.key === '0') T = fit(); else if (e.key.startsWith('Arrow')) { e.preventDefault(); T.x += e.key === 'ArrowLeft' ? 160 : e.key === 'ArrowRight' ? -160 : 0; T.y += e.key === 'ArrowUp' ? 160 : e.key === 'ArrowDown' ? -160 : 0; } };
  addEventListener('keydown', onKey);
  const onResize = () => { W = el.clientWidth; H = el.clientHeight; T = fit(); };
  addEventListener('resize', onResize, { passive: true });

  let lod = '', zs = '', framesOn = false;
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const k = reduced ? 1 : 1 - Math.exp(-9 * dt), ps = S.s;
    S.x += (T.x - S.x) * k; S.y += (T.y - S.y) * k; S.s += (T.s - S.s) * k;
    world.style.transform = `translate3d(${S.x.toFixed(2)}px,${S.y.toFixed(2)}px,0) scale(${S.s.toFixed(4)})`;
    world.style.setProperty('--s', S.s.toFixed(4)); world.style.setProperty('--inv', (1 / S.s).toFixed(4));
    // Nivel de detalle
    const l = S.s < .42 ? 'far' : S.s < 1.5 ? 'mid' : 'near';
    if (l !== lod) { lod = l; el.dataset.lod = l; if (l === 'near' && !framesOn) { framesOn = true; $$('.at__fr img').forEach(im => { im.src = im.dataset.src; }); } }
    const z = `×${(S.s / fit().s).toFixed(1)}`; if (z !== zs) { zs = z; zEl.textContent = z; }
    // Reglas: meses arriba, tipos a la izquierda
    time.forEach((li, i) => { const x = S.x + (i + .5) * MW * S.s; li.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; li.style.opacity = x > 60 && x < W - 30 ? 1 : 0; });
    catEls.forEach((li, i) => { const y = S.y + (i + .5) * RH * S.s; li.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; li.style.opacity = y > 130 && y < H - 90 ? 1 : 0; });
    el.style.setProperty('--gx', `${S.x.toFixed(1)}px`); el.style.setProperty('--gy', `${S.y.toFixed(1)}px`); el.style.setProperty('--gw', `${(MW * S.s).toFixed(2)}px`); el.style.setProperty('--gh', `${(RH * S.s).toFixed(2)}px`);
    pulse.v = clamp((S.s - ps) / Math.max(dt, .001) / Math.max(S.s, .1) * .5, -1.2, 1.2);
  });
  return () => { stop(); pulse.v = 0; el.removeEventListener('wheel', onWheel); el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('click', onClick); el.removeEventListener('dblclick', onDbl); removeEventListener('keydown', onKey); removeEventListener('resize', onResize); };
}
