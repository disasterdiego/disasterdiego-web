// ABOUT · Disparo. El contacto es un disparador. Al pulsarlo: destello, obturador, y sale
// una polaroid revelándose, con el retrato y, a mano, lo que has visto en esta visita (la
// web lo va apuntando en la sesión) y la hora de Madrid. Se puede enviar por correo (abre
// tu programa de correo con el texto ya escrito) o guardar como imagen.
import { ticker, damp, clamp, reduced, isNarrow, loadImage } from '../../lib.js';
import { sound } from '../../sound.js';
import { shell } from './kit.js';
import { A, MAIL, SOCIALS, madrid, hoy, esc, pad } from './abo.js';

export function mountDisparo(root) {
  let seen = []; try { seen = JSON.parse(sessionStorage.getItem('dd-visto') || '[]'); } catch {}
  const list = [...new Set(seen.filter(Boolean))].filter(t => t !== 'Disparo — Lab').map(t => t.replace(' — Lab', '')).slice(-7);
  const { el, $ } = shell(root, 'disparo', {
    kicker: `Contacto · has visto ${pad(list.length)} páginas en esta visita`,
    hint: isNarrow() ? 'Pulsa el disparador' : 'Pulsa el disparador (o espacio): sale tu polaroid de la visita',
    html: `<div class="dp__cam"><button type="button" class="dp__btn" id="dp-btn" data-cursor-ui aria-label="Disparar"><i></i></button><p>Dispara para escribirme</p></div>
      <i class="dp__flash" id="dp-flash"></i>
      <figure class="dp__pol" id="dp-pol" hidden><div class="dp__img"><img src="../assets/home/clean.webp" alt="Retrato de Diego"></div><figcaption><b>Madrid · ${hoy()} · <span id="dp-t"></span></b><span>Has visto: ${esc(list.join(', ') || 'esta página')}</span></figcaption></figure>
      <p class="dp__act" id="dp-act" hidden><a id="dp-mail" data-cursor-ui>Enviármela por correo →</a><button type="button" id="dp-save" data-cursor-ui>Guardar imagen</button><button type="button" id="dp-again" data-cursor-ui>Otra</button></p>
      <ul class="dp__soc">${SOCIALS.map(s => `<li><a href="${s.href}" ${s.key === 'mail' ? '' : 'target="_blank" rel="noopener noreferrer"'} data-cursor-ui>${esc(s.label)}</a></li>`).join('')}</ul>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const pol = $('#dp-pol'), act = $('#dp-act'), flash = $('#dp-flash');
  let stamp = '';
  const shoot = () => {
    if (!pol.hidden && !pol.classList.contains('is-out')) return;
    stamp = madrid({ hour: '2-digit', minute: '2-digit' }); $('#dp-t').textContent = stamp;
    sound.shutter?.(); flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on');
    pol.hidden = false; pol.classList.remove('is-out', 'is-dev'); void pol.offsetWidth; pol.classList.add('is-out'); setTimeout(() => pol.classList.add('is-dev'), 500);
    setTimeout(() => { act.hidden = false; }, reduced ? 0 : 1500); el.classList.add('is-shot');
    const body = `Hola Diego,\n\nHe estado en tu web (${hoy()}, ${stamp} de Madrid) y he visto: ${list.join(', ') || 'la página de contacto'}.\n\n`;
    $('#dp-mail').href = `mailto:${MAIL}?subject=${encodeURIComponent('Hola desde tu web')}&body=${encodeURIComponent(body)}`;
  };
  $('#dp-btn').addEventListener('click', shoot);
  const onKey = e => { if (e.key === ' ' || e.key === 'Enter') { if (e.target.closest?.('a,button')) return; e.preventDefault(); shoot(); } };
  addEventListener('keydown', onKey);
  $('#dp-again').addEventListener('click', () => { pol.classList.remove('is-out', 'is-dev'); pol.hidden = true; act.hidden = true; el.classList.remove('is-shot'); });
  $('#dp-save').addEventListener('click', async () => {
    const W = 880, H = 1060, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#fbfaf5'; x.fillRect(0, 0, W, H);
    try { const im = await loadImage('../assets/home/clean.webp'), s = Math.max(780 / im.naturalWidth, 780 / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; x.save(); x.beginPath(); x.rect(50, 50, 780, 780); x.clip(); x.drawImage(im, 50 + (780 - w) / 2, 50 + (780 - h) * .3, w, h); x.restore(); } catch {}
    x.fillStyle = '#111'; x.font = "400 26px 'Syne Mono', monospace"; x.fillText(`MADRID · ${hoy()} · ${stamp}`, 50, 890);
    x.font = "400 20px 'Syne Mono', monospace"; x.globalAlpha = .65; let line = 'Has visto:', y = 930; for (const w of list.join(', ').split(' ')) { if (x.measureText(line + ' ' + w).width > 780) { x.fillText(line, 50, y); y += 28; line = w; } else line += ' ' + w; } x.fillText(line, 50, y);
    c.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'visita-disasterdiego.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
  });
  return () => { removeEventListener('keydown', onKey); };
}
