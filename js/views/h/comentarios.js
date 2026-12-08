// CONTENT · Comentarios vivos. El reel en grande y, encima, lo que la gente hace con él.
// Como la web no tiene comentarios ni cifras reales, aquí todo lo pone quien visita: lo
// que escribes cruza el vídeo y cada toque es un «me gusta» que cae y se amontona abajo,
// con un contador mecánico. Nada se envía: vive solo en esta pantalla.
import { ticker, clamp, reduced, isNarrow } from '../../lib.js';
import { sound } from '../../sound.js';
import { shell } from './kit.js';
import { REAL, media, esc, pad } from './con.js';

export function mountComentarios(root) {
  const c = REAL[0];
  const { el, $ } = shell(root, 'comentarios', {
    kicker: 'Reel · lo que pasa encima es tuyo y no se envía',
    hint: isNarrow() ? 'Toca el vídeo: me gusta · escribe abajo y envía' : 'Clic en el vídeo: un «me gusta» que cae · escribe abajo y pulsa Enter: tu comentario cruza el vídeo',
    html: `<div class="cv__back" style="background-image:url('${c.thumb}')"></div>
      <div class="cv__card" id="cv-card">${media(c)}<div class="cv__lane" id="cv-lane" aria-live="polite"></div><canvas class="cv__hearts" id="cv-hearts"></canvas></div>
      <div class="cv__count" aria-live="polite"><span>Me gusta, en esta visita</span><b id="cv-n">${'0000'.split('').map(() => '<i><em>0</em></i>').join('')}</b></div>
      <form class="cv__form" id="cv-form"><input id="cv-in" type="text" maxlength="60" placeholder="Escribe un comentario…" aria-label="Comentario" autocomplete="off" data-cursor-ui><button type="submit" data-cursor-ui>Enviar</button></form>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const card = $('#cv-card'), lane = $('#cv-lane'), cv = $('#cv-hearts'), x = cv.getContext('2d'), video = card.querySelector('video'), digits = [...el.querySelectorAll('#cv-n i')];
  video?.play().catch(() => {});
  let W = 1, H = 1, likes = 0, row = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = card.clientWidth; H = card.clientHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size, { passive: true });
  const hearts = [];
  const count = () => { String(likes).padStart(4, '0').split('').forEach((ch, i) => { const d = digits[i], e = d.firstElementChild; if (e.textContent !== ch) { const n = document.createElement('em'); n.textContent = ch; d.append(n); d.classList.add('is-flip'); setTimeout(() => { e.remove(); d.classList.remove('is-flip'); }, 260); } }); };
  const like = (px, py) => { likes++; count(); sound.tick?.(); const r = 11 + Math.random() * 7; hearts.push({ x: px, y: py, vx: (Math.random() - .5) * 120, vy: -260 - Math.random() * 120, r, a: (Math.random() - .5) * .6, va: (Math.random() - .5) * 4, c: ['rgb(255,40,40)', 'rgb(255,40,40)', 'rgb(0,110,255)', 'rgb(255,205,0)'][Math.floor(Math.random() * 4)], rest: 0 }); if (hearts.length > 140) hearts.splice(0, 20); };
  card.addEventListener('pointerdown', e => { const b = card.getBoundingClientRect(); like(e.clientX - b.left, e.clientY - b.top); });
  const say = t => { t = t.trim(); if (!t) return; const p = document.createElement('p'); p.textContent = t; p.style.top = `${12 + (row++ % 6) * 11}%`; p.style.animationDuration = `${reduced ? 0.01 : 5.5 + Math.random() * 2}s`; lane.append(p); p.addEventListener('animationend', () => p.remove()); };
  $('#cv-form').addEventListener('submit', e => { e.preventDefault(); const i = $('#cv-in'); say(i.value); i.value = ''; });
  const heart = (hx, hy, r, a, col) => { x.save(); x.translate(hx, hy); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(0, r * .9); x.bezierCurveTo(-r * 1.5, -r * .2, -r * .7, -r * 1.2, 0, -r * .45); x.bezierCurveTo(r * .7, -r * 1.2, r * 1.5, -r * .2, 0, r * .9); x.fill(); x.restore(); };
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .033); x.clearRect(0, 0, W, H);
    for (const h of hearts) {
      if (h.rest < .6) {
        h.vy += 900 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.a += h.va * dt;
        if (h.x < h.r) { h.x = h.r; h.vx = Math.abs(h.vx) * .5; } else if (h.x > W - h.r) { h.x = W - h.r; h.vx = -Math.abs(h.vx) * .5; }
        if (h.y > H - h.r) { h.y = H - h.r; h.vy *= -.25; h.vx *= .7; h.va *= .5; }
        // Se apoyan unos en otros: círculos que se separan al solaparse
        for (const o of hearts) { if (o === h) continue; const dx = h.x - o.x, dy = h.y - o.y, d = Math.hypot(dx, dy), m = (h.r + o.r) * .82; if (d < m && d > .01) { const k = (m - d) / d * .5; h.x += dx * k; h.y += dy * k; if (dy < 0) { h.vy *= .5; h.vx *= .9; } } }
        h.rest = Math.abs(h.vx) + Math.abs(h.vy) < 26 ? h.rest + dt : 0;
      }
      heart(h.x, h.y, h.r, h.a, h.c);
    }
  });
  return () => { stop(); removeEventListener('resize', size); video?.pause(); };
}
