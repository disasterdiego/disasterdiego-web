// CONTENT · Curva de ritmo. La propuesta era la curva de retención, pero ese dato no está
// en la web y no se inventa. Lo que sí se puede medir es el propio vídeo: esta curva es
// el ritmo de corte del reel, calculado aquí mismo comparando fotogramas (cuanto más
// cambia la imagen, más alta). Arrastrar sobre ella lleva el vídeo a ese punto.
import { ticker, clamp, reduced, isNarrow, loadImage } from '../../lib.js';
import { shell } from './kit.js';
import { BARS, mm, esc, pad } from './con.js';

export function mountRitmo(root) {
  const { el, $ } = shell(root, 'ritmo', {
    kicker: 'Ritmo de corte · medido sobre el vídeo',
    hint: isNarrow() ? 'Arrastra sobre la curva: el vídeo va a ese punto' : 'Arrastra sobre la curva: el vídeo va a ese punto · los picos son los cortes',
    html: `<div class="rt__vid" id="rt-vid"></div>
      <div class="rt__panel"><p class="rt__tabs" id="rt-tabs">${BARS.map((b, i) => `<button type="button" data-b="${i}" data-cursor-ui>${b.clip.n} ${esc(b.clip.title)}</button>`).join('')}</p>
        <div class="rt__plot" id="rt-plot"><canvas id="rt-cv"></canvas><i class="rt__head" id="rt-head"></i></div>
        <p class="rt__read"><b id="rt-t">00:00</b><span id="rt-d"></span><em id="rt-s"></em></p>
        <p class="rt__note">La retención real saldrá de tus estadísticas de Instagram; cuando las tengas, esta misma curva las dibuja.</p></div>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const box = $('#rt-vid'), plot = $('#rt-plot'), cv = $('#rt-cv'), x = cv.getContext('2d'), head = $('#rt-head');
  let bar = null, video = null, curve = [], alive = true, cuts = 0, drag = false;
  const draw = () => {
    const d = Math.min(devicePixelRatio || 1, 2), W = plot.clientWidth, H = plot.clientHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
    const ink = getComputedStyle(el).color; x.strokeStyle = ink; x.fillStyle = ink;
    x.globalAlpha = .13; for (let i = 0; i <= 10; i++) { x.fillRect(i / 10 * (W - 1), 0, 1, H); } x.globalAlpha = 1;
    if (!curve.length) return;
    const n = curve.length, px = i => i / (n - 1) * W, py = v => H - 6 - v * (H - 22);
    x.beginPath(); x.moveTo(0, H); curve.forEach((v, i) => x.lineTo(px(i), py(v))); x.lineTo(W, H); x.closePath(); x.globalAlpha = .08; x.fill(); x.globalAlpha = 1;
    x.beginPath(); curve.forEach((v, i) => { const X = px(i), Y = py(v); if (!i) x.moveTo(X, Y); else { const X0 = px(i - 1), Y0 = py(curve[i - 1]); x.bezierCurveTo((X0 + X) / 2, Y0, (X0 + X) / 2, Y, X, Y); } }); x.lineWidth = 1.5; x.stroke();
    curve.forEach((v, i) => { if (v > .55 && v >= (curve[i - 1] || 0) && v >= (curve[i + 1] || 0)) { x.fillStyle = 'rgb(255,40,40)'; x.fillRect(px(i) - 1, py(v) - 9, 2, 6); x.fillStyle = ink; } });
  };
  const pick = async i => {
    bar = BARS[i]; [...el.querySelectorAll('#rt-tabs button')].forEach((b, k) => b.classList.toggle('is-on', k === i));
    box.innerHTML = `<video src="${bar.clip.video}" poster="${bar.clip.poster}" muted loop playsinline preload="metadata"></video>`; box.dataset.tall = bar.clip.tall ? '1' : '';
    video = box.firstElementChild; video.play().catch(() => {});
    curve = []; draw(); $('#rt-d').textContent = 'midiendo…'; $('#rt-s').textContent = '';
    // Mide el cambio entre fotogramas consecutivos (60 por clip, ya extraídos)
    try {
      const im = await loadImage(bar.src); if (!alive || bar !== BARS[i]) return;
      const c = document.createElement('canvas'); c.width = 16 * 10; c.height = 16 * 6; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
      const fr = []; for (let k = 0; k < 60; k++) fr.push(g.getImageData((k % 10) * 16, Math.floor(k / 10) * 16, 16, 16).data);
      const raw = fr.map((f, k) => { if (!k) return 0; const p = fr[k - 1]; let s = 0; for (let j = 0; j < f.length; j += 4) s += Math.abs(f[j] - p[j]) + Math.abs(f[j + 1] - p[j + 1]) + Math.abs(f[j + 2] - p[j + 2]); return s / (256 * 3 * 255); });
      const mx = Math.max(...raw, .001); curve = raw.map(v => Math.pow(v / mx, .7)); cuts = curve.filter((v, k) => v > .55 && v >= (curve[k - 1] || 0) && v >= (curve[k + 1] || 0)).length;
      $('#rt-d').textContent = `${mm(bar.dur)} · ${pad(cuts)} cortes fuertes`; $('#rt-s').textContent = `un corte cada ${(bar.dur / Math.max(1, cuts)).toFixed(1)} s`;
      draw();
    } catch { $('#rt-d').textContent = 'no se pudo medir'; }
  };
  pick(0);
  $('#rt-tabs').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) pick(+b.dataset.b); });
  const seek = e => { const b = plot.getBoundingClientRect(), p = clamp((e.clientX - b.left) / b.width, 0, .999); if (video?.duration) { try { video.currentTime = p * video.duration; } catch {} } };
  plot.addEventListener('pointerdown', e => { drag = true; video?.pause(); seek(e); try { plot.setPointerCapture(e.pointerId); } catch {} });
  const mv = e => { if (drag) seek(e); }, up = () => { if (drag) { drag = false; video?.play().catch(() => {}); } };
  addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('resize', draw, { passive: true });
  let shown = '';
  const stop = ticker.add(() => { if (!video?.duration) return; const p = video.currentTime / video.duration; head.style.transform = `translate3d(${(p * plot.clientWidth).toFixed(1)}px,0,0)`; const s = mm(video.currentTime); if (s !== shown) { shown = s; $('#rt-t').textContent = s; } const k = curve.length ? curve[Math.min(curve.length - 1, Math.floor(p * curve.length))] : 0; head.style.setProperty('--k', k.toFixed(2)); });
  return () => { alive = false; stop(); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('resize', draw); video?.pause(); };
}
