// Visor a pantalla completa, común a Design y Content.
// · Se abre en la pieza que has tocado: esa misma foto crece desde su sitio hasta su tamaño
//   (sin deformarse: un recorte que se abre) y la original se esconde mientras viaja.
// · Siempre el encuadre original de cada pieza, entera y lo más grande que cabe.
// · Orden: primero la que tocaste; a la derecha, el carrusel desde la primera.
// · Design añade la ficha del post (título, descripción, herramientas) y las miniaturas
//   de todo el carrusel para saltar a cualquiera.
// Se pasa con flechas, rueda, dedo o miniaturas; se cierra con ×, Esc, tocando fuera de la
// imagen, con el botón/gesto Atrás del navegador o deslizando hacia abajo (la pieza sigue al dedo).
import { opt, esc, reduced, isNarrow } from './lib.js';
import { tr } from './i18n.js';
import { setCursorLabel } from './main.js';

const isVideo = u => u.endsWith('.mp4') || u.includes('/video/upload/');
const thumbOf = (u, w) => (isVideo(u) ? u.replace(/\.mp4$/i, '.jpg') : opt(u, w));
const pad = n => String(n).padStart(2, '0');
const EASE = 'cubic-bezier(.2,.8,.2,1)';

let el = null;
// Navegación nativa: abrir el visor añade un paso al historial; Atrás lo cierra
let pushed = false, current = null;
const build = () => {
  addEventListener('popstate', () => { if (pushed) { pushed = false; current?.(true); } });
  el = document.createElement('div');
  el.className = 'lb';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.innerHTML = `
    <header class="lb__top"><p class="lb__name"><b></b><span></span></p><span class="lb__c"></span>
      <button type="button" class="lb__x" data-cursor-ui>×</button></header>
    <div class="lb__main">
      <aside class="lb__info"></aside>
      <div class="lb__track"></div>
      <button type="button" class="lb__arrow lb__arrow--l" data-cursor-ui>←</button>
      <button type="button" class="lb__arrow lb__arrow--r" data-cursor-ui>→</button>
    </div>
    <footer class="lb__bottom"><p class="lb__desc"></p><div class="lb__thumbs"></div><div class="lb__dots"></div></footer>`;
  document.body.append(el);
};

