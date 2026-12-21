// PROYECTO: página editorial con carga diferida de todo el vídeo.
import { findProject, PROJECTS } from '../data.js';
import { EMBEDS } from '../embeds.js';
import { opt, esc, ticker, clamp, damp, reduced, isNarrow } from '../lib.js';
import { pulse, createFlow } from '../flow.js';
import { smoothScroll } from '../smooth.js';
import { openContacts } from '../contacts.js';
import { setBarSlot, backHref } from '../main.js';
import { createScrollMap } from '../scrollmap.js';
import { createBend } from '../bend.js';
import { fxHide } from '../fx.js';
import { tr, T, L, getLang } from '../i18n.js';
import { premios } from '../premios.js';
import { vicon, playIcon } from '../vicons.js';
import { wantSound, setWantSound, playAudible, onFirstGesture } from '../vsound.js';

const isCloudGif = u => u.includes('res.cloudinary.com') && u.includes('/image/upload/') && /\.gif$/i.test(u);
const ytId = u => u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1];
const SOUND_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13 3 3-3 1.4 1.4-3 3 3 3L19 17.8l-3-3-3 3-1.4-1.4 3-3-3-3L13 9l3 3z"/></svg>';
const SOUND_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.8-1-3.3-2.5-4v8c1.500-.7 2.500-2.200 2.500-4zM14 3.200v2.100c2.900.9 5 3.500 5 6.700s-2.100 5.800-5 6.700v2.100c4-.9 7-4.500 7-8.800s-3-7.900-7-8.800z"/></svg>';

function mediaHTML(m, ratio) {
  const url = m.url;
  // mratio: formato en móvil (los iFrames de F1 y Avengers tienen maquetación vertical propia)
  const r = (isNarrow() && m.mratio) || m.ratio || ratio;
  const style = `${r ? `aspect-ratio:${r};` : ''}${m.width ? `--w:${m.width};` : ''}`;
  // bare: la imagen va tal cual (sin transformar en Cloudinary: los webp animados con transparencia dan error)
  // m--live: interactivos (iFrames, premios). Van sin efecto de esquinas: estirar cada fotograma
  // un bloque que pinta su propio 3D o su propio HTML costaba fluidez al hacer scroll
  const live = /^(IFRAME|EMBED|PREMIOS):/.test(url);
  const cls = `m${m.gate ? ' m--gate' : ''}${m.width ? ' m--narrow' : ''}${m.bare ? ' m--bare' : ''}${live ? ' m--live' : ''}${url.startsWith('IFRAME:') ? ' m--3d' : ''}`;
  const badge = m.label ? `<span class="m__badge">${esc(T(m.label))}</span>` : '';
  let inner;
  if (url.startsWith('PREMIOS:')) {
    // Clasificación de premios interactiva (Doritos × F1): se queda en HTML, como los embeds
    inner = `<div class="m__premios" data-premios="${url.slice(8)}"></div>`;
  } else if (url.startsWith('IFRAME:')) {
    // Interactivos con página propia (JMM trofeo/caja, giro del Monidero): se cargan al entrar en pantalla
    // allow: la cámara de Avengers y el micrófono de F1 piden permiso desde dentro del iFrame.
    // En inglés, la página interactiva también (?lang=en)
    const src = url.slice(7) + (getLang() === 'en' ? `${url.includes('?') ? '&' : '?'}lang=en` : '');
    inner = `<span class="m__wait" aria-hidden="true">${tr('Cargando', 'Loading')}</span><iframe data-lazy-src="${esc(src)}" title="${esc(T(m.label || 'Interactivo'))}" allow="camera; microphone; autoplay; fullscreen" loading="lazy"></iframe>`;
  } else if (url.startsWith('EMBED:')) {
    inner = `<iframe data-srcdoc="${url.slice(6)}" title="${esc(T(m.label || 'Interactivo'))}" loading="lazy"></iframe>`;
  } else if (/youtu\.?be/.test(url)) {
    const id = ytId(url);
    if (m.loop) {
      inner = `<div class="m__yt" data-yt="${id}" data-start="${m.loop[0]}" data-end="${m.loop[1]}"></div><img class="m__poster" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy">`;
    } else {
      inner = `<button class="m__play" type="button" data-play="${id}" data-cursor-ui aria-label="${tr('Reproducir vídeo', 'Play video')}"><img src="https://i.ytimg.com/vi/${id}/maxresdefault.jpg" alt="" loading="lazy"><span>Play</span></button>`;
    }
  } else if (url.endsWith('.mp4') || url.includes('/video/upload/') || isCloudGif(url)) {
    // Los GIF de Cloudinary llegan como vídeo (mismo bucle, mucho más ligero): así se
    // pueden pintar en WebGL y se estiran en las esquinas como el resto
    const src = isCloudGif(url) ? url.replace('/upload/f_auto,q_auto/', '/upload/').replace(/\.gif$/i, '.mp4') : url;
    // Cloudinary y los vídeos propios del sitio (assets/) pasan por WebGL: esquinas que se estiran al hacer scroll
    const cors = url.includes('res.cloudinary.com') || !/^https?:/.test(url) ? ' crossorigin="anonymous"' : '';
    // gate (21/12/2026): el vídeo no arranca solo. Un aviso con play en el centro; al darle suena
    // y el aviso se recoge en una pestaña pequeña arriba (el notch), que sirve para pausar y seguir
    if (m.gate) {
      const g = T(m.gate === true ? 'Play' : m.gate);
      inner = `<video data-src="${src}"${cors} data-gate loop playsinline preload="none"></video><button class="m__gate" type="button" data-cursor-ui aria-label="${tr('Reproducir', 'Play')}: ${esc(g)}"><i class="m__gi" aria-hidden="true"></i><span${m.gate === true ? ` data-lp="${esc(g)}" data-lz="${esc(tr('Pausa', 'Pause'))}"` : ''}>${esc(g)}</span></button>`;
    } else
    inner = `<video data-src="${src}"${cors} muted loop playsinline preload="none"></video>${m.sound ? `<button class="m__sound" type="button" data-cursor-ui>${SOUND_OFF}<span>${tr('Sonido no', 'Sound off')}</span></button>` : ''}`;
  } else {
    inner = `<img src="${m.bare ? url : opt(url, m.width ? 900 : 1800)}" alt="${esc(T(m.label || ''))}" loading="lazy" decoding="async" data-onerr="m-broken">`;
  }
  return `<figure class="${cls}" style="${style}" data-reveal>${badge}${inner}</figure>`;
}

