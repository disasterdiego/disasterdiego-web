// HOJA DE CONTACTOS: todas las piezas de un proyecto de un vistazo, como la hoja de un
// carrete. La que tenías delante va rodeada con lápiz rojo; tocar una te lleva a ella.
import { tr } from './i18n.js';
import { opt, esc } from './lib.js';

const ytId = u => u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|vi\/)([\w-]{11})/)?.[1];
const pad = n => String(n).padStart(2, '0');

// Miniatura de un medio de la página, sin cargar nada pesado
function thumbOf(m) {
  const yt = m.querySelector('[data-play]')?.dataset.play || m.querySelector('[data-yt]')?.dataset.yt || ytId(m.querySelector('.m__poster, .m__play img')?.src || '');
  if (yt) return { src: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, kind: 'Vídeo' };
  const cover = m.querySelector('.m__poster2');
  if (cover) return { src: cover.src.replace(/w_\d+/, 'w_520'), kind: 'Vídeo' };
  const v = m.querySelector(':scope > video');
  if (v) { const u = v.dataset.src || v.currentSrc || v.src || ''; return { src: u.includes('/video/upload/') ? u.replace('/video/upload/', '/video/upload/c_limit,w_520,so_1/').replace(/\.mp4$/i, '.jpg') : '', kind: 'Vídeo' }; }
  const img = m.querySelector(':scope > img:not(.m__poster2)');
  if (img) { const u = img.currentSrc || img.src; return { src: u.includes('res.cloudinary.com') ? u.replace(/w_\d+/, 'w_520') : opt(u, 520), kind: /\.gif/i.test(u) ? 'Gif' : 'Imagen' }; }
  return { src: '', kind: 'Interactivo' };
}

let el = null;
export function openContacts({ title, medias, current = 0, onPick }) {
  if (el) return;
  el = document.createElement('div');
  el.className = 'cs';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', tr('Hoja de contactos', 'Contact sheet'));
  el.innerHTML = `
    <header class="cs__top"><p><b>${tr('Hoja de contactos', 'Contact sheet')}</b><span>${esc(title)}</span><span>${pad(medias.length)} ${tr('piezas', 'pieces')}</span></p>
      <button type="button" class="cs__x" data-cursor-ui aria-label="${tr('Cerrar', 'Close')}">× ${tr('Cerrar', 'Close')}</button></header>
    <div class="cs__grid" data-own-scroll>${medias.map((m, i) => { const t = thumbOf(m); return `
      <button type="button" class="cs__f${i === current ? ' is-current' : ''}" data-i="${i}" style="--i:${i}" data-cursor-ui>
        <span class="cs__img">${t.src ? `<img src="${t.src}" alt="" loading="lazy" onerror="this.remove()">` : ''}<em>${t.kind}</em></span>
        <span class="cs__n">${pad(i + 1)}<i>${t.kind === 'Vídeo' ? '▶' : ''}</i></span>
        ${i === current ? '<svg class="cs__mark" viewBox="0 0 200 140" preserveAspectRatio="none" aria-hidden="true"><path d="M18 74C10 34 62 8 108 9c48 1 82 22 80 62-2 38-44 60-92 59-44-1-84-16-80-64 3-30 38-52 86-50"/></svg>' : ''}
      </button>`; }).join('')}</div>`;
  document.body.append(el);
  document.body.classList.add('cs-open');
  requestAnimationFrame(() => el?.classList.add('is-in'));
  const close = pick => {
    if (!el) return;
    const node = el; el = null;
    removeEventListener('keydown', onKey, true);
    document.body.classList.remove('cs-open');
    node.classList.remove('is-in'); node.classList.add('is-out');
    setTimeout(() => node.remove(), 380);
    if (pick != null) onPick?.(medias[pick]);
  };
  const onKey = e => { if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') { e.stopPropagation(); e.preventDefault(); close(); } };
  addEventListener('keydown', onKey, true);
  el.addEventListener('click', e => {
    const f = e.target.closest('.cs__f');
    if (f) { close(+f.dataset.i); return; }
    if (e.target.closest('.cs__x') || !e.target.closest('.cs__grid, .cs__top')) close();
  });
  el.querySelector('.is-current')?.scrollIntoView({ block: 'center' });
}
