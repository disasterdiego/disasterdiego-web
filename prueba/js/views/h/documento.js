// ABOUT · Documento. La ficha de Diego como un carné fotocopiado. Las marcas con las que
// ha trabajado son sellos de caucho: cada golpe de rueda (o toque) estampa el siguiente,
// con su tinta irregular. La tarjeta se voltea; detrás están la bio y el contacto.
import { ticker, damp, clamp, reduced, isNarrow } from '../../lib.js';
import { sound } from '../../sound.js';
import { shell } from './kit.js';
import { A, BRANDS, SOCIALS, madrid, hoy, esc, pad } from './abo.js';

export function mountDocumento(root) {
  let seed = 4; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pos = BRANDS.map((_, i) => ({ x: 8 + (i % 3) * 31 + rnd() * 9, y: 10 + Math.floor(i / 3) * 29 + rnd() * 9, r: (rnd() - .5) * 26, c: i % 3 === 1 ? 'b' : 'r' }));
  const { el, $ } = shell(root, 'documento', {
    kicker: `Carné · sellos <b id="dc-n">00</b> / ${pad(BRANDS.length)}`,
    hint: isNarrow() ? 'Toca «Sellar» · toca el carné para darle la vuelta' : 'Rueda o espacio: estampa el siguiente sello · clic en el carné: le da la vuelta',
    html: `<div class="idc__stage"><div class="idc__card" id="dc-card">
        <section class="idc__f idc__f--a"><header><b>Disasterdiego</b><span>Documento de identidad creativa</span></header>
          <figure><img src="../assets/home/top.webp" alt="Retrato de Diego"></figure>
          <dl><div><dt>Nombre</dt><dd>Diego</dd></div><div><dt>Oficio</dt><dd>Director de arte</dd></div><div><dt>Lugar</dt><dd>Madrid</dd></div><div><dt>Expedido</dt><dd id="dc-d">${hoy()}</dd></div></dl>
          <p class="idc__mrz">DISASTERDIEGO&lt;&lt;ART&lt;DIRECTION&lt;&lt;DESIGN&lt;&lt;CONTENT&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;<br>MAD&lt;&lt;${hoy().replace(/\//g, '')}&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;</p>
          <div class="idc__stamps" id="dc-stamps">${BRANDS.map((b, i) => `<i class="idc__st idc__st--${pos[i].c}" style="left:${pos[i].x}%;top:${pos[i].y}%;--r:${pos[i].r.toFixed(1)}deg">${esc(b)}</i>`).join('')}</div></section>
        <section class="idc__f idc__f--b"><p class="idc__k">Observaciones</p><p class="idc__bio">${esc(A.bio)}</p><p class="idc__k">Contacto</p><ul>${SOCIALS.map(s => `<li><a href="${s.href}" ${s.key === 'mail' ? '' : 'target="_blank" rel="noopener noreferrer"'} data-cursor-ui>${esc(s.label)} →</a></li>`).join('')}</ul><p class="idc__k">Premios</p><p class="idc__todo">${A.awards.map(a => `${esc(a.when)} ${esc(a.what)}`).join(' · ')} — por rellenar</p></section>
      </div></div><button type="button" class="idc__btn" id="dc-btn" data-cursor-ui>Sellar</button>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const card = $('#dc-card'), st = [...el.querySelectorAll('.idc__st')];
  let n = 0, flip = 0, ft = 0, mx = 0, my = 0, kick = 0;
  const stamp = () => { if (ft > .5) { ft = 0; return; } if (n >= st.length) { st.forEach(s => s.classList.remove('is-on')); n = 0; $('#dc-n').textContent = '00'; return; } st[n++].classList.add('is-on'); $('#dc-n').textContent = pad(n); kick = 1; sound.shutter?.(); $('#dc-btn').textContent = n >= st.length ? 'Limpiar' : 'Sellar'; };
  $('#dc-btn').addEventListener('click', stamp);
  let acc = 0; const onWheel = e => { e.preventDefault(); acc += Math.abs(e.deltaY); if (acc > 90) { acc = 0; stamp(); } };
  el.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => { if (e.key === ' ') { e.preventDefault(); stamp(); } else if (e.key === 'Enter' || e.key === 'f') ft = ft ? 0 : 1; };
  addEventListener('keydown', onKey);
  card.addEventListener('click', e => { if (!e.target.closest('a')) ft = ft ? 0 : 1; });
  const mv = e => { const b = el.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - .5; my = (e.clientY - b.top) / b.height - .5; };
  addEventListener('pointermove', mv, { passive: true });
  let tx = 0, ty = 0; const auto = setTimeout(() => { if (!n) { stamp(); setTimeout(stamp, 420); } }, reduced ? 0 : 900);
  const stop = ticker.add(dt => { flip = damp(flip, ft, 6, dt); tx = damp(tx, mx, 5, dt); ty = damp(ty, my, 5, dt); kick = damp(kick, 0, 9, dt); card.style.transform = `rotateX(${(-ty * 10 + 4).toFixed(2)}deg) rotateY(${(tx * 14 + flip * 180).toFixed(2)}deg) translateZ(${(-kick * 26).toFixed(1)}px)`; });
  return () => { stop(); clearTimeout(auto); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey); removeEventListener('pointermove', mv); };
}
