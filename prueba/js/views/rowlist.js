// ADVERTISING · Row (ronda 14): los nombres de los proyectos, grandes, en una lista vertical
// que no se acaba nunca (rueda, arrastre o dedo). Al pasar por un nombre, su foto aparece
// junto al cursor y lo sigue con algo de retraso; al cambiar de nombre, la foto se funde con
// la siguiente. Tocar abre el proyecto. El índice lateral lleva la lista hasta ese proyecto.
import { PROJECTS } from '../data.js';
import { ticker, damp, mod, opt, esc, finePointer, reduced, isNarrow, clamp } from '../lib.js';
import { carryTo } from '../main.js';
import { L } from '../i18n.js';

const pad = n => String(n).padStart(2, '0');

export function mountRowList(root, { index } = {}) {
  // Prueba v3: en el móvil la lista de nombres no tenía efecto; aquí, rueda de portadas
  if (!finePointer || isNarrow()) return mountRowCards(root, { index });
  const list = PROJECTS.advertising, n = list.length;
  root.insertAdjacentHTML('beforeend', `<div class="rw" data-gesture="y">
    <div class="rw__track"></div>
    <div class="rw__pv" aria-hidden="true"><img alt=""><img alt=""></div>
  </div>`);
  const el = root.querySelector('.rw'), track = el.querySelector('.rw__track');
  const pv = el.querySelector('.rw__pv'), imgs = [...pv.querySelectorAll('img')];
  // Las portadas se descargan ya: así aparecen al momento
  list.forEach(p => { const im = new Image(); im.src = opt(p.cover, 900); });

  // Copias suficientes para cubrir la pantalla por arriba y por abajo
  let rows = [], rowH = 100, H = 1, copies = 3;
  const build = () => {
    H = el.clientHeight;
    track.innerHTML = '';
    const probe = document.createElement('a');
    probe.className = 'rw__i'; probe.innerHTML = '<span class="rw__t">M</span>';
    track.append(probe); rowH = probe.offsetHeight || 100; probe.remove();
    copies = Math.max(2, Math.ceil((H + rowH * 2) / (rowH * n)) + 1);
    rows = [];
    for (let c = 0; c < copies; c++) list.forEach((p, i) => {
      const a = document.createElement('a');
      a.className = 'rw__i'; a.href = `#/p/${p.id}`; a.dataset.i = i; a.setAttribute('data-cursor-ui', '');
      a.innerHTML = `<span class="rw__n">${pad(i + 1)}</span><span class="rw__t">${esc(p.title)}</span><span class="rw__m">${esc(L(p, 'cat') || p.cat)} · ${esc(p.date)}</span>`;
      track.append(a); rows.push({ a, i, k: c * n + i });
    });
  };
  build();

  let y = 0, ty = 0, v = 0, hov = -1, shown = -1, px = innerWidth / 2, py = innerHeight / 2, cx = px, cy = py, cur = 0, pa = 0;
  const onWheel = e => { e.preventDefault(); ty += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 32 : 1); };
  el.addEventListener('wheel', onWheel, { passive: false });
  let down = null, moved = false;
  const dn = e => { down = { y: e.clientY, ty }; moved = false; };
  const mv = e => {
    px = e.clientX; py = e.clientY;
    if (down) { const d = e.clientY - down.y; if (Math.abs(d) > 6) moved = true; ty = down.ty - d * 1.4; }
  };
  const up = () => { down = null; };
  el.addEventListener('pointerdown', dn);
  addEventListener('pointermove', mv, { passive: true });
  addEventListener('pointerup', up);
  el.addEventListener('click', e => {
    const a = e.target.closest('.rw__i');
    if (!a) return;
    e.preventDefault();
    if (moved) return;
    const r = pv.getBoundingClientRect();
    if (shown >= 0 && pa > .5) carryTo(a.getAttribute('href'), r, opt(list[+a.dataset.i].cover, 900));
    else location.hash = a.getAttribute('href');
  });
  const over = e => { const a = e.target.closest?.('.rw__i'); hov = a ? +a.dataset.i : -1; index?.setActive(hov); };
  el.addEventListener('pointerover', over);
  el.addEventListener('pointerleave', () => { hov = -1; });
  const onResize = () => build();
  addEventListener('resize', onResize);

  const stop = ticker.add(dt => {
    const py0 = y;
    y = damp(y, ty, reduced ? 30 : 6, dt);
    v = damp(v, (y - py0) / Math.max(dt, .001), 8, dt);
    const total = rowH * n * copies, off = mod(y, rowH * n);
    for (const r of rows) {
      let yy = r.k * rowH - off;
      yy = mod(yy + rowH * 2, total) - rowH * 2;
      const mid = (yy + rowH / 2 - H / 2) / (H / 2);
      r.a.style.transform = `translate3d(0,${yy.toFixed(1)}px,0) skewY(${(-v / 900).toFixed(2)}deg)`;
      r.a.style.opacity = (1 - Math.min(1, Math.abs(mid)) ** 3 * .85).toFixed(3);
      r.a.classList.toggle('is-on', r.i === hov);
    }
    // Foto del proyecto junto al cursor (con algo de retraso) y fundido al cambiar
    if (finePointer) {
      cx = damp(cx, px, 9, dt); cy = damp(cy, py, 9, dt);
      pa = damp(pa, hov >= 0 ? 1 : 0, hov >= 0 ? 10 : 7, dt);
      if (hov >= 0 && hov !== shown) {
        shown = hov; cur = 1 - cur;
        imgs[cur].src = opt(list[hov].cover, 900);
        imgs[cur].classList.add('is-on'); imgs[1 - cur].classList.remove('is-on');
      }
      const tilt = Math.max(-8, Math.min(8, (px - cx) * .04));
      pv.style.opacity = pa.toFixed(3);
      pv.style.transform = `translate3d(${(cx + 28).toFixed(1)}px,${(cy - 90).toFixed(1)}px,0) rotate(${tilt.toFixed(2)}deg) scale(${(.85 + pa * .15).toFixed(3)})`;
    }
  });

  return {
    focus(i) { if (i < 0) return; const want = i * rowH - H / 2 + rowH / 2; const d = mod(want - ty, rowH * n); ty += d > rowH * n / 2 ? d - rowH * n : d; },
    destroy() {
      stop(); el.removeEventListener('wheel', onWheel);
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('resize', onResize);
      el.remove();
    },
  };
}

