// ABOUT · EXIF. Los datos de Diego como los metadatos de una foto. Todo lo que se lee es
// real o se mide aquí: la hora de Madrid corre, el histograma se calcula del propio
// retrato y las cifras salen de la web. La disponibilidad no está en la web: por rellenar.
import { ticker, clamp, isNarrow, loadImage } from '../../lib.js';
import { shell } from './kit.js';
import { A, BRANDS, DISC, SOCIALS, MAIL, madrid, hoy, esc, pad } from './abo.js';

export function mountExif(root) {
  const rows = [['Archivo', 'DIEGO_0001.DNG'], ['Autor', 'Disasterdiego'], ['Descripción', A.short], ['Ubicación', 'Madrid · 40.4168° N, 3.7038° O'], ['Fecha', hoy()], ['Hora local', '<b id="ex-t"></b>'], ['Cámara', 'Esta web · v2'], ['Objetivo', '85 mm f/1.2'], ['Disciplinas', DISC.map(d => `${d.t} ${pad(d.n)}`).join(' · ')], ['Marcas', `${pad(BRANDS.length)} · ${BRANDS.slice(0, 5).map(esc).join(', ')}…`], ['Disponibilidad', '<i class="is-todo">[por rellenar]</i>'], ['Contacto', SOCIALS.map(s => `<a href="${s.href}" ${s.key === 'mail' ? '' : 'target="_blank" rel="noopener noreferrer"'} data-cursor-ui>${esc(s.label)}</a>`).join(' · ')]];
  const { el, $ } = shell(root, 'exif', {
    kicker: 'Metadatos',
    hint: isNarrow() ? 'Toca la foto: mide el color de ese punto' : 'Mueve el cursor por la foto: el cuentagotas lee ese punto',
    html: `<figure class="ex__pic" id="ex-pic"><img src="../assets/home/clean.webp" alt="Retrato de Diego" draggable="false"><i class="ex__af" id="ex-af"></i></figure>
      <div class="ex__panel"><canvas class="ex__hist" id="ex-hist" width="512" height="120" aria-label="Histograma del retrato"></canvas>
        <p class="ex__px"><i id="ex-sw"></i><span id="ex-rgb">R — G — B —</span><span id="ex-xy"></span></p>
        <dl class="ex__dl">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const pic = $('#ex-pic'), af = $('#ex-af'), hist = $('#ex-hist'), hx = hist.getContext('2d');
  let data = null, iw = 1, ih = 1, alive = true;
  loadImage('../assets/home/clean.webp').then(im => {
    if (!alive) return; iw = 480; ih = Math.round(480 * im.naturalHeight / im.naturalWidth);
    const c = document.createElement('canvas'); c.width = iw; c.height = ih; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, iw, ih); data = g.getImageData(0, 0, iw, ih).data;
    // Histograma real del retrato, por canal
    const H = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)]; for (let i = 0; i < data.length; i += 4) { H[0][data[i]]++; H[1][data[i + 1]]++; H[2][data[i + 2]]++; }
    const mx = Math.max(...[0, 1, 2].map(k => Math.max(...H[k].slice(4, 250))));
    hx.clearRect(0, 0, 512, 120); hx.globalCompositeOperation = 'multiply';
    [['rgb(255,40,40)', 0], ['rgb(0,190,90)', 1], ['rgb(0,110,255)', 2]].forEach(([col, k]) => { hx.fillStyle = col; hx.globalAlpha = .75; hx.beginPath(); hx.moveTo(0, 120); for (let v = 0; v < 256; v++) hx.lineTo(v * 2, 120 - Math.min(1, H[k][v] / mx) * 116); hx.lineTo(512, 120); hx.fill(); });
  }).catch(() => {});
  const mv = e => { const b = pic.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height; if (u < 0 || u > 1 || v < 0 || v > 1 || !data) return; af.style.transform = `translate3d(${(u * b.width).toFixed(1)}px,${(v * b.height).toFixed(1)}px,0)`; af.classList.add('is-on');
    // La foto va en «cover»: se deshace el encuadre para leer el píxel correcto
    const ba = b.width / b.height, ia = iw / ih, sx = ba > ia ? 1 : ba / ia, sy = ba > ia ? ia / ba : 1, x = Math.floor(clamp((u - .5) * sx + .5, 0, .999) * iw), y = Math.floor(clamp((v - .5) * sy + .5, 0, .999) * ih), i = (y * iw + x) * 4;
    $('#ex-sw').style.background = `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`; $('#ex-rgb').textContent = `R ${data[i]}  G ${data[i + 1]}  B ${data[i + 2]}`; $('#ex-xy').textContent = `x ${Math.round(x / iw * 1920)} · y ${Math.round(y / ih * 1080)}`; };
  addEventListener('pointermove', mv, { passive: true });
  let last = ''; const stop = ticker.add(() => { const t = madrid(); if (t !== last) { last = t; $('#ex-t').textContent = `${t} · Europe/Madrid`; } });
  return () => { alive = false; stop(); removeEventListener('pointermove', mv); };
}
