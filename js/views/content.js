// CONTENT: dos vistas con el mismo índice a la izquierda.
// · Feed: reels uno a uno, como el feed de Instagram, con likes, comentarios y unas
//   burbujas que orbitan alrededor del clip (de momento, datos del propio clip).
// · Cilindro: todo el contenido de un vistazo, forrando un tambor que gira solo; cada fila
//   a su ritmo. Pasar por encima agranda la pieza y la reproduce; clic, en grande.
// En ninguna se recorta una pieza ni se separa el color.
// OJO: likes y comentarios se guardan solo en el navegador de quien los deja.
import { CONTENT as ALL, CONTENT_GROUPS, CASE_CLIPS } from '../data.js';
import { setCursorLabel, setBarSlot } from '../main.js';
import { createIndex } from '../index-list.js';
import { openLightbox, closeLightbox } from '../lightbox.js';
import { ticker, damp, wrap, mod, clamp, opt, esc, isNarrow, bindDrag, reduced } from '../lib.js';
import { tr, L } from '../i18n.js';
import { mountDrum } from './drum.js';
import { wantSound, setWantSound, playAudible, onFirstGesture } from '../vsound.js';

const isVideo = u => u.endsWith('.mp4') || u.includes('/video/upload/');
export const ratioOf = r => { const [a, b] = String(r).split('/').map(Number); return a / b; };
const pad = n => String(n).padStart(2, '0');

// 14/12/2026 · Grupos. El menú lista grupos (no vídeos) y en pantalla van intercalados: cada
// grupo se reparte a lo largo de la lista para que sus piezas no salgan juntas
const GROUPS = [...CONTENT_GROUPS, { id: '', title: 'Más', title_en: 'More' }]
  .map(g => ({ ...g, items: ALL.map((c, i) => ((c.group || '') === g.id ? i : -1)).filter(i => i >= 0) }))
  .filter(g => g.items.length);
const CONTENT = GROUPS
  .flatMap((g, gi) => g.items.map((ci, k) => ({ ci, p: (k + (gi + 1) / (GROUPS.length + 1)) / g.items.length })))
  .sort((a, b) => a.p - b.p).map(o => ALL[o.ci]);
const GROUP_OF = CONTENT.map(c => GROUPS.findIndex(g => g.id === (c.group || '')));
const MEMBERS = GROUPS.map((_, gi) => CONTENT.map((_, i) => (GROUP_OF[i] === gi ? i : -1)).filter(i => i >= 0));
// 21/12/2026 · En el cilindro, además, fragmentos de los cases repartidos entre el contenido (para
// que quepa una cuarta fila sin repetir piezas). Al tocarlos se va al inicio de su case
const DRUM = [
  ...CONTENT.map((c, k) => ({ c, p: (k + .5) / CONTENT.length })),
  ...CASE_CLIPS.map((c, k) => ({ c, p: (k + .25) / CASE_CLIPS.length })),
].sort((a, b) => a.p - b.p).map(o => o.c);
const D2C = DRUM.map(c => CONTENT.indexOf(c));
const MEMBERS_D = MEMBERS.map(list => list.map(i => DRUM.indexOf(CONTENT[i])));
const mmss = s => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;

const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 4.6 13.4A4.6 4.6 0 0 1 12 6.9a4.6 4.6 0 0 1 7.4 6.5z"/></svg>';
const BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>';
const SOUND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/></svg>';

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const key = (i, what) => `dd-${what}-${CONTENT[i].src.slice(-24)}`;

// Clic en una pieza: se abre en grande, entera y con sonido; al final, el siguiente clip
export function openClip(i, from, onNext) {
  const c = CONTENT[i], n = CONTENT.length, j = (i + 1) % n;
  setCursorLabel('');
  openLightbox({
    n: pad(i + 1), title: L(c, 'title'), desc: L(c, 'desc'), items: [c.src], ratios: [ratioOf(c.ratio)], sound: true, from, radius: 14,
    next: { label: `${pad(j + 1)} ${L(CONTENT[j], 'title')}`, open: () => { onNext?.(j); openClip(j, null, onNext); } },
  });
}

