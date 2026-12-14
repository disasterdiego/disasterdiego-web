// HOME: tu busto en mármol (cromo de noche) tras un cristal esmerilado: en reposo solo se intuye la
// silueta; por donde pasa el ratón, el líquido levanta el grabado y lo enfoca (js/relief.js).
// A la izquierda las secciones; al pasar por una, su adelanto.
import { WORLDS, PROJECTS, DESIGN, CONTENT, ABOUT } from '../data.js';
import { opt, esc, isNarrow, finePointer } from '../lib.js';
import { mountRelief } from '../relief.js';
import { tr, L } from '../i18n.js';
import { fitLogo } from '../logofit.js';

const isVideo = u => u.endsWith('.mp4') || u.includes('/video/upload/');
const poster = (u, w = 420) => (isVideo(u) ? u.replace(/\.mp4$/i, '.jpg') : opt(u, w));
const COUNT = { advertising: PROJECTS.advertising.length, design: DESIGN.length, content: CONTENT.length };
const pad = n => String(n).padStart(2, '0');

// Cada sección tiene su propio adelanto, para que se sientan mundos distintos
const PEEK = {
  advertising: () => {
    const row = PROJECTS.advertising.map(p => `<a href="#/p/${p.id}" data-cursor-ui><span><img src="${opt(p.cover, 360)}" alt="" loading="lazy"></span><small>${esc(p.title)}</small></a>`).join('');
    return `<p class="peek__k">${tr('Wall infinito de campañas', 'Endless wall of campaigns')}</p><div class="peek__belt"><div>${row}${row}</div></div>`;
  },
  // Design (ronda 16d): pocas fotos, pequeñas, en una cinta lenta que entra y sale fundida
  // 14/12/2026: cada cinta va hacia un lado (alternas) y en bucle: sus fotos se repiten las veces
  // justas para que el panel siempre esté lleno, y la animación avanza exactamente una tanda
  design: () => `<p class="peek__k">${tr('Carruseles completos, en un túnel', 'Full carousels, in a tunnel')}</p>${DESIGN.slice(0, 3).map((d, i) => {
    const pics = d.slides.slice(0, 6), n = Math.max(2, Math.ceil(420 / (pics.length * 56)) + 1);
    const s = pics.map(src => `<span><img src="${poster(src, 140)}" alt="" decoding="async"></span>`).join('');
    return `<div class="peek__reel is-soft is-loop${i % 2 ? ' is-rev' : ''}" style="--n:${n};--t:${pics.length * 3.4}s"><b>${pad(i + 1)} ${esc(L(d, 'title'))}</b><div><div>${s.repeat(n)}</div></div></div>`;
  }).join('')}`,
  content: () => {
    // Pared de reels: tres columnas que suben a distinto ritmo
    const col = (k) => { const l = CONTENT.filter((_, i) => i % 3 === k).map(c => `<span><img src="${poster(c.src, 200)}" alt="" loading="lazy"><small>${esc(L(c, 'title'))}</small></span>`).join(''); return `<div style="--d:${14 + k * 5}s"${k === 1 ? ' class="is-rev"' : ''}><div>${l}${l}</div></div>`; };
    return `<p class="peek__k">${tr('Reels, uno a uno, con likes y comentarios', 'Reels, one by one, with likes and comments')}</p><div class="peek__wall">${col(0)}${col(1)}${col(2)}</div>`;
  },
  about: () => `<p class="peek__k">${tr('Quién está detrás de la lente', 'Who is behind the lens')}</p><p class="peek__bio">${esc(L(ABOUT, 'short'))}</p><ul class="peek__logos">${ABOUT.brands.map(b => `<li>${ABOUT.logos[b] ? `<img src="${ABOUT.logos[b]}" alt="${esc(b)}" loading="lazy">` : `<span>${esc(b)}</span>`}</li>`).join('')}</ul><p class="peek__now">${tr('Ahora', 'Now')} — ${esc(L(ABOUT.now, 'where'))}</p>`,
};

