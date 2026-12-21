// DESIGN: dos formas de ver los posts (Órbita se fue en la ronda 9).
// · Arco: las portadas en un arco 3D en forma de S que no se acaba nunca. El proyecto del
//   centro abre su post en vertical: ↕ pasa sus fotos, ↔ pasa de proyecto.
// · Túnel (prueba): todas las fotos sueltas flotando en un túnel; se avanza con la rueda,
//   el pellizco del trackpad o arrastrando, y el ratón gira la cámara.
// Tocar una foto abre el carrusel a pantalla completa en ESA foto; a la derecha sigue el
// carrusel desde la primera. Cada foto conserva su encuadre original (sin recortes).
import { DESIGN } from '../data.js';
import { setBarSlot } from '../main.js';
import { createIndex } from '../index-list.js';
import { openLightbox, closeLightbox } from '../lightbox.js';
import { mountTunnel } from './tunnel.js';
import { tr, L } from '../i18n.js';
import { vicon, playIcon } from '../vicons.js';
import { ticker, damp, clamp, mod, wrap, opt, bindDrag, isNarrow, finePointer } from '../lib.js';
import { edgeAmt, edgeFwd, quadCSS, persp } from '../warp.js';

const isVideo = u => u.endsWith('.mp4') || u.includes('/video/upload/');
export const thumb = (u, w = 520) => (isVideo(u) ? u.replace(/\.mp4$/i, '.jpg') : opt(u, w));
const pad = n => String(n).padStart(2, '0');
const N = DESIGN.length;

// El carrusel se abre en la foto tocada (k); al final, el siguiente proyecto
export function openProject(i, from = null, k = 0, rot = 0) {
  const d = DESIGN[i], j = (i + 1) % N;
  const im = from?.tagName === 'IMG' ? from : from?.querySelector?.('img');
  const box = im?.closest('.ar__s, .tn__i') || im || from;
  openLightbox({
    n: pad(i + 1), title: L(d, 'title'), items: d.slides, start: k, from: box, rot,
    fromSrc: im && !isVideo(d.slides[k]) ? (im.currentSrc || im.src) : undefined,
    thumbs: true,
    info: { tag: L(d, 'tag'), title: L(d, 'title'), desc: L(d, 'desc'), tools: d.tools },
    next: { label: `${pad(j + 1)} ${L(DESIGN[j], 'title')}`, open: () => openProject(j, null) },
  });
}

export function mountDesign(root) {
  // 21/12/2026: se empieza en Arco (antes Túnel). Clave nueva para que no pese lo elegido antes
  let mode = 'arco';
  try { const m = sessionStorage.getItem('dd-design4'); if (['arco', 'tunel'].includes(m)) mode = m; } catch {}
  root.innerHTML = '<div class="dstage" id="dstage"></div>';
  const slot = setBarSlot(`
    <div class="switch" role="group" aria-label="${tr('Vista', 'View')}">
      <button type="button" data-mode="tunel" data-cursor-ui>${vicon('tunel')}${tr('Túnel', 'Tunnel')}</button>
      <button type="button" data-mode="arco" data-cursor-ui>${vicon('arco')}${tr('Arco', 'Arc')}</button>
    </div>`);
  const stage = root.querySelector('#dstage');
  const buttons = [...slot.querySelectorAll('[data-mode]')];
  // Un solo índice para las dos vistas, siempre en el mismo sitio (centro derecha)
  let off = null, api = null;
  // Arriba a la izquierda, la ficha del post; el índice, en el mismo sitio que en todas las
  // secciones (centro izquierda). Pasar el ratón por un nombre lleva al proyecto al instante
  const col = document.createElement('div');
  col.className = 'dcol';
  root.append(col);
  // 14/12/2026: menú simplificado, solo el nombre (fuera la categoría a la derecha)
  const index = createIndex(root, DESIGN.map(d => ({ title: L(d, 'title') })), {
    onEnter: i => api?.go(i),
    onPick: i => api?.go(i),
  });
  let shown = false;
  const show = m => {
    mode = m;
    try { sessionStorage.setItem('dd-design4', m); } catch {}
    buttons.forEach(b => { b.classList.toggle('is-active', b.dataset.mode === m); b.setAttribute('aria-pressed', b.dataset.mode === m); });
    playIcon(buttons.find(b => b.dataset.mode === m), shown ? 0 : 650);
    shown = true;
    off?.();
    closeLightbox();
    stage.innerHTML = '';
    root.classList.toggle('is-tunel', m === 'tunel');
    root.dataset.mode = m;
    api = m === 'tunel' ? mountTunnel(stage, { open: openProject, index }) : mountArco(stage, index, col);
    off = api.off;
  };
  buttons.forEach(b => b.addEventListener('click', () => { if (b.dataset.mode !== mode) show(b.dataset.mode); }));
  show(mode);
  return () => { off?.(); closeLightbox(); };
}

