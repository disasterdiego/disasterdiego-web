// ABOUT · CV que se imprime. Una impresora de tiques saca el CV línea a línea con el
// scroll. Imprime lo que la web sabe: nombre, frase, marcas y contacto; el puesto actual,
// el recorrido y los premios salen como están en data.js, entre corchetes. Al cortar el
// papel se descarga el tique como imagen.
import { ticker, damp, clamp, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell } from './kit.js';
import { A, BRANDS, SOCIALS, DISC, madrid, hoy, pad } from './abo.js';

export function mountTicket(root) {
  const COLS = 34, rule = '-'.repeat(COLS), two = (a, b) => { a = String(a); b = String(b); const sp = Math.max(1, COLS - a.length - b.length); return a + ' '.repeat(sp) + b; };
  const wrap = t => { const out = []; let l = ''; for (const w of String(t).split(/\s+/)) { if ((l + ' ' + w).trim().length > COLS) { out.push(l); l = w; } else l = (l + ' ' + w).trim(); } if (l) out.push(l); return out; };
  const ctr = t => { t = String(t); const p = Math.max(0, Math.floor((COLS - t.length) / 2)); return ' '.repeat(p) + t; };
  const L = [['big', 'DISASTERDIEGO'], ctr('ART DIRECTION · DESIGN · CONTENT'), ctr('MADRID'), rule, two(hoy(), madrid({ hour: '2-digit', minute: '2-digit' })), rule, ...wrap(A.short.toUpperCase()), '', 'AHORA', two(A.now.what, ''), two(A.now.where, ''), rule, 'RECORRIDO',
    ...A.career.flatMap(c => [two(c.what, c.when.length > 14 ? '' : c.when), `  ${c.where}`]), rule, 'TRABAJO EN LA WEB', ...DISC.map(d => two(d.t.toUpperCase(), `x ${pad(d.n)}`)), two('TOTAL PIEZAS', pad(DISC.reduce((a, d) => a + d.n, 0))), rule, 'MARCAS', ...wrap(BRANDS.join(' · ').toUpperCase()), rule, 'PREMIOS', ...A.awards.map(a => two(a.what, a.when)), rule, 'CONTACTO', ...SOCIALS.map(s => two(s.label.toUpperCase(), s.href.replace(/^mailto:|^https?:\/\/(www\.)?/g, '').replace(/\/$/, '').slice(0, 22))), rule, ...wrap(A.bio.toUpperCase()), '', ['bar'], ctr('GRACIAS POR LA VISITA'), '', ''];
  const { el, $ } = shell(root, 'ticket', {
    gesture: 'y',
    kicker: `Impresora · <b id="tk-n">00</b> / ${pad(L.length)} líneas`,
    hint: isNarrow() ? 'Desliza: el tique se imprime · «Cortar» lo descarga' : 'Rueda: el tique se imprime línea a línea · lo que va entre corchetes está por rellenar · «Cortar» lo descarga',
    html: `<div class="tk__machine"><i class="tk__slot"></i><div class="tk__paper" id="tk-paper"><pre id="tk-pre">${L.map((l, i) => Array.isArray(l) ? (l[0] === 'big' ? `<span class="tk__l tk__big" data-i="${i}">${l[1]}</span>` : `<span class="tk__l tk__bar" data-i="${i}"></span>`) : `<span class="tk__l${/\[/.test(l) ? ' tk__todo' : ''}" data-i="${i}">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;') || ' '}</span>`).join('')}</pre></div></div><button type="button" class="tk__cut" id="tk-cut" data-cursor-ui>✂ Cortar y descargar</button>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const paper = $('#tk-paper'), lines = [...el.querySelectorAll('.tk__l')];
  const SPAN = L.length * 34, flow = createFlow(el, { axis: 'y', stiffness: 9, step: 136, min: 0, max: SPAN });
  const auto = setTimeout(() => { if (flow.target === 0) flow.to(34 * 9); }, reduced ? 0 : 700);
  let shown = -1, jit = 0;
  // Dibuja el tique en un lienzo y lo descarga
  const cut = () => { const lh = 30, pad_ = 40, W = 660, cv = document.createElement('canvas'); cv.width = W; cv.height = pad_ * 2 + L.length * lh + 40; const x = cv.getContext('2d'); x.fillStyle = '#fbfaf5'; x.fillRect(0, 0, W, cv.height); x.fillStyle = '#111'; x.textBaseline = 'top'; let y = pad_;
    for (const l of L) { if (Array.isArray(l)) { if (l[0] === 'big') { x.font = "400 58px 'Syne Mono', monospace"; x.textAlign = 'center'; x.fillText(l[1], W / 2, y - 6); y += lh * 2; x.textAlign = 'left'; } else { for (let i = 0; i < 70; i++) { const w = [2, 4, 2, 6, 3][i % 5]; x.fillRect(110 + i * 6.4, y, w, lh * 1.6); } y += lh * 2; } continue; } x.font = "400 26px 'Syne Mono', monospace"; x.globalAlpha = /\[/.test(l) ? .45 : 1; x.fillText(l, pad_, y); x.globalAlpha = 1; y += lh; }
    cv.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'disasterdiego-cv.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
    paper.classList.add('is-cut'); sound.shutter?.(); setTimeout(() => { paper.classList.remove('is-cut'); flow.to(0, true); }, 1100);
  };
  $('#tk-cut').addEventListener('click', cut);
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), k = clamp(Math.floor(flow.pos / 34), 0, L.length);
    if (k !== shown) { if (k > shown) { sound.tick?.(); jit = 1; } shown = k; $('#tk-n').textContent = pad(k); lines.forEach((l, i) => l.classList.toggle('is-in', i < k)); }
    jit = damp(jit, 0, 14, dt);
    // El papel sale por la ranura: lo impreso queda por encima de ella
    const h = lines[Math.min(lines.length - 1, Math.max(0, k - 1))], out = k ? h.offsetTop + h.offsetHeight + 26 : 12;
    paper.style.setProperty('--out', `${out}px`); paper.style.transform = `translate3d(${(reduced ? 0 : (Math.random() - .5) * jit * 1.6).toFixed(2)}px,0,0)`;
    pulse.v = vel;
  });
  return () => { stop(); clearTimeout(auto); flow.destroy(); };
}