// Ronda 14: un solo recorrido. El cilindro es la vista general; al tocar un vídeo se entra en
// el scroll (feed) justo en ese vídeo. Desde el feed, «Cilindro» vuelve a la vista general.
export function mountContent(root) {
  root.innerHTML = '<div class="cstage" id="cstage"></div>';
  const stage = root.querySelector('#cstage');
  let api = null, mode = '';
  // Índice por grupos: pasar por uno señala todos sus vídeos; elegirlo entra en el feed por el primero
  const groupIndex = createIndex(root, GROUPS.map(g => ({ title: L(g, 'title') })), {
    onEnter: g => api?.enter?.(mode === 'drum' ? MEMBERS_D[g] : MEMBERS[g]),
    onLeave: () => api?.leave?.(),
    onPick: g => (mode === 'drum' ? show('feed', MEMBERS[g][0]) : api?.pick?.(MEMBERS[g])),
  });
  const index = { setActive: i => groupIndex.setActive(i < 0 ? -1 : GROUP_OF[i]) };
  const show = (m, at = 0) => {
    mode = m;
    api?.off();
    closeLightbox();
    setCursorLabel('');
    stage.innerHTML = '';
    root.dataset.mode = m;
    if (m === 'drum') {
      setBarSlot('');
      const dIndex = { setActive: i => index.setActive(i < 0 || D2C[i] < 0 ? -1 : D2C[i]) };
      api = mountDrum(stage, { index: dIndex, open: i => (D2C[i] < 0 ? (location.hash = `#/p/${DRUM[i].link}`) : show('feed', D2C[i])), items: DRUM });
    } else {
      const slot = setBarSlot(`<button type="button" class="bar__back" id="c-back" data-cursor-ui>← ${tr('Cilindro', 'Cylinder')}</button>`);
      slot.querySelector('#c-back').addEventListener('click', () => show('drum'));
      api = mountFeed(stage, { index });
      api.jump?.(at);
    }
    stage.animate?.([{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 520, easing: 'ease-out' });
  };
  show('drum');
  return () => { api?.off(); closeLightbox(); setCursorLabel(''); };
}

// ---------------------------------------------------------------- FEED
function mountFeed(root, { index }) {
  const n = CONTENT.length;
  root.innerHTML = `
    <div class="reels" id="reels">
      <div class="reels__stage" id="stage">
        ${CONTENT.map((c, i) => `<figure class="vclip reel" style="--ar:${ratioOf(c.ratio)}">${isVideo(c.src)
          ? `<video data-src="${c.src}" crossorigin="anonymous" muted loop playsinline preload="none"></video>`
          : `<img src="${opt(c.src, 1000)}" alt="" loading="lazy" draggable="false">`}
          <figcaption><b>${pad(i + 1)}</b> ${esc(L(c, 'title'))}</figcaption><i class="reel__bar"></i></figure>`).join('')}
      </div>
      <div class="orbs" id="orbs" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
      <div class="rail" id="rail">
        <button type="button" class="rail__b" id="r-like" data-cursor-ui aria-pressed="false">${HEART}<span id="r-likes">0</span></button>
        <button type="button" class="rail__b" id="r-com" data-cursor-ui>${BUBBLE}<span id="r-coms">0</span></button>
        <button type="button" class="rail__b" id="r-snd" data-cursor-ui>${SOUND}<span>Off</span></button>
        <span class="rail__n" id="r-n"></span>
        <div class="rail__info"><b id="r-t"></b><p id="r-d"></p></div>
      </div>
    </div>
    <section class="comments" id="comments" aria-label="${tr('Comentarios', 'Comments')}" inert>
      <header><b>${tr('Comentarios', 'Comments')}</b><button type="button" id="c-x" data-cursor-ui>${tr('Cerrar', 'Close')}</button></header>
      <ul id="c-list"></ul>
      <form id="c-form"><input name="name" maxlength="30" placeholder="${tr('Nombre (opcional)', 'Name (optional)')}" autocomplete="off"><textarea name="text" maxlength="280" rows="2" placeholder="${tr('Escribe un comentario', 'Write a comment')}" required></textarea><button type="submit" data-cursor-ui>${tr('Publicar', 'Post')}</button></form>
    </section>`;

  const clips = [...root.querySelectorAll('.reel')].map((el, i) => ({ el, i, v: el.querySelector('video'), bar: el.querySelector('.reel__bar') }));
  const stage = root.querySelector('#stage'), reels = root.querySelector('#reels');
  const $ = id => root.querySelector(id);
  const comments = $('#comments');
  const orbs = [...root.querySelectorAll('#orbs span')];
  // Feed con sonido (14/12/2026, 4.ª ronda): el clip activo suena desde el principio si el navegador
  // deja; si no, suena en tu primer clic. «Off» en la barra lo quita para los siguientes
  let muted = !wantSound(), cur = -1, p = 0, tp = 0, snapT = 0, dir = 1, offGesture = null;
  const showSnd = on => { $('#r-snd').querySelector('span').textContent = on ? 'On' : 'Off'; $('#r-snd').classList.toggle('is-on', on); };
  const dur = {};

  const go = i => { tp += wrap(i - mod(tp, n), n); };

  // Cada clip ocupa todo el alto disponible; los horizontales caben por ancho
  const fit = () => {
    const b = stage.getBoundingClientRect();
    clips.forEach((c, i) => {
      const r = ratioOf(CONTENT[i].ratio);
      const w = Math.min(isNarrow() ? b.width * .96 : b.width - 290, b.height * .86 * r);
      c.w = w;
      c.el.style.width = `${w}px`;
      c.el.style.height = `${w / r}px`;
    });
  };
  const rail = root.querySelector('#rail');
  const place = () => { if (clips[cur]) rail.style.setProperty('--hw', `${(clips[cur].w / 2).toFixed(0)}px`); };
  fit();
  const onResize = () => { fit(); place(); };
  addEventListener('resize', onResize, { passive: true });

  const renderSocial = () => {
    const liked = store.get(key(cur, 'like'), false);
    $('#r-like').classList.toggle('is-on', liked);
    $('#r-like').setAttribute('aria-pressed', liked);
    $('#r-likes').textContent = liked ? 1 : 0;
    const list = store.get(key(cur, 'com'), []);
    $('#r-coms').textContent = list.length;
    $('#c-list').innerHTML = list.length
      ? list.map(c => `<li><b>${esc(c.name || tr('Anónimo', 'Anonymous'))}</b><p>${esc(c.text)}</p></li>`).join('')
      : `<li class="is-empty">${tr('Sé el primero en comentar.', 'Be the first to comment.')}</li>`;
  };
  // Burbujas: de momento, datos reales del clip (número, formato, duración y si es propio)
  const fillOrbs = i => {
    const c = CONTENT[i], v = isVideo(c.src), d = dur[i];
    [`Clip ${pad(i + 1)}/${pad(n)}`, c.ratio.replace('/', ':'), v ? (d ? mmss(d) : '··:··') : tr('sin vídeo', 'no video'), v ? tr('vídeo propio', 'own video') : tr('relleno', 'placeholder')].forEach((s, k) => { orbs[k].textContent = s; });
  };
  clips.forEach(c => c.v?.addEventListener('loadedmetadata', () => { dur[c.i] = c.v.duration; if (c.i === cur) fillOrbs(cur); }));

  const setCurrent = i => {
    cur = i;
    const c = CONTENT[i];
    $('#r-n').textContent = `${pad(i + 1)}/${pad(n)}`;
    $('#r-t').textContent = L(c, 'title');
    $('#r-d').textContent = L(c, 'desc') || '';
    place();
    index.setActive(i);
    fillOrbs(i);
    $('#r-snd').style.visibility = clips[i].v ? '' : 'hidden';
    renderSocial();
    clips.forEach((k, j) => {
      if (!k.v) return;
      if (j === i) {
        if (k.v.dataset.src) { k.v.src = k.v.dataset.src; delete k.v.dataset.src; }
        playAudible(k.v, !muted).then(ok => {
          if (cur !== j) return;
          showSnd(ok);
          if (!muted && !ok && !offGesture) offGesture = onFirstGesture(e => {
            offGesture = null;
            if (e?.target?.closest?.('#r-snd')) return; // ese clic ya cambia el sonido
            const v = clips[cur]?.v;
            if (v && !muted && !v.paused) { v.muted = false; showSnd(true); }
          });
        });
      } else if (!k.v.paused) k.v.pause();
    });
  };

  const toggleSound = () => {
    const v = clips[cur]?.v;
    muted = v ? !v.muted : !muted; // el botón cambia lo que suena de verdad
    setWantSound(!muted);
    if (v) { v.muted = muted; v.play().catch(() => {}); }
    showSnd(!muted);
  };
  const setComments = on => {
    comments.classList.toggle('is-open', on);
    comments.inert = !on;
    if (on) setTimeout(() => comments.querySelector('textarea').focus({ preventScroll: true }), 300);
  };
  const onRail = e => {
    const b = e.target.closest('.rail__b');
    if (!b) return;
    if (b.id === 'r-like') { store.set(key(cur, 'like'), !store.get(key(cur, 'like'), false)); renderSocial(); b.classList.add('is-pop'); setTimeout(() => b.classList.remove('is-pop'), 400); }
    if (b.id === 'r-com') setComments(!comments.classList.contains('is-open'));
    if (b.id === 'r-snd') toggleSound();
  };
  $('#rail').addEventListener('click', onRail);
  $('#c-x').addEventListener('click', () => setComments(false));
  $('#c-form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const text = String(f.get('text') || '').trim();
    if (!text) return;
    const list = store.get(key(cur, 'com'), []);
    list.push({ name: String(f.get('name') || '').trim(), text });
    store.set(key(cur, 'com'), list);
    e.target.reset();
    renderSocial();
  });

  const open = i => { if (clips[i]?.v) clips[i].v.pause(); openClip(i, i === cur ? clips[i].el : null, go); };
  const snap = () => { tp = dir > 0 ? Math.ceil(tp - .12) : Math.floor(tp + .12); };
  const offDrag = bindDrag(stage, {
    onMove: (dx, dy) => { tp -= dy * .004; if (dy) dir = -Math.sign(dy); },
    onEnd: snap,
    onTap: () => open(cur),
  });
  stage.addEventListener('dragstart', e => e.preventDefault());
  const onWheel = e => {
    if (e.target.closest('.comments')) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    tp += d * .0026;
    if (d) dir = Math.sign(d);
    snapT = .2;
  };
  root.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => {
    if (e.target.closest?.('input,textarea') || document.body.classList.contains('lb-open')) return;
    if (e.key === 'ArrowDown') { dir = 1; tp = Math.round(tp) + 1; }
    if (e.key === 'ArrowUp') { dir = -1; tp = Math.round(tp) - 1; }
  };
  addEventListener('keydown', onKey);
  const onHover = e => { if (e.pointerType === 'mouse') setCursorLabel(tr('Ampliar ↗', 'Enlarge ↗')); };
  stage.addEventListener('pointermove', onHover, { passive: true });
  stage.addEventListener('pointerleave', () => setCursorLabel(''));

  let t = 0;
  const stop = ticker.add(dt => {
    t += dt;
    if (snapT > 0) { snapT -= dt; if (snapT <= 0) snap(); }
    p = damp(p, tp, 6.5, dt);
    if (Math.abs(tp - p) < .0005) p = tp;
    const a = mod(Math.round(p), n);
    if (a !== cur) setCurrent(a);

    // El siguiente sube desde abajo; el que se va se aleja y pierde foco. Sin separar color
    for (const c of clips) {
      const d = wrap(c.i - p, n), ad = Math.abs(d), show = ad < 1.6;
      c.el.style.visibility = show ? '' : 'hidden';
      c.el.style.pointerEvents = ad < .5 ? 'auto' : 'none';
      if (!show) continue;
      const k = reduced ? 0 : 1;
      c.el.style.transform = `translate(-50%,-50%) translate3d(0,${d * 102}%,0) scale(${1 - Math.min(ad, 1) * .3 * k})`;
      c.el.style.opacity = clamp(1.35 - ad * .75, 0, 1);
      const blur = Math.round(Math.min(ad, 1) * 7 * k);
      if (blur !== c.blur) { c.blur = blur; c.el.style.filter = blur ? `blur(${blur}px)` : 'none'; }
      c.el.style.zIndex = ad < .5 ? 2 : 1;
    }
    const v = clips[cur]?.v;
    const prog = v && v.duration ? v.currentTime / v.duration : 0;
    if (clips[cur]) clips[cur].bar.style.transform = `scaleX(${prog})`;

    // Burbujas en órbita alrededor del clip: por delante tapan un poco el borde, por detrás
    // se esconden tras él. Cada una a su altura; la órbita se inclina con el scroll
    const ce = clips[cur]?.el;
    if (ce) {
      const rb = reels.getBoundingClientRect(), r = ce.getBoundingClientRect();
      const cx = r.left + r.width / 2 - rb.left, cy = r.top + r.height / 2 - rb.top, R = r.width / 2 + (isNarrow() ? 18 : 46);
      const tilt = clamp((tp - p) * 2.5, -1, 1);
      orbs.forEach((s, k) => {
        const ang = (reduced ? 0 : t * .55) + k * Math.PI / 2, z = Math.sin(ang);
        const x = cx + Math.cos(ang) * R, y = cy + (k - 1.5) * r.height * .2 + z * 14 + tilt * Math.cos(ang) * 40;
        s.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${(.86 + .14 * (z + 1) / 2).toFixed(3)})`;
        s.style.zIndex = z > 0 ? 4 : 0;
        s.style.opacity = (.45 + .55 * clamp((z + 1) / 2, 0, 1)).toFixed(2);
      });
    }
  });

  // Desde el índice llega un grupo: si el vídeo actual es suyo no se mueve; si no, va al más cercano
  const goGroup = v => {
    if (!Array.isArray(v)) return go(v);
    const c = mod(Math.round(tp), n);
    if (v.includes(c)) return;
    let best = v[0], bd = 1e9;
    for (const i of v) { const d = Math.abs(wrap(i - c, n)); if (d < bd) { bd = d; best = i; } }
    go(best);
  };
  return {
    enter: goGroup, pick: goGroup,
    jump(i) { tp = p = i; },
    off() {
      stop();
      offDrag(); offGesture?.();
      root.removeEventListener('wheel', onWheel);
      setCursorLabel('');
      clips.forEach(c => { if (c.v) { c.v.pause(); c.v.removeAttribute('src'); c.v.load(); } });
      removeEventListener('keydown', onKey);
      removeEventListener('resize', onResize);
    },
  };
}
