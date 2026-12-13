// PROYECTO · Modo presentación. Para enseñar el caso en una reunión: una pieza por
// pantalla sobre negro, sin interfaz. Flechas o clic para pasar, el cursor es un puntero
// láser con estela, F pone pantalla completa y B la deja en negro.
import { ticker, clamp, reduced, isNarrow } from '../../lib.js';
import { shell } from './kit.js';
import { withProject, mediaTag, esc, pad } from './proj.js';

export const mountPresentacion = withProject((root, c, sw) => {
  // Diapositivas: portada, las piezas y, cada tres, una frase del caso
  const slides = [{ k: 'title' }];
  c.medias.slice(0, 14).forEach((m, i) => { slides.push({ k: 'media', m }); if (i % 3 === 2 && c.blocks[(i - 2) / 3]) slides.push({ k: 'text', b: c.blocks[(i - 2) / 3] }); });
  slides.push({ k: 'end' });
  const n = slides.length;
  const { el, $, $$ } = shell(root, 'presentacion', {
    html: `${slides.map((s, i) => `<section class="pr__s pr__s--${s.k}" data-i="${i}">${
      s.k === 'title' ? `<p>${esc(c.client || c.cat)} · ${esc(c.date)}</p><h2 class="display">${esc(c.head)}</h2><p>${esc(c.role || c.cat)}</p>`
      : s.k === 'media' ? mediaTag(s.m)
      : s.k === 'text' ? `<p class="pr__k">${esc(s.b[0])}</p><p class="pr__q">${esc(s.b[1])}</p>`
      : `<p>Gracias</p><h2 class="display">${esc(c.title)}</h2><p><a href="${c.href}" data-cursor-ui>Ver el caso en la web →</a></p>`}</section>`).join('')}
      <canvas class="pr__laser" id="pr-laser"></canvas>
      <p class="pr__ui" id="pr-ui"><b id="pr-n">01</b> / ${pad(n)}<span>← → pasar · F pantalla completa · B negro · Esc salir</span><button type="button" id="pr-fs" data-cursor-ui>Pantalla completa</button></p>
      <i class="pr__black" id="pr-black"></i>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  document.body.classList.add('is-present');
  const S = $$('.pr__s'), nEl = $('#pr-n'), ui = $('#pr-ui'), cv = $('#pr-laser'), x2 = cv.getContext('2d');
  let i = 0, idle = 0, black = false;
  const show = k => {
    i = clamp(k, 0, n - 1); nEl.textContent = pad(i + 1);
    S.forEach((s, j) => { s.classList.toggle('is-on', j === i); s.classList.toggle('is-past', j < i); const v = s.querySelector('video'); if (v) { if (j === i) v.play().catch(() => {}); else v.pause(); } });
  };
  show(0);
  const fs = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else el.requestFullscreen?.().catch(() => {}); };
  $('#pr-fs').addEventListener('click', e => { e.stopPropagation(); fs(); });
  const onKey = e => {
    if (e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); show(i + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') show(i - 1);
    else if (e.key === 'f' || e.key === 'F') fs();
    else if (e.key === 'b' || e.key === 'B') { black = !black; $('#pr-black').classList.toggle('is-on', black); }
    else if (e.key === 'Escape' && !document.fullscreenElement) location.hash = '#/lab';
    else if (e.key === 'Home') show(0); else if (e.key === 'End') show(n - 1);
  };
  addEventListener('keydown', onKey);
  const onClick = e => { if (e.target.closest('a,button')) return; const b = el.getBoundingClientRect(); show(i + ((e.clientX - b.left) / b.width < .25 ? -1 : 1)); };
  el.addEventListener('click', onClick);
  // Puntero láser: un punto rojo con estela que se apaga
  const trail = []; let W = 1, H = 1, has = false;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = el.clientWidth; H = el.clientHeight; cv.width = W * d; cv.height = H * d; x2.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size, { passive: true }); document.addEventListener('fullscreenchange', size);
  const mv = e => { const b = el.getBoundingClientRect(); trail.push({ x: e.clientX - b.left, y: e.clientY - b.top, a: 1 }); if (trail.length > 40) trail.shift(); has = e.pointerType === 'mouse'; idle = 0; };
  addEventListener('pointermove', mv, { passive: true });
  const stop = ticker.add(dt => {
    idle += dt; ui.classList.toggle('is-on', idle < 2.2);
    x2.clearRect(0, 0, W, H);
    if (!has) return;
    x2.lineCap = 'round'; x2.globalCompositeOperation = 'lighter';
    for (let k = 1; k < trail.length; k++) { const a = trail[k - 1], b = trail[k]; b.a = Math.max(0, b.a - dt * 2.6); if (b.a <= 0) continue; x2.strokeStyle = `rgba(255,40,40,${(b.a * .5).toFixed(3)})`; x2.lineWidth = 2 + b.a * 7; x2.beginPath(); x2.moveTo(a.x, a.y); x2.lineTo(b.x, b.y); x2.stroke(); }
    const p = trail[trail.length - 1]; if (!p) return;
    const g = x2.createRadialGradient(p.x, p.y, 0, p.x, p.y, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,60,50,1)'); g.addColorStop(.5, 'rgba(255,40,40,.35)'); g.addColorStop(1, 'rgba(255,40,40,0)');
    x2.fillStyle = g; x2.beginPath(); x2.arc(p.x, p.y, 16, 0, 7); x2.fill();
  });
  return () => { stop(); document.body.classList.remove('is-present'); removeEventListener('keydown', onKey); removeEventListener('pointermove', mv); removeEventListener('resize', size); document.removeEventListener('fullscreenchange', size); if (document.fullscreenElement) document.exitFullscreen?.(); S.forEach(s => s.querySelector('video')?.pause()); };
});