// ---------- Prueba v3 · Row en el móvil: rueda de portadas ----------
// Las portadas apiladas en vertical, como un tarjetero que gira: la del centro, grande y
// nítida, con su nombre encima en negativo; las demás se inclinan hacia atrás. El dedo la
// arrastra con inercia y siempre se para en una. El fondo toma el color de la portada.
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@*+=/';
function mountRowCards(root, { index } = {}) {
  const list = PROJECTS.advertising, n = list.length;
  root.insertAdjacentHTML('beforeend', `<div class="rwm" data-gesture="y">
    <div class="rwm__bg" aria-hidden="true"><img alt=""><img alt=""></div>
    <div class="rwm__stack">${list.map((p, i) => `<a class="rwm__c" href="#/p/${p.id}" data-i="${i}" aria-label="${esc(p.title)}"><img src="${opt(p.cover, 700)}" alt="" decoding="async"${i > 2 && i < n - 2 ? ' loading="lazy"' : ''}><span class="rwm__cap"><span>${pad(i + 1)} · ${esc(L(p, 'cat') || p.cat)}</span><span>${esc(p.date)}</span></span></a>`).join('')}</div>
    <div class="rwm__t is-top" aria-hidden="true"><span></span></div>
    <div class="rwm__dots" aria-hidden="true">${list.map(() => '<i></i>').join('')}</div>
  </div>`);
  const el = root.querySelector('.rwm'), cards = [...el.querySelectorAll('.rwm__c')];
  const bg = [...el.querySelectorAll('.rwm__bg img')], tEl = el.querySelector('.rwm__t span');
  const dots = [...el.querySelectorAll('.rwm__dots i')];
  let cw = 300, ch = 375;
  const size = () => {
    const H = el.clientHeight || innerHeight;
    cw = Math.min(innerWidth * .74, 340, (H - 250) * .8); ch = cw * 1.25;
    el.style.setProperty('--cw', `${cw}px`); el.style.setProperty('--ch', `${ch}px`);
  };
  size();
  addEventListener('resize', size);

  let pos = 0, target = 0, vel = 0, down = null, moved = false, active = -1, cur = 0, scr = null;
  try { const s = +sessionStorage.getItem('rwm-pos'); if (s >= 0 && s < n) pos = target = s; } catch {}
  const scramble = text => {
    cancelAnimationFrame(scr);
    if (reduced) { tEl.textContent = text; return; }
    const t0 = performance.now(), dur = 420;
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / dur), k = Math.floor(p * text.length);
      tEl.textContent = text.slice(0, k) + [...text.slice(k)].map(c => (c === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('').slice(0, Math.max(0, Math.round((text.length - k) * (1 - p * .3))));
      if (p < 1) scr = requestAnimationFrame(tick); else tEl.textContent = text;
    };
    tick();
  };
  const setActive = i => {
    if (i === active) return;
    active = i;
    const p = list[i];
    scramble(p.title.length > 16 ? `${p.title.slice(0, 15)}…` : p.title);
    dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
    cur = 1 - cur; bg[cur].src = opt(p.cover, 400);
    bg[cur].classList.add('is-on'); bg[1 - cur].classList.remove('is-on');
    index?.setActive(i);
    try { sessionStorage.setItem('rwm-pos', i); } catch {}
    if (down) navigator.vibrate?.(6);
  };

  let samples = [];
  const dn = e => { down = { y: e.clientY, pos: target }; moved = false; samples = [[e.clientY, performance.now()]]; el.setPointerCapture?.(e.pointerId); };
  const mv = e => {
    if (!down) return;
    const d = e.clientY - down.y;
    if (Math.abs(d) > 6) moved = true;
    target = down.pos - d / (ch * .55);
    samples.push([e.clientY, performance.now()]); if (samples.length > 5) samples.shift();
  };
  const up = () => {
    if (!down) return;
    const a = samples[0], b = samples[samples.length - 1], dt = Math.max(16, b[1] - a[1]);
    const v = -(b[0] - a[0]) / dt * 1000 / (ch * .55); // tarjetas por segundo
    target = Math.round(target + clamp(v * .22, -4, 4));
    down = null;
  };
  el.addEventListener('pointerdown', dn);
  el.addEventListener('pointermove', mv);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  let wheelT = 0;
  const onWheel = e => { e.preventDefault(); const now = performance.now(); if (now - wheelT < 260) return; wheelT = now; target = Math.round(target) + Math.sign(e.deltaY || e.deltaX); };
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('click', e => {
    const a = e.target.closest('.rwm__c');
    e.preventDefault();
    if (!a || moved) return;
    const i = +a.dataset.i, d = mod(i - pos + n / 2, n) - n / 2;
    if (Math.abs(d) > .4) { target = Math.round(target + d); return; }
    // La portada viaja hasta ser la cabecera del proyecto
    carryTo(a.getAttribute('href'), a.getBoundingClientRect(), opt(list[i].cover, 900));
  });

  const stop = ticker.add(dt => {
    const p0 = pos;
    pos = down ? damp(pos, target, 22, dt) : damp(pos, target, reduced ? 30 : 7.5, dt);
    vel = damp(vel, (pos - p0) / Math.max(dt, .001), 10, dt);
    for (let i = 0; i < n; i++) {
      const d = mod(i - pos + n / 2, n) - n / 2, ad = Math.abs(d);
      const y = Math.sign(d) * (1 - Math.exp(-ad * .95)) * ch * .78;
      const z = -ad * 140, rx = clamp(-d * 24, -70, 70), s = 1 - Math.min(ad, 3) * .05;
      const c = cards[i];
      c.style.transform = `translate3d(0,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) scale(${s.toFixed(3)})`;
      c.style.opacity = ad > 2.8 ? 0 : (1 - Math.max(0, ad - 1.2) * .55).toFixed(3);
      c.style.zIndex = 100 - Math.round(ad * 10);
    }
    // El nombre se inclina con la velocidad, como si lo arrastrara el viento de la rueda
    tEl.style.transform = `skewX(${clamp(vel * -2.2, -14, 14).toFixed(2)}deg)`;
    setActive(mod(Math.round(pos), n));
  });

  return {
    focus(i) { if (i < 0) return; const d = mod(i - target + n / 2, n) - n / 2; target = Math.round(target + d); },
    destroy() {
      stop(); cancelAnimationFrame(scr);
      removeEventListener('resize', size);
      el.remove();
    },
  };
}