// Mini guía: una tarjeta con un punto que se mueve en el sentido del gesto
const guide = () => `<div class="dguide" aria-hidden="true">
  <span class="dguide__g is-y"><i><b></b></i><small>${tr('Proyectos', 'Projects')}</small></span>
  <span class="dguide__g is-x"><i><b></b></i><small>${tr('Fotos', 'Photos')}</small></span>
</div>`;

function mountArco(host, index, col) {
  host.insertAdjacentHTML('beforeend', `<div class="ar" id="ar" data-gesture="xy">
      <div class="ar__stage">${DESIGN.map((d, i) => `
        <div class="ar__p" data-i="${i}">${d.slides.map((src, k) => `<button type="button" class="ar__s" data-k="${k}"><img src="${thumb(src, k ? 620 : 860)}" data-k="${k}" alt="" draggable="false">${isVideo(src) ? `<video class="ar__v" data-src="${src}" muted loop playsinline preload="none" aria-hidden="true"></video>` : ''}</button>`).join('')}</div>`).join('')}
      </div>
      <div class="ar__dots" id="ar-dots" aria-hidden="true"></div>
      <div class="ar__info" aria-live="polite">
        <p class="ar__pills"><span class="ar__pill" id="ar-n"></span><span class="ar__pill" id="ar-tag"></span><span class="ar__pill" id="ar-k"></span></p>
        <h2 id="ar-t"></h2><p class="ar__d" id="ar-d"></p><p class="ar__tools" id="ar-tools"></p>
      </div>
      ${guide()}
    </div>`);
  const ar = host.querySelector('#ar'), $ = s => col.querySelector(s) || host.querySelector(s);
  // Cada foto ocupa su encuadre original dentro del hueco 4:5 (nunca se recorta)
  ar.querySelectorAll('.ar__s img').forEach(im => {
    const fit = () => {
      const r = im.naturalWidth / im.naturalHeight, s = im.parentElement;
      if (!r) return;
      const w = r > .8 ? 100 : (r / .8) * 100, h = r > .8 ? (.8 / r) * 100 : 100;
      s.style.setProperty('--fw', `${w}%`); s.style.setProperty('--fh', `${h}%`);
      s.style.setProperty('--fl', `${(100 - w) / 2}%`); s.style.setProperty('--ft', `${(100 - h) / 2}%`);
      s.classList.add('is-fit');
    };
    if (im.complete && im.naturalWidth) fit(); else im.addEventListener('load', fit, { once: true });
  });
  // Ronda 17: el texto del proyecto va a la derecha, a la altura del índice de la izquierda
  // Los vídeos (antes solo su fotograma) se reproducen cuando están a la vista: las fotos
  // del proyecto centrado y la portada de sus vecinos. El resto, en pausa; se cargan al salir
  const vids = [...ar.querySelectorAll('.ar__v')].map(v => ({ v, s: v.parentElement, o: +v.closest('.ar__p').dataset.i }));
  vids.forEach(({ v, s }) => v.addEventListener('playing', () => s.classList.add('is-vid'), { once: true }));
  const playT = setInterval(() => {
    for (const x of vids) {
      const on = x.s.parentElement.style.visibility !== 'hidden' && +x.s.style.opacity > .3 && Math.abs(wrap(x.o - p, N)) < 1.6;
      if (on) { if (x.v.dataset.src) { x.v.src = x.v.dataset.src; delete x.v.dataset.src; } if (x.v.paused) x.v.play().catch(() => {}); }
      else if (!x.v.paused) x.v.pause();
    }
  }, 200);
  const infoEl = ar.querySelector('.ar__info');
  if (isNarrow()) col.prepend(infoEl); else infoEl.classList.add('is-right');
  const ps = [...ar.querySelectorAll('.ar__p')].map((el, i) => ({ el, i, ss: [...el.children], open: 0, v: 0, tv: 0 }));
  // Ronda 13: sin perspectiva de CSS. Cada proyecto se proyecta aquí (cámara de 1600 px, origen
  // a media altura) y lleva sus cuatro esquinas a pantalla con una matrix3d; al pasar rápido, las
  // esquinas se estiran con la fórmula de toda la web. Todo en la GPU, sin filtros.
  const stageEl = ar.querySelector('.ar__stage');
  let box = [];
  const measure = () => { box = ps.map(o => [o.el.offsetLeft, o.el.offsetTop, o.el.offsetWidth, o.el.offsetHeight]); };
  ps.forEach(o => { o.el.style.transformOrigin = '0 0'; });
  const roA = new ResizeObserver(measure);
  roA.observe(stageEl); ps.forEach(o => roA.observe(o.el));
  let spd = 0;
  let p = 0, tp = 0, cur = -1, mx = 0, my = 0, tmx = 0, tmy = 0, settle = 0;
  const go = i => { tp += wrap(i - mod(tp, N), N); };
  // La guía se va sola en cuanto se usa el gesto (en escritorio se queda, más tenue)
  const used = () => ar.classList.add('is-used');

  const dots = $('#ar-dots');
  const info = () => {
    const d = DESIGN[cur], o = ps[cur];
    const k = mod(Math.round(o.tv), d.slides.length);
    $('#ar-n').textContent = `${pad(cur + 1)}/${pad(N)}`;
    $('#ar-tag').textContent = L(d, 'tag') || 'Post';
    $('#ar-k').textContent = `${tr('Foto', 'Photo')} ${pad(k + 1)}/${pad(d.slides.length)}`;
    $('#ar-t').textContent = L(d, 'title');
    $('#ar-d').textContent = L(d, 'desc') || '';
    $('#ar-tools').textContent = (d.tools || []).join(' · ');
    if (dots.childElementCount !== d.slides.length) dots.innerHTML = d.slides.map(() => '<i></i>').join('');
    [...dots.children].forEach((n, j) => n.classList.toggle('is-on', j === k));
  };
  const setCur = i => {
    if (cur >= 0) ps[cur].tv = Math.round(ps[cur].tv);
    cur = i;
    index.setActive(i);
    info();
  };
  const size = () => {
    const narrow = isNarrow(), H = ar.clientHeight;
    // Ronda 17: un poco más grandes en escritorio (de 260 a ~305 px)
    const cw = narrow ? Math.min(ar.clientWidth * .5, H * .3) : Math.min(H * .35, 305);
    ar.style.setProperty('--cw', `${cw}px`);
    ar.style.setProperty('--sp', `${narrow ? cw * 1.05 : cw * 1.25}px`);
  };
  size();
  addEventListener('resize', size);

  // Gestos: horizontal = proyectos; vertical = fotos del post centrado
  let axis = null, dragging = false, lastT = 0, vy = 0, vx = 0;
  // Ronda 14: invertido. Vertical = proyectos; horizontal = las fotos del proyecto
  const step = () => ar.clientHeight * (isNarrow() ? .32 : .3);
  const offDrag = bindDrag(ar, {
    onStart: () => { axis = null; dragging = true; vy = vx = 0; lastT = performance.now(); },
    onMove: (dx, dy, e, tx, ty) => {
      if (!axis) axis = Math.abs(tx) > Math.abs(ty) ? 'x' : 'y';
      used();
      // Ronda 18: se guarda la velocidad del dedo para soltar con inercia (antes paraba en seco)
      const now = performance.now(), ms = Math.max(now - lastT, 8); lastT = now;
      if (axis === 'y') { const d = -dy / step(); tp += d; vy = vy * .5 + (d / ms) * 1000 * .5; }
      else if (cur >= 0) { const d = -dx / (ar.clientWidth * .16); ps[cur].tv += d; vx = vx * .5 + (d / ms) * 1000 * .5; }
    },
    onEnd: () => {
      dragging = false;
      if (performance.now() - lastT > 110) vy = vx = 0;
      tp = Math.round(tp + clamp(vy * .16, -3, 3));
      if (cur >= 0) ps[cur].tv = Math.round(ps[cur].tv + clamp(vx * .12, -2, 2));
    },
    onTap: e => {
      const s = document.elementsFromPoint(e.clientX, e.clientY).map(q => q.closest?.('.ar__s')).find(q => q && ar.contains(q) && +q.style.opacity > .3) || e.target.closest('.ar__s');
      if (!s) return;
      const i = +s.closest('.ar__p').dataset.i;
      if (i !== cur) { go(i); return; }
      if (Math.abs(p - tp) < .08) openProject(cur, s.querySelector('img'), +s.dataset.k);
    },
  });
  // Rueda: vertical pasa fotos; horizontal (o con Mayús) pasa proyectos
  let lockY = 0, wt = 0;
  const onWheel = e => {
    e.preventDefault();
    used();
    const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
    if (!horiz) {
      tp += e.deltaY * .0028;
      clearTimeout(wt); wt = setTimeout(() => { tp = Math.round(tp); }, 140);
    } else if (cur >= 0) {
      const now = performance.now(), d = e.deltaX || e.deltaY;
      if (Math.abs(d) > 6 && now > lockY) { ps[cur].tv = Math.round(ps[cur].tv) + Math.sign(d); lockY = now + 260; }
    }
  };
  ar.addEventListener('wheel', onWheel, { passive: false });
  const onMove = e => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; };
  addEventListener('pointermove', onMove, { passive: true });
  const onKey = e => {
    if (e.key === 'ArrowDown') tp = Math.round(tp) + 1;
    if (e.key === 'ArrowUp') tp = Math.round(tp) - 1;
    if (e.key === 'ArrowRight' && cur >= 0) ps[cur].tv = Math.round(ps[cur].tv) + 1;
    if (e.key === 'ArrowLeft' && cur >= 0) ps[cur].tv = Math.round(ps[cur].tv) - 1;
  };
  addEventListener('keydown', onKey);

  let lastK = -1;
  const stop = ticker.add(dt => {
    const p0 = p, v0 = cur >= 0 ? ps[cur].v : 0;
    p = damp(p, tp, dragging ? 11 : 4.5, dt);
    mx = damp(mx, finePointer ? tmx : 0, 4, dt); my = damp(my, finePointer ? tmy : 0, 4, dt);
    const a = mod(Math.round(p), N);
    if (a !== cur) setCur(a);
    settle = Math.abs(tp - p) < .04 ? settle + dt : 0;
    const cw = parseFloat(ar.style.getPropertyValue('--cw')) || 300, ch = cw * 1.25;
    const sp = parseFloat(ar.style.getPropertyValue('--sp')) || cw * 1.25, vh = innerHeight / 100;
    const SW = stageEl.clientWidth, SH = stageEl.clientHeight, POX = SW / 2, POY = SH * .45;
    const k = edgeAmt(spd, 0, 1);
    if (!box.length) measure();
    for (const o of ps) {
      const d = wrap(o.i - p, N), ad = Math.abs(d), vis = ad < 2.7;
      o.el.style.visibility = vis ? '' : 'hidden';
      if (!vis) continue;
      // S: los de la izquierda suben y los de la derecha bajan, girados hacia fuera. Nítidos
      // Los proyectos en una S vertical: arriba se van a un lado, abajo al otro
      const spV = ch * 1.12, vw = innerWidth / 100;
      const X = (Math.sin(d * .7) * 7 + mx * -6) * vw, Y = d * spV + my * -30, Z = -ad * 120;
      const [L0, T0, w, h] = box[o.i];
      const M = new DOMMatrix().translateSelf(X, Y, Z).rotateSelf(d * 16 + my * -8, mx * 10, d * -9).scaleSelf(1 - Math.min(ad, 2) * .1);
      // Cuatro esquinas: en el espacio (centradas en su sitio), proyectadas y estiradas al pasar
      const q = [[0, 0], [w, 0], [w, h], [0, h]].map(([u, v]) => {
        const lx = u - w / 2, ly = v - h / 2;
        const [sx, sy] = persp([L0 + M.m11 * lx + M.m21 * ly + M.m41, T0 + M.m12 * lx + M.m22 * ly + M.m42, M.m13 * lx + M.m23 * ly + M.m43], 1600, POX, POY);
        const [wx, wy] = k > .004 ? edgeFwd(sx, sy, k, SW, SH) : [sx, sy];
        return [wx - L0, wy - T0];
      });
      o.el.style.transform = quadCSS(w, h, q);
      o.el.style.zIndex = String(50 - Math.round(ad * 10));
      o.el.classList.toggle('is-cur', o.i === cur);
      // El post se abre en vertical cuando el arco se para; sus fotos pasan como un carrete sin fin
      const want = o.i === cur && settle > .1 ? 1 : 0;
      o.open = damp(o.open, want, want ? 7 : 12, dt);
      if (!want) o.tv = Math.round(o.tv);
      o.v = damp(o.v, o.tv, dragging ? 12 : 7, dt);
      const n = o.ss.length;
      o.ss.forEach((s, k) => {
        const dk = wrap(k - o.v, n), adk = Math.abs(dk);
        const near = Math.min(adk, 1), far = Math.max(adk - 1, 0);
        // Ronda 17: fotos algo más juntas y las segundas casi apagadas, para dejar aire al índice y al texto
        const xk = Math.sign(dk) * (near * (cw * .78 + 12) + far * (cw * .5 + 8)) * o.open;
        const sc = 1 - Math.min(adk, 1) * .38;
        const op = adk < .5 ? 1 : o.open * clamp(2.2 - adk, 0, 1) * (adk > 1.2 ? .8 : 1);
        s.style.transform = `translate3d(${xk.toFixed(1)}px,0,0) scale(${sc.toFixed(3)})`;
        s.style.opacity = op.toFixed(3);
        s.style.zIndex = String(10 - Math.round(adk));
        s.style.pointerEvents = op > .3 ? 'auto' : 'none';
        s.classList.toggle('is-c', adk < .5);
      });
    }
    dots.style.opacity = cur >= 0 ? ps[cur].open.toFixed(2) : 0;
    const sv = Math.max(Math.abs(p - p0) / Math.max(dt, .001) / 3, cur >= 0 ? Math.abs(ps[cur].v - v0) / Math.max(dt, .001) / 5 : 0);
    spd = damp(spd, Math.min(sv, 1.4), 8, dt);
    if (cur >= 0) { const k = mod(Math.round(ps[cur].tv), DESIGN[cur].slides.length); if (k !== lastK) { lastK = k; info(); } }
  });
  return { go, off: () => { infoEl.remove(); stop(); clearInterval(playT); vids.forEach(({ v }) => { v.pause(); v.removeAttribute("src"); v.load(); }); offDrag(); roA.disconnect(); clearTimeout(wt); ar.removeEventListener('wheel', onWheel); removeEventListener('pointermove', onMove); removeEventListener('keydown', onKey); removeEventListener('resize', size); } };
}