// open({ n, title, desc, items: [src], start, order, ratios, from, fromSrc, rot, sound,
//        thumbs, info: { tag, title, desc, tools }, next: { label, open() } })
export function openLightbox(o) {
  if (!el) build();
  const N = o.items.length;
  const start = o.start || 0;
  // Orden de paso: la tocada y luego el carrusel desde el principio, sin repetirla
  const order = o.order || [start, ...o.items.map((_, i) => i).filter(i => i !== start)];
  const track = el.querySelector('.lb__track'), dots = el.querySelector('.lb__dots'), c = el.querySelector('.lb__c');
  const thumbs = el.querySelector('.lb__thumbs'), info = el.querySelector('.lb__info');
  el.querySelector('.lb__x').setAttribute('aria-label', tr('Cerrar', 'Close'));
  el.querySelector('.lb__arrow--l').setAttribute('aria-label', tr('Anterior', 'Previous'));
  el.querySelector('.lb__arrow--r').setAttribute('aria-label', tr('Siguiente', 'Next'));
  el.querySelector('.lb__name b').textContent = o.n || '';
  el.querySelector('.lb__name span').textContent = o.title || '';
  el.querySelector('.lb__desc').textContent = o.info ? '' : (o.desc || '');
  el.classList.toggle('has-info', !!o.info);
  el.classList.toggle('has-thumbs', !!o.thumbs && N > 1);
  info.innerHTML = o.info ? `<p class="lb__tag">${esc(o.info.tag || '')}<span>${pad(N)} ${N === 1 ? tr('pieza', 'piece') : tr('piezas', 'pieces')}</span></p>
    <h2>${esc(o.info.title || o.title || '')}</h2><p class="lb__story">${esc(o.info.desc || '')}</p>
    <dl><dt>${tr('Herramientas', 'Tools')}</dt><dd>${o.info.tools?.length ? o.info.tools.map(esc).join(' · ') : `<em>${tr('[Por completar]', '[To be added]')}</em>`}</dd></dl>` : '';
  // Al pasar al siguiente, los vídeos que había dejan de descargarse (si no, siguen bajando
  // en segundo plano y, en servidores sin rangos, atascan la conexión al quinto vídeo)
  track.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
  track.innerHTML = order.map((idx, j) => {
    const src = o.items[idx];
    return `<figure class="lb__slide" data-j="${j}">${isVideo(src)
      ? `<video class="lb__m" src="${src}" ${o.sound ? 'controls' : 'muted'} crossorigin="anonymous" loop playsinline preload="metadata"></video>`
      : `<img class="lb__m" src="${j === 0 && o.fromSrc ? o.fromSrc : opt(src, 1800)}" data-hi="${opt(src, 1800)}" alt="" draggable="false">`}</figure>`;
  }).join('') + (o.next ? `<button type="button" class="lb__next" data-cursor-ui><small>${tr('Siguiente', 'Next')}</small><b>${esc(o.next.label)}</b><span>→</span></button>` : '');
  thumbs.innerHTML = o.thumbs && N > 1 ? o.items.map((src, i) => `<button type="button" class="lb__t" data-i="${i}" data-cursor-ui aria-label="${pad(i + 1)}"><img src="${thumbOf(src, 220)}" alt="" draggable="false" loading="lazy"><span>${pad(i + 1)}</span></button>`).join('') : '';
  dots.innerHTML = !o.thumbs && N > 1 ? o.items.map(() => '<i></i>').join('') : '';
  el.querySelector('.lb__arrow--l').hidden = el.querySelector('.lb__arrow--r').hidden = N < 2 && !o.next;

  // Cada pieza, entera y lo más grande posible dentro de su hueco
  const slides = [...track.querySelectorAll('.lb__slide')];
  const ratio = (m, j) => {
    if (m.tagName === 'IMG' && m.naturalWidth) return m.naturalWidth / m.naturalHeight;
    if (m.tagName === 'VIDEO' && m.videoWidth) return m.videoWidth / m.videoHeight;
    return o.ratios?.[order[j]] || null;
  };
  const fitOne = (s, j) => {
    const m = s.querySelector('.lb__m'), r = ratio(m, j);
    if (!r) return false;
    const cs = getComputedStyle(s), bw = s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), bh = s.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const w = Math.min(bw, bh * r);
    m.style.width = `${Math.floor(w)}px`; m.style.height = `${Math.floor(w / r)}px`;
    return true;
  };
  const fitAll = () => slides.forEach(fitOne);
  slides.forEach((s, j) => {
    const m = s.querySelector('.lb__m');
    m.addEventListener(m.tagName === 'IMG' ? 'load' : 'loadedmetadata', () => fitOne(s, j));
  });

  el.hidden = false;
  document.body.classList.add('lb-open');
  if (!pushed) { try { history.pushState({ lb: 1 }, '', location.href); pushed = true; } catch {} }
  fitAll();
  const W = () => Math.max(1, track.clientWidth);
  track.scrollLeft = 0;
  const vids = [...track.querySelectorAll('video')];
  const thumbEls = [...thumbs.children];
  let curJ = 0;
  const sync = () => {
    const j = Math.round(track.scrollLeft / W());
    curJ = j;
    const idx = order[j];
    c.textContent = j < N ? `${pad(idx + 1)}/${pad(N)}` : '→';
    [...dots.children].forEach((d, i) => d.classList.toggle('is-on', i === idx));
    thumbEls.forEach((t, i) => t.classList.toggle('is-on', i === idx));
    const on = thumbEls[idx];
    if (on && thumbs.scrollWidth > thumbs.clientWidth) thumbs.scrollTo({ left: on.offsetLeft - thumbs.clientWidth / 2 + on.offsetWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
    slides.forEach((s, k) => { const v = s.querySelector('video'); if (v) { if (k === j) v.play().catch(() => {}); else v.pause(); } });
  };
  sync();
  const goJ = (j, now) => track.scrollTo({ left: j * W(), behavior: now || reduced ? 'auto' : 'smooth' });
  const step = d => goJ(Math.round(track.scrollLeft / W()) + d);

  let open = true, sy = null, src = o.from || null;
  if (src) src.style.visibility = 'hidden';
  const restoreSrc = () => { if (src) src.style.visibility = ''; };
  // La pieza viaja entre su sitio en la página (rect, con su recorte) y su sitio en el visor
  const flip = (m, r, back) => {
    const last = m.getBoundingClientRect();
    if (!r || !r.width || !last.width) return null;
    const k = Math.max(r.width / last.width, r.height / last.height);
    const dx = r.left + r.width / 2 - (last.left + last.width / 2), dy = r.top + r.height / 2 - (last.top + last.height / 2);
    const ix = Math.max(0, (last.width - r.width / k) / 2), iy = Math.max(0, (last.height - r.height / k) / 2);
    const rad = (o.radius ?? 10) / k;
    const a = { transform: `translate(${dx}px,${dy}px) rotate(${o.rot || 0}deg) scale(${k})`, clipPath: `inset(${iy}px ${ix}px round ${rad}px)` };
    const b = { transform: 'none', clipPath: 'inset(0px 0px round 6px)' };
    return m.animate(back ? [b, a] : [a, b], { duration: back ? 520 : 760, easing: back ? 'cubic-bezier(.4,0,.2,1)' : EASE, fill: back ? 'forwards' : 'none' });
  };
  const chrome = () => el.querySelectorAll('.lb__top, .lb__bottom, .lb__arrow, .lb__info');
  // fromHistory: ya se ha retrocedido (Atrás); ext: cierre desde fuera (cambio de página), sin tocar el historial
  const close = (fromHistory, ext) => {
    if (!open) return;
    open = false;
    current = null;
    if (!fromHistory && pushed) { pushed = false; if (!ext) history.back(); }
    document.body.classList.remove('lb-open');
    setCursorLabel('');
    off();
    const done = () => { el.hidden = true; vids.forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); }); track.innerHTML = ''; thumbs.innerHTML = ''; restoreSrc(); };
    const m = slides[curJ]?.querySelector('.lb__m');
    const r = curJ === 0 && src?.isConnected && src.getBoundingClientRect();
    if (reduced) { done(); return; }
    chrome().forEach(x => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }));
    el.animate([{ backgroundColor: getComputedStyle(el).backgroundColor }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: 480, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
      el.getAnimations().forEach(a => a.cancel());
      chrome().forEach(x => x.getAnimations().forEach(a => a.cancel()));
      m?.getAnimations().forEach(a => a.cancel());
      done();
    };
    if (m && r && r.width) { const a = flip(m, r, true); if (a) a.onfinish = () => restoreSrc(); }
    else if (m) { restoreSrc(); m.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 320, easing: EASE, fill: 'forwards' }); }
  };
  const onClick = e => {
    const t = e.target.closest('.lb__t');
    if (t) { const j = order.indexOf(+t.dataset.i); if (j >= 0) goJ(j); return; }
    if (e.target.closest('.lb__x')) close();
    else if (e.target.closest('.lb__arrow--l')) step(-1);
    else if (e.target.closest('.lb__arrow--r')) step(1);
    else if (e.target.closest('.lb__next')) { const nx = o.next; open = false; current = null; off(); restoreSrc(); nx.open(); }
    else if (outside(e.target) && performance.now() - swiped > 350) close();
  };
  // Fuera = todo lo que no es la pieza, la ficha, los botones ni las miniaturas
  const outside = t => !t.closest('.lb__m, .lb__info, .lb__name, .lb__c, .lb__desc, .lb__thumbs, .lb__dots, button, a, video');
  const onOver = e => setCursorLabel(open && outside(e.target) ? tr('Cerrar', 'Close') : '');
  const onKey = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); };
  let sx = 0, st = 0, vert = null, swiped = 0;
  const onStart = e => { if (e.touches.length !== 1 || e.target.closest('.lb__thumbs, .lb__info')) { sy = null; return; } sy = e.touches[0].clientY; sx = e.touches[0].clientX; st = performance.now(); vert = null; };
  const onMove = e => {
    if (sy === null) return;
    const dy = e.touches[0].clientY - sy, dx = e.touches[0].clientX - sx;
    if (vert === null && Math.hypot(dx, dy) > 10) vert = Math.abs(dy) > Math.abs(dx) * 1.2 && dy > 0;
    if (!vert) return;
    const d = Math.max(0, dy);
    track.style.transition = 'none';
    track.style.transform = `translate(${dx * .35}px, ${d}px) scale(${1 - Math.min(d, 400) / 1600})`;
    el.style.setProperty('--lbf', String(1 - Math.min(1, d / 420)));
  };
  const onEnd = e => {
    if (sy === null) return;
    const dy = (e.changedTouches[0]?.clientY ?? 0) - sy, v = dy / Math.max(1, performance.now() - st);
    const was = vert; sy = null; vert = null;
    if (!was) return;
    swiped = performance.now();
    el.style.removeProperty('--lbf');
    if (dy > 110 || v > .6) { track.style.transition = ''; track.style.transform = ''; close(); return; }
    track.style.transition = 'transform .38s cubic-bezier(.2,.8,.2,1)';
    track.style.transform = '';
    setTimeout(() => { track.style.transition = ''; }, 400);
  };
  let wl = 0;
  const onWheel = e => {
    if (e.target.closest('.lb__thumbs')) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); const now = performance.now(); if (now > wl && Math.abs(e.deltaY) > 12) { wl = now + 550; step(Math.sign(e.deltaY)); } }
  };
  const onResize = () => { fitAll(); goJ(curJ, true); };
  track.addEventListener('scroll', sync, { passive: true });
  el.addEventListener('click', onClick);
  el.addEventListener('pointerover', onOver);
  addEventListener('keydown', onKey);
  addEventListener('resize', onResize, { passive: true });
  el.addEventListener('touchstart', onStart, { passive: true });
  el.addEventListener('touchmove', onMove, { passive: true });
  el.addEventListener('touchend', onEnd);
  el.addEventListener('wheel', onWheel, { passive: false });
  function off() {
    track.removeEventListener('scroll', sync);
    el.removeEventListener('click', onClick);
    el.removeEventListener('pointerover', onOver);
    removeEventListener('keydown', onKey);
    removeEventListener('resize', onResize);
    el.removeEventListener('touchstart', onStart);
    el.removeEventListener('touchmove', onMove);
    el.removeEventListener('touchend', onEnd);
    el.removeEventListener('wheel', onWheel);
  }

  // Apertura: el fondo entra y la pieza tocada crece desde su sitio, ya entera
  const first = slides[0]?.querySelector('.lb__m');
  const hiRes = () => track.querySelectorAll('img[data-hi]').forEach(im => { if (im.src !== im.dataset.hi) { const pre = new Image(); pre.onload = () => { im.src = im.dataset.hi; }; pre.src = im.dataset.hi; } });
  if (reduced) { current = close; hiRes(); return { close }; }
  const bg = getComputedStyle(el).backgroundColor;
  el.animate([{ backgroundColor: 'rgba(0,0,0,0)' }, { backgroundColor: bg }], { duration: 460, easing: 'ease-out' });
  chrome().forEach(x => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 480, delay: 260, fill: 'backwards', easing: 'ease-out' }));
  current = close;
  const r0 = src?.getBoundingClientRect();
  const fly = () => {
    fitOne(slides[0], 0);
    const a = first && r0 ? flip(first, r0, false) : null;
    if (!a) { restoreSrc(); first?.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: EASE }); hiRes(); return; }
    a.onfinish = hiRes;
  };
  // Hasta saber la proporción no se puede calcular el viaje: se espera a la primera imagen
  if (first && !ratio(first, 0)) {
    first.style.opacity = '0';
    let waited = false;
    const go = () => { if (waited) return; waited = true; first.style.opacity = ''; fly(); };
    first.addEventListener(first.tagName === 'IMG' ? 'load' : 'loadedmetadata', go, { once: true });
    setTimeout(go, 900);
  } else fly();
  return { close };
}

// Cierra el visor si está abierto (al cambiar de página)
export function closeLightbox() {
  if (el && !el.hidden && current) current(false, true);
}