export function mountHome(root) {
  root.innerHTML = `
    <div class="hz" id="hz">
      <div class="rl" id="rl" role="img" aria-label="${tr('Diego en escultura de escayola; al pasar el ratón, su foto a color', 'Diego as a plaster sculpture; hover to reveal his colour photo')}"></div>
    </div>
    <h1 class="sr">disasterdiego</h1>
    <nav class="home__side" aria-label="${tr('Secciones', 'Sections')}">${WORLDS.map((w, i) => `<a href="#/${w.id}" data-world="${w.id}" data-cursor-ui><i>${pad(i + 1)}</i><span>${w.label}</span></a>`).join('')}</nav>
    <aside class="peek" id="peek" aria-hidden="true"></aside>`;

  const $ = s => root.querySelector(s);
  const peek = $('#peek');
  // El adelanto cuelga del menú de arriba
  const links = [...document.querySelectorAll('#nav-links [data-world]'), ...root.querySelectorAll('.home__side [data-world]')];

  // Adelanto a la derecha: se queda abierto al pasar del pilar al panel
  let shown = null, closeT = 0;
  const open = id => {
    clearTimeout(closeT);
    if (id !== shown) {
      shown = id;
      // Cada adelanto se construye una sola vez: al volver a él, sus fotos ya están decodificadas
      peek.className = `peek peek--${id}`;
      peek.replaceChildren(built(id));
    }
    peek.classList.add('is-in');
    links.forEach(a => a.classList.toggle('is-peek', a.dataset.world === id));
  };
  const cache = {};
  const built = id => {
    if (cache[id]) return cache[id];
    const f = document.createElement('div');
    f.className = 'peek__in';
    f.innerHTML = `<header><b class="display">${esc(WORLDS.find(w => w.id === id).label)}</b><span>${COUNT[id] ? `${COUNT[id]} ${tr('proyectos', 'projects')}` : '—'}</span></header>${PEEK[id]()}`;
    // Ronda 18: cada pieza entra por separado, con un pequeño desfase (--i)
    [...f.children].forEach((c, i) => c.style.setProperty('--i', i));
    f.querySelectorAll('.peek__wall > div, .peek__logos > li').forEach((c, i) => c.style.setProperty('--i', 2 + i * .6));
    // Logos del adelanto de About: pequeños y con el mismo peso visual (los alargados, más bajos)
    f.querySelectorAll('.peek__logos img').forEach(im => fitLogo(im, { area: 197, min: 6, max: 16 }));
    return (cache[id] = f);
  };
  // Con el navegador libre, se preparan todos (y se decodifican sus fotos) antes del primer hover
  const idle = window.requestIdleCallback || (fn => setTimeout(fn, 600));
  const prep = idle(() => { if (isNarrow()) return; for (const w of WORLDS) built(w.id).querySelectorAll('img').forEach(im => { im.loading = 'eager'; im.decode?.().catch(() => {}); }); });
  const close = () => {
    closeT = setTimeout(() => {
      peek.classList.remove('is-in');
      links.forEach(a => a.classList.remove('is-peek'));
      shown = null;
    }, 260);
  };
  const onOver = e => { if (e.pointerType === 'mouse' && !isNarrow()) open(e.currentTarget.dataset.world); };
  links.forEach(a => { a.addEventListener('pointerenter', onOver); a.addEventListener('pointerleave', close); });
  peek.addEventListener('pointerenter', () => clearTimeout(closeT));
  peek.addEventListener('pointerleave', close);

  const offPortrait = mountRelief($('#rl'));
  // Mini guía abajo en el centro, como en el resto de secciones
  root.insertAdjacentHTML('beforeend', `<div class="dguide dguide--home" aria-hidden="true"><span class="dguide__g is-xy"><i><b></b></i><small>${finePointer ? tr('Pasa el ratón para revelarlo', 'Move the cursor to reveal it') : tr('Arrastra el dedo para revelarlo', 'Drag your finger to reveal it')}</small></span></div>`);
  const guideEl = root.querySelector('.dguide--home');
  let moved = 0;
  const onUse = () => { if (++moved > 25) { guideEl.classList.add('is-used'); removeEventListener('pointermove', onUse); } };
  addEventListener('pointermove', onUse, { passive: true });
  const unlink = () => links.forEach(a => { a.removeEventListener('pointerenter', onOver); a.removeEventListener('pointerleave', close); a.classList.remove('is-peek'); });
  return () => { offPortrait(); clearTimeout(closeT); unlink(); removeEventListener('pointermove', onUse); };
}