function blockHTML(b) {
  switch (b.k) {
    case 'media': return mediaHTML(b);
    case 'grid': return `<div class="g" style="--cols:${b.cols}">${b.items.map(i => mediaHTML(i, b.ratio)).join('')}</div>`;
    case 'heading': return `<h2 class="p__h display" data-reveal><span class="p__hw">${esc(T(b.text))}</span></h2>`;
    case 'text': return `<div class="p__cols" data-reveal><p>${esc(T(b.a))}</p>${b.b ? `<p>${esc(T(b.b))}</p>` : ''}</div>`;
    case 'print': return `<div class="print print--${b.side}">${mediaHTML(b.media)}<div class="print__t" data-reveal><h3 class="display">${esc(T(b.title))}</h3><p>${esc(T(b.body))}</p></div></div>`;
    default: return '';
  }
}

const probe = document.createElement('canvas'); probe.width = probe.height = 8;
const pctx = probe.getContext('2d', { willReadFrequently: true });
function litWhen(v, fn) {
  const chk = () => {
    if (!v.isConnected) return;
    let ok = v.currentTime > 5;
    if (!ok) try { pctx.drawImage(v, 0, 0, 8, 8); const d = pctx.getImageData(0, 0, 8, 8).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2]; ok = sum / 192 > 14; } catch { ok = true; }
    if (ok) fn(); else setTimeout(chk, 180);
  };
  chk();
}
function mobileCase(root, p) {
  const head = root.querySelector('.p__head'), intro = head.querySelector('.p__intro');
  const hero = root.querySelector('.p > .m'), info = root.querySelector('.p__info');
  const ps = [...intro.querySelectorAll(':scope > p')].filter(x => x.textContent.trim());
  // La cabecera va justo debajo del título, a sangre
  head.classList.add('pm__head');
  head.after(hero);
  hero.classList.add('pm__hero');
  const facts = [[tr('Cliente', 'Client'), p.client], [tr('Rol', 'Role'), p.role], [tr('Fecha', 'Date'), p.date]].filter(f => f[1]);
  const more = [...ps.slice(1).map(x => x.textContent), ...(info ? [...info.querySelectorAll(':scope > p:not(.p__note)')].map(x => x.textContent) : [])].filter(Boolean);
  const html = `<div class="pm">
    ${facts.length ? `<dl class="pm__facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${p.note ? `<p class="p__note pm__note">${esc(L(p, 'note'))}</p>` : ''}
    ${ps[0] ? `<p class="pm__lead">${esc(ps[0].textContent)}</p>` : ''}
    ${more.length ? `<button type="button" class="pm__btn" data-fold aria-expanded="false" aria-controls="pm-more"><span>${tr('Leer el caso', 'Read the case')}</span><i></i></button>
    <div class="pm__more" id="pm-more">${more.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}
  </div>`;
  hero.insertAdjacentHTML('afterend', html);
  ps.forEach(x => x.remove());
  info?.remove();
  // Textos entre fotos: el titular y dos líneas; «+» para leer el resto
  root.querySelectorAll('.p__hg.has-text, .p__cols, .print__t').forEach((g, i) => {
    if (g.closest('.p__hg') && g.classList.contains('p__cols')) return;
    g.classList.add('pm__fold');
    g.id = `pm-f${i}`;
    g.insertAdjacentHTML('beforeend', `<button type="button" class="pm__plus" data-fold aria-expanded="false" aria-controls="pm-f${i}"><i></i><span>${tr('Más', 'More')}</span></button>`);
  });
}

export function mountProject(root, route) {
  const p = findProject(route.id);
  const siblings = PROJECTS[p.world];
  const next = siblings[(siblings.indexOf(p) + 1) % siblings.length];

  // v3 · ronda 4: Página es la vista por defecto; Carrete, a un clic (en escritorio se
  // recuerda en la sesión). En el móvil, siempre Página
  let layout = 'pagina';
  try { if (!isNarrow() && sessionStorage.getItem('p-layout3') === 'carrete') layout = 'carrete'; } catch {}
  root.innerHTML = `
    <div class="ptrack" id="ptrack">
    <article class="p">
      <header class="p__head">
        <p class="p__eyebrow"><span>${esc(p.cat)}</span><span>${esc(p.date)}</span></p>
        <div class="p__intro">
          <h1 class="p__title display">${p.headerTitle || esc(p.title)}</h1>
          <p>${esc(L(p, 'desc1'))}</p>
          <p>${esc(L(p, 'desc2') || '')}</p>
          <div class="p__logo">${p.logo ? `<img src="${p.logo}" alt="" loading="lazy" data-onerr="remove">` : ''}</div>
        </div>
      </header>
      ${mediaHTML(p.hero)}
      ${p.info1 ? `
      <div class="p__info" data-reveal>
        <p>${esc(L(p, 'info1'))}</p>
        <p>${esc(L(p, 'info2'))}</p>
        <dl>
          <div><dt>${tr('Rol', 'Role')}</dt><dd>${esc(p.role)}</dd></div>
          <div><dt>${tr('Fecha', 'Date')}</dt><dd>${esc(p.date)}</dd></div>
          <div><dt>${tr('Cliente', 'Client')}</dt><dd>${esc(p.client)}</dd></div>
        </dl>
        ${p.note ? `<p class="p__note">${esc(L(p, 'note'))}</p>` : ''}
      </div>` : ''}
      ${p.blocks.map(blockHTML).join('')}
      ${p.foot1 ? `<div class="p__cols p__foot" data-reveal><p>${esc(L(p, 'foot1'))}</p><p>${esc(L(p, 'foot2'))}</p></div>` : ''}
    </article>
    <a class="next" id="next" href="#/p/${next.id}" data-cursor-ui>
      <div class="next__in">
        <span class="next__k">${tr('Siguiente proyecto — sigue', 'Next project — keep scrolling')}</span>
        <span class="next__t display" style="--len:${Math.max(...next.title.split(' ').map(w => w.length))}">${esc(next.title)}</span>
        <span class="next__bar"><i id="next-bar"></i></span>
      </div>
    </a>
    </div>
    <div class="reelbar" aria-hidden="true"><span id="reel-n">01</span><i><b id="reel-b"></b></i><span id="reel-t"></span></div>`;

  // Ronda 15: cada titular lleva su texto debajo (el bloque de texto que le sigue o, si no
  // hay, una línea breve con los datos del proyecto), así no queda un hueco hasta la foto
  root.querySelectorAll('.p__h').forEach(h => {
    const g = document.createElement('div');
    g.className = 'p__hg';
    h.before(g); g.append(h);
    const nx = g.nextElementSibling;
    if (nx?.classList.contains('p__cols')) { g.append(nx); g.classList.add('has-text'); }
    else g.insertAdjacentHTML('beforeend', `<p class="p__hs" data-reveal>${esc([p.cat, p.client, p.date].filter(Boolean).join(' · '))}</p>`);
  });
  // v3 · móvil: la imagen manda. Título corto, la cabecera a sangre, una ficha de tres
  // datos y una sola línea de entrada; el resto del texto, plegado («Leer el caso»)
  const narrow = isNarrow();
  let pclose = null;
  if (narrow) mobileCase(root, p);
  if (false) { // v3 · ronda 4: la X va dentro del menú de abajo (main.js)
    pclose = document.createElement('a');
    pclose.className = 'pclose'; pclose.href = backHref(p.world);
    pclose.setAttribute('aria-label', tr('Cerrar proyecto', 'Close project'));
    pclose.innerHTML = `<svg viewBox="0 0 56 56" aria-hidden="true"><circle class="pclose__bg" cx="28" cy="28" r="25"/><circle class="pclose__ring" cx="28" cy="28" r="25" pathLength="1"/></svg><i></i><i></i><span>${tr('Cerrar', 'Close')}</span>`;
    document.body.append(pclose);
    requestAnimationFrame(() => pclose.classList.add('is-in'));
  }
  root.querySelectorAll('[data-premios]').forEach(el => premios(el, el.dataset.premios));
  const timers = [];
  const players = [];

  // Cabecera: la portada hace de póster hasta que el vídeo arranca (nunca una caja negra)
  const hero = root.querySelector('.p > .m');
  const hv = hero?.querySelector('video');
  if (hv && p.cover) {
    hero.classList.add('has-poster');
    hero.insertAdjacentHTML('afterbegin', `<img class="m__poster2" src="${opt(p.cover, 1600)}" alt="">`);
    hv.addEventListener('playing', () => litWhen(hv, () => hero.classList.add('is-playing')), { once: true });
  }
  // v3 · sin WebGL (móvil) cada vídeo se enseña cuando su fotograma ya tiene imagen:
  // muchos empiezan en negro y se veía una caja negra
  if (narrow) root.querySelectorAll('.m > video').forEach(v => v.addEventListener('playing', () => litWhen(v, () => v.parentElement.classList.add('is-lit')), { once: true }));
  // Velo: cada medio aparece cuando de verdad ha cargado. Y siempre con su encuadre
  // original: la caja toma la proporción real de la pieza (nada se recorta)
  root.querySelectorAll('.m').forEach(m => {
    const el = m.querySelector(':scope > img:not(.m__poster2), :scope > video');
    if (!el) { m.classList.add('is-loaded'); return; }
    const ok = () => {
      m.classList.add('is-loaded');
      const r = el.tagName === 'IMG' ? el.naturalWidth / el.naturalHeight : el.videoWidth / el.videoHeight;
      if (!r || !isFinite(r)) return;
      const a = (m.style.aspectRatio || '').split('/').map(Number), cur = a[0] ? a[0] / (a[1] || 1) : 0;
      if (!cur || Math.abs(cur - r) / r > .01) { m.style.aspectRatio = String(r.toFixed(4)); m.style.setProperty('--ar', r.toFixed(4)); measure?.(); }
    };
    if (el.tagName === 'IMG') { if (el.complete && el.naturalWidth) ok(); else el.addEventListener('load', ok, { once: true }); }
    else { if (el.readyState >= 1) ok(); else el.addEventListener('loadedmetadata', ok, { once: true }); }
  });
  let lastY = 0, sv = 0;

  // Interactivos (IFRAME:, el trofeo y la caja de JMM, el giro del Monidero). Cada página se
  // carga al acercarse (a media pantalla de distancia), de una en una, y se descarga entera al
  // alejarse más de una pantalla. Las de JMM enseñan al momento su fotograma y montan el 3D en su
  // propio hilo (embed/jmm/w3d.js), así que llegan listas sin frenar el scroll.
  const liveQ = new Set();
  let liveBusy = false, liveT = 0;
  const startLive = f => {
    const box = f.closest('.m'), g = f._gen = (f._gen || 0) + 1;
    liveBusy = true;
    box.classList.add('is-booting');
    const done = () => {
      if (f._gen !== g) return;
      box.classList.add('is-live'); box.classList.remove('is-booting');
      liveBusy = false;
    };
    f.addEventListener('load', () => setTimeout(done, 40), { once: true });
    setTimeout(done, 8000);
    f._url = f._url || f.dataset.lazySrc; delete f.dataset.lazySrc;
    f.src = f._url;
  };
  // Al alejarse más de una pantalla, el 3D se descarga entero (su WebGL y su memoria) y vuelve
  // a cargarse, con la misma espera, si regresas: nunca hay varios 3D vivos a la vez
  const stopLive = f => {
    const box = f.closest('.m');
    if (!f._url || f.dataset.lazySrc) return;
    if (box.classList.contains('is-booting')) liveBusy = false;
    f._gen = (f._gen || 0) + 1;
    box.classList.remove('is-live', 'is-booting');
    f.dataset.lazySrc = f._url;
    f.src = 'about:blank';
  };
  const liveTick = () => {
    liveT = 0;
    if (!liveQ.size) return;
    const vw = innerWidth, vh = innerHeight;
    for (const f of liveQ) {
      // 14/12/2026: el 3D ya no frena la página (va en su propio hilo), así que se prepara antes
      // de que llegue: basta con que el bloque esté a menos de media pantalla
      const r = f.getBoundingClientRect();
      const near = r.top < vh * 1.5 && r.bottom > -vh * .5 && r.right > 0 && r.left < vw;
      if (liveBusy || !near) continue;
      liveQ.delete(f);
      startLive(f);
      break;
    }
    if (liveQ.size) liveT = setTimeout(liveTick, 80);
  };
  const wantLive = f => { liveQ.add(f); if (!liveT) liveT = setTimeout(liveTick, 30); };
  const ioFar = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) { const f = e.target.querySelector('iframe'); if (f) { liveQ.delete(f); stopLive(f); } } }), { root, rootMargin: '100%' });
  root.querySelectorAll('.m--3d').forEach(el => ioFar.observe(el));
  const ioNear = new IntersectionObserver(es => es.forEach(e => { const f = e.target.querySelector('iframe[data-lazy-src]'); if (!f) return; if (e.isIntersecting) wantLive(f); else liveQ.delete(f); }), { root, rootMargin: '50% 0px' });
  root.querySelectorAll('.m--3d').forEach(el => ioNear.observe(el));

  // Sonido (14/12/2026, 4.ª ronda): los vídeos con sonido empiezan sonando; solo uno a la vez.
  // Si el navegador no deja (enlace directo, sin clic previo), arrancan en silencio y el sonido se
  // pone en tu primer clic. Al clicar encima del vídeo se pone o se quita (js/vsound.js)
  let loud = null, offGesture = null;
  const setSoundBtn = (box, on) => { const b = box.querySelector(':scope > .m__sound'); if (b) { b.innerHTML = on ? `${SOUND_ON}<span>${tr('Sonido sí', 'Sound on')}</span>` : `${SOUND_OFF}<span>${tr('Sonido no', 'Sound off')}</span>`; b.classList.toggle('is-on', on); } };
  const hush = keep => root.querySelectorAll('.m > .m__sound').forEach(b => { const box = b.parentElement; if (box === keep) return; const v = box.querySelector(':scope > video'); if (v && !v.muted) { v.muted = true; setSoundBtn(box, false); } });
  const startAudible = box => {
    const v = box.querySelector(':scope > video');
    const want = wantSound() && (!loud || loud === box || !loud.isConnected);
    if (want) { hush(box); loud = box; }
    playAudible(v, want).then(ok => {
      setSoundBtn(box, ok);
      if (want && !ok && !offGesture) offGesture = onFirstGesture(e => {
        offGesture = null;
        // Si el primer clic cae en un vídeo con sonido, ya lo resuelve el clic; si no, suena el que tocaba
        if (e?.target?.closest?.('.m')?.querySelector(':scope > .m__sound')) return;
        const b = loud && loud.isConnected ? loud : null, vv = b?.querySelector(':scope > video');
        if (vv && wantSound() && !vv.paused) { vv.muted = false; setSoundBtn(b, true); }
      });
    });
  };

  // Entrada de medios y arranque perezoso
  const io = new IntersectionObserver(es => es.forEach(e => {
    const el = e.target;
    if (e.isIntersecting) {
      el.classList.add('is-in');
      const v = el.querySelector('video');
      if (v) {
        if (v.dataset.src) { if (el.classList.contains('m--gate')) v.preload = 'auto'; v.src = v.dataset.src; delete v.dataset.src; }
        if (el.classList.contains('m--gate')) { /* espera a que le den al play */ }
        else if (el.querySelector(':scope > .m__sound')) startAudible(el); else v.play().catch(() => {});
      }
      const f = el.querySelector('iframe[data-srcdoc]');
      if (f) { f.srcdoc = EMBEDS[f.dataset.srcdoc]; delete f.dataset.srcdoc; }
      const y = el.querySelector('[data-yt]');
      if (y) startLoop(y, players, timers);
    } else {
      const v = el.querySelector('video');
      if (v && !v.paused) v.pause();
      if (el.classList.contains('is-on')) { el.classList.remove('is-on'); el.classList.add('is-paused'); const lb = el.querySelector('.m__gate span[data-lp]'); if (lb) lb.textContent = lb.dataset.lp; }
      if (el === loud) loud = null;
    }
  }), { root, threshold: .08, rootMargin: '0px 0px -4% 0px' });
  root.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));

  const onClick = e => {
    // Vídeo con aviso de play: el aviso, la pestaña o el propio vídeo lo ponen y lo paran
    const gbox = e.target.closest('.m--gate');
    if (gbox && !e.target.closest('a, iframe')) {
      const v = gbox.querySelector(':scope > video');
      if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; }
      if (v.paused) {
        hush(gbox); loud = gbox;
        v.muted = false;
        v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
        gbox.classList.add('is-on', 'is-started'); gbox.classList.remove('is-paused');
      } else {
        v.pause();
        gbox.classList.remove('is-on'); gbox.classList.add('is-paused');
      }
      gbox.querySelector('.m__gate')?.setAttribute('aria-label', v.paused ? tr('Reproducir', 'Play') : tr('Pausar', 'Pause'));
      const lb = gbox.querySelector('.m__gate span[data-lp]');
      if (lb) lb.textContent = v.paused ? lb.dataset.lp : lb.dataset.lz;
      return;
    }
    // Clic en la banda de sonido o en cualquier parte del vídeo: pone o quita el sonido
    const box = e.target.closest('.m');
    if (box && box.querySelector(':scope > .m__sound') && !e.target.closest('a, iframe, [data-play]')) {
      const v = box.querySelector(':scope > video'), on = v.muted;
      setWantSound(on);
      if (on) { hush(box); loud = box; }
      v.muted = !on; setSoundBtn(box, on);
      v.play().catch(() => {});
      return;
    }
    const b = e.target.closest('[data-play]');
    if (b) {
      const id = b.dataset.play;
      b.outerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" title="YouTube" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    }
  };
  root.addEventListener('click', onClick);
  // Plegables del móvil: se abren con su altura real y avisan a las esquinas para que remidan
  const onFold = e => {
    const b = e.target.closest('[data-fold]');
    if (!b) return;
    const box = root.querySelector(`#${b.getAttribute('aria-controls')}`) || b.parentElement;
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', open);
    box.classList.toggle('is-open', open);
    if (box.classList.contains('pm__more')) {
      const h = box.scrollHeight;
      box.animate([{ height: open ? '0px' : `${h}px` }, { height: open ? `${h}px` : '0px' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }).finished.then(() => measure?.()).catch(() => {});
    }
    setTimeout(() => measure?.(), 60);
  };
  root.addEventListener('click', onFold);

  // Progreso y salto al siguiente proyecto
  const slot = setBarSlot(`<a class="bar__back" href="${backHref(p.world)}" data-cursor-ui>× ${tr('Cerrar', 'Close')}</a>
    <div class="switch switch--p" role="group" aria-label="${tr('Vista del proyecto', 'Project view')}">
      <button type="button" data-layout="carrete" data-cursor-ui>${vicon('carrete')}${tr('Carrete', 'Reel')}</button>
      <button type="button" data-layout="pagina" data-cursor-ui>${vicon('pagina')}${tr('Página', 'Page')}</button>
    </div>`);
  const track = root.querySelector('#ptrack'), art = root.querySelector('.p');
  const reelN = root.querySelector('#reel-n'), reelB = root.querySelector('#reel-b'), reelT = root.querySelector('#reel-t');
  const medias = [...root.querySelectorAll('.m')];
  reelT.textContent = String(medias.length).padStart(2, '0');
  // Proporción de cada medio como número: en Carrete el ancho sale del alto común
  medias.forEach(m => { const a = (m.style.aspectRatio || '').split('/').map(Number); m.style.setProperty('--ar', a[0] ? (a[0] / (a[1] || 1)).toFixed(4) : (m.classList.contains('m--narrow') ? .5625 : 1.7778)); });
  const smooth = smoothScroll(root);
  // Fotos y vídeos en WebGL: al moverse, se estiran hacia las esquinas; el texto, quieto
  const bend = createBend(root, { boxes: medias });
  // CARRETE: el mismo proyecto en horizontal, con el motor de la Cinta
  let over = 0, reelMax = 0;
  let flow = null;
  const makeFlow = () => createFlow(root, {
    axis: 'x', stiffness: 5.5, step: 620, min: 0, max: 0,
    onOver: d => { if (d > 0) over = Math.min(700, over + d); },
    onTap: e => {
      // Ronda 14: tocar ya no centra la pieza (daba saltos de una parte a otra)
    },
  });
  const blocks = [...art.children];
  var measure = () => { reelMax = Math.max(0, track.scrollWidth - root.clientWidth); flow?.setBounds(0, reelMax); bend?.measure(); };
  let shownL = false;
  const setLayout = (l, keep) => {
    // Al cambiar de vista se conserva la pieza que tenías delante
    let anchor = null;
    if (keep) { const c = root.clientWidth / 2, ch = root.clientHeight / 2; anchor = medias.map(m => { const r = m.getBoundingClientRect(); return { m, d: layout === 'carrete' ? Math.abs(r.left + r.width / 2 - c) : Math.abs(r.top + r.height / 2 - ch) }; }).sort((a, b) => a.d - b.d)[0]?.m; }
    layout = l;
    try { sessionStorage.setItem('p-layout3', l); } catch {}
    root.dataset.layout = l;
    slot.querySelectorAll('[data-layout]').forEach(b => { b.classList.toggle('is-active', b.dataset.layout === l); b.setAttribute('aria-pressed', b.dataset.layout === l); });
    playIcon(slot.querySelector(`[data-layout="${l}"]`), shownL ? 0 : 650);
    shownL = true;
    track.style.transform = ''; art.style.transform = '';
    blocks.forEach(b => { b.style.transform = ''; });
    // El motor horizontal solo existe en Carrete: en Página manda el scroll nativo
    flow?.destroy(); flow = l === 'carrete' ? makeFlow() : null;
    root.scrollTop = 0; over = 0;
    measure();
    if (anchor) goTo(anchor, true);
  };
  // Lleva una pieza al centro, en la vista que toque
  const goTo = (m, now) => {
    if (layout === 'carrete') { const x = m.getBoundingClientRect().left - track.getBoundingClientRect().left; flow.to(clamp(x + m.offsetWidth / 2 - root.clientWidth / 2, 0, reelMax), now); }
    else { const y = m.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - (root.clientHeight - m.offsetHeight) / 2; if (now || !smooth.to) root.scrollTop = Math.max(0, y); else smooth.to(y); }
  };
  slot.querySelectorAll('[data-layout]').forEach(b => b.addEventListener('click', () => { if (b.dataset.layout !== layout) setLayout(b.dataset.layout, true); }));
  const sheet = () => openContacts({ title: p.title, medias, current: nearest(), onPick: m => goTo(m) });
  const nearest = () => { const c = root.clientWidth / 2, ch = root.clientHeight / 2; let best = 0, bd = 1e9; medias.forEach((m, i) => { const r = m.getBoundingClientRect(), d = layout === 'carrete' ? Math.abs(r.left + r.width / 2 - c) : Math.abs(r.top + r.height / 2 - ch); if (d < bd) { bd = d; best = i; } }); return best; };
  // Ronda 14: sin botón de Contactos (la hoja se puede abrir aún con la tecla C)
  const onKey = e => { if (e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'c' || e.key === 'C') sheet(); };
  addEventListener('keydown', onKey);
  const onResize = () => { if (isNarrow() && layout === 'carrete') setLayout('pagina'); else measure(); };
  addEventListener('resize', onResize, { passive: true });
  const ro = new ResizeObserver(measure); ro.observe(track);
  const map = createScrollMap(root, [...root.querySelectorAll('.p > *:not(.p__head), .next')]);
  const nextEl = root.querySelector('#next');
  const nextBar = root.querySelector('#next-bar');
  let held = 0, armed = false, gone = false;
  let lastN = -1, lastOver = 0;
  const stop = ticker.add(dt => {
    const vw = root.clientWidth, vh = root.clientHeight;
    if (layout === 'carrete' && flow) {
      // --- Carrete: la tira avanza con el motor común; la velocidad la comba un poco ---
      const v = flow.update(dt), x = flow.pos;
      sv = v;
      track.style.transform = `translate3d(${(-x).toFixed(2)}px,0,0)`;
      // Con la velocidad, las fotos se estiran hacia las esquinas
      bend.update(v, 'x', dt);
      if (Math.abs(v) > .08) fxHide();
      const pr = reelMax > 0 ? clamp(x / reelMax, 0, 1) : 0;
      reelB.style.transform = `scaleX(${pr.toFixed(4)})`;
      const n = nearest();
      if (n !== lastN) { lastN = n; reelN.textContent = String(n + 1).padStart(2, '0'); }
      // Al final, seguir empujando llena la barra y pasa al siguiente proyecto
      if (over === lastOver) over = Math.max(0, over - dt * 520);
      lastOver = over;
      nextBar.style.transform = `scaleX(${(over / 620).toFixed(3)})`;
      nextEl.classList.toggle('is-near', pr > .9);
      if (over >= 620 && !gone) { gone = true; location.hash = nextEl.getAttribute('href'); }
      return;
    }
    const max = root.scrollHeight - root.clientHeight;
    const y = root.scrollTop;
    // Velocidad del scroll: publica el latido y mueve las imágenes dentro de sus marcos
    const raw = (y - lastY) / Math.max(dt, .001); lastY = y;
    sv = damp(sv, clamp(raw / 2400, -1.4, 1.4), 10, dt);
    pulse.v = sv; pulse.raw = raw;
    // Con la velocidad, las fotos se estiran hacia las esquinas
    bend.update(sv, 'y', dt);
    if (Math.abs(sv) > .08) fxHide();
    map.update();
    if (pclose) pclose.style.setProperty('--pr', (max > 0 ? clamp(y / max, 0, 1) : 0).toFixed(4));
    const start = nextEl.offsetTop - root.clientHeight;
    const q = clamp((y - start) / (nextEl.offsetHeight - root.clientHeight * .0 - 1), 0, 1);
    const pull = clamp((y - start) / Math.max(1, max - start), 0, 1);
    nextBar.style.transform = `scaleX(${pull})`;
    nextEl.classList.toggle('is-near', q > .02);
    if (pull > .3) armed = true;
    if (armed && pull > .985 && !gone) {
      held ||= performance.now();
      if (performance.now() - held > 350) { gone = true; location.hash = nextEl.getAttribute('href'); }
    } else held = 0;
  });
  setLayout(layout);
  // Desde el Lab se puede pedir que el proyecto abra ya la hoja de contactos
  let sheetT = 0;
  try { if (sessionStorage.getItem('p-sheet')) { sessionStorage.removeItem('p-sheet'); sheetT = setTimeout(sheet, 1100); } } catch {}

  return () => {
    stop();
    pclose?.remove();
    root.removeEventListener('click', onFold);
    clearTimeout(sheetT);
    flow?.destroy(); smooth.destroy?.(); ro.disconnect(); bend.destroy();
    removeEventListener('keydown', onKey); removeEventListener('resize', onResize);
    pulse.v = 0; pulse.raw = 0;
    map.destroy();
    offGesture?.(); io.disconnect(); ioFar.disconnect(); ioNear.disconnect(); clearTimeout(liveT); liveQ.clear();
    timers.forEach(clearInterval);
    players.forEach(pl => { try { pl.destroy(); } catch {} });
    root.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
    root.removeEventListener('click', onClick);
  };
}

// YouTube: la API se carga una sola vez y únicamente si hay un bucle visible
let ytReady;
function loadYT() {
  if (ytReady) return ytReady;
  ytReady = new Promise(res => {
    window.onYouTubeIframeAPIReady = () => res(window.YT);
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.append(s);
  });
  return ytReady;
}

function startLoop(el, players, timers) {
  if (el.dataset.on) return;
  el.dataset.on = '1';
  const start = +el.dataset.start, end = +el.dataset.end;
  loadYT().then(YT => {
    if (!el.isConnected) return;
    const pl = new YT.Player(el, {
      videoId: el.dataset.yt,
      host: 'https://www.youtube-nocookie.com',
      playerVars: { autoplay: 1, mute: 1, controls: 0, disablekb: 1, modestbranding: 1, rel: 0, playsinline: 1, start, iv_load_policy: 3 },
      events: {
        onReady: e => {
          e.target.mute();
          e.target.seekTo(start, true);
          e.target.playVideo();
        },
        onStateChange: e => {
          if (e.data === 1) pl.getIframe()?.parentElement?.classList.add('is-playing');
          if (e.data === 0) { e.target.seekTo(start, true); e.target.playVideo(); }
        },
      },
    });
    players.push(pl);
    timers.push(setInterval(() => {
      if (pl.getCurrentTime && pl.getCurrentTime() >= end) pl.seekTo(start, true);
    }, 200));
  });
}
