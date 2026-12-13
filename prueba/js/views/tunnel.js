// DESIGN · Túnel: las fotos de los posts, sueltas y rectas, flotando alrededor de un túnel
// infinito. Unas 20 a la vez. Rueda o pellizco = avanzar / retroceder; el ratón orienta la
// cámara y las fotos que tiene cerca se le acercan un poco. Lo que cae en las esquinas se
// estira hacia fuera, más al avanzar rápido (como en el resto de la web).
// Tocar una foto abre su post.
import { DESIGN } from '../data.js';
import { setCursorLabel } from '../main.js';
import { ticker, damp, mod, clamp, opt, bindDrag, isNarrow, finePointer, reduced } from '../lib.js';
import { edgeAmt, edgeFwd, quadCSS, persp } from '../warp.js';
import { tr, L } from '../i18n.js';

const isVideo = u => u.endsWith('.mp4') || u.includes('/video/upload/');
const thumb = (u, w) => (isVideo(u) ? u.replace(/\.mp4$/i, '.jpg') : opt(u, w));
const pad = n => String(n).padStart(2, '0');

export function mountTunnel(host, { open, index }) {
  // Primero todas las portadas, luego las segundas fotos… así los proyectos se mezclan
  const items = [];
  const max = Math.max(...DESIGN.map(d => d.slides.length));
  for (let k = 0; k < max; k++) DESIGN.forEach((d, i) => { if (d.slides[k]) items.push({ src: d.slides[k], i, k }); });
  const n = items.length;
  host.insertAdjacentHTML('beforeend', `<div class="tn" id="tn" data-gesture="z">
    <div class="tn__cam"><div class="tn__space">${items.map((it, j) => `<button type="button" class="tn__i" data-j="${j}"><img src="${thumb(it.src, 520)}" data-k="${it.k}" alt="" draggable="false" onerror="this.parentNode.classList.add('is-broken')"></button>`).join('')}</div></div>
    <p class="tn__name" id="tn-name"></p>
    <div class="tn__lens" id="tn-lens" aria-hidden="true">${[0, 1].map(() => `<svg viewBox="0 0 1000 1000"><circle class="tn__ring" cx="500" cy="500" r="492"/><g class="tn__ticks">${Array.from({ length: 120 }, (_, t) => `<line x1="500" y1="${t % 5 ? 14 : 8}" x2="500" y2="${t % 5 ? 30 : 46}" transform="rotate(${t * 3} 500 500)"/>`).join('')}</g><circle class="tn__iris" cx="500" cy="500" r="440"/></svg>`).join('')}<span class="tn__read is-l"></span><span class="tn__read is-r"></span></div>
    <button type="button" class="tn__toggle" id="tn-toggle" data-cursor-ui aria-pressed="true">◎ ${tr('Lente', 'Lens')}</button>
    <div class="dguide dguide--tn" aria-hidden="true"><span class="dguide__g is-z"><i><b></b></i><small>${isNarrow() ? tr('Desliza para avanzar', 'Swipe to move in') : tr('Rueda o pellizca para avanzar', 'Scroll or pinch to move in')}</small></span><span class="dguide__g is-t"><i><b></b></i><small>${tr('Toca una foto', 'Tap a photo')}</small></span></div>
  </div>`);
  const tn = host.querySelector('#tn'), name = host.querySelector('#tn-name');
  const els = [...tn.querySelectorAll('.tn__i')];
  // Unas 20 fotos a la vez (ronda 11): más juntas y se ven desde más lejos
  const GAP = isNarrow() ? 200 : 170, LEN = n * GAP, NEAR = 700, FAR = Math.min(LEN - GAP, GAP * 20), PERS = 700;
  // Ronda 13: sin perspectiva de CSS. Cada foto se proyecta aquí (misma cámara de 700 px y
  // mismo giro con el ratón) y lleva sus cuatro esquinas a pantalla con una matrix3d; al
  // avanzar rápido, las esquinas se estiran con la fórmula de toda la web. Todo en la GPU.
  const sz = els.map(b => [b.offsetWidth, b.offsetHeight]);
  const ro = new ResizeObserver(es => es.forEach(e => { const j = els.indexOf(e.target); if (j >= 0) sz[j] = [e.target.offsetWidth, e.target.offsetHeight]; }));
  els.forEach(b => { b.style.transformOrigin = '0 0'; ro.observe(b); });
  // Cada foto en su sitio alrededor del eje (ángulo áureo, radio con algo de azar fijo)
  const pos = items.map((_, j) => {
    const a = j * 2.39996, r = .5 + ((j * 7919) % 97) / 97 * .72;
    return { a, r, rot: 0, ax: 0, ay: 0, az: 0 };
  });
  // Encuadre original: cada tarjeta toma la proporción de su foto (misma superficie)
  els.forEach(b => {
    const im = b.querySelector('img');
    const fit = () => { const r = im.naturalWidth / im.naturalHeight; if (r) { b.style.setProperty('--k', Math.sqrt(r / .8).toFixed(3)); b.classList.add('is-fit'); } };
    if (im.complete && im.naturalWidth) fit(); else im.addEventListener('load', fit, { once: true });
  });
  let z = -GAP * .4, tz = z, ox = 0, oy = 0, tox = 0, toy = 0, mx = 0, my = 0, tmx = 0, tmy = 0, hover = -1, zv = 0, cx = -1e4, cy = -1e4;
  const used = () => tn.classList.add('is-used');
  // Micrográficos de lente a los lados: giran con la profundidad; se pueden quitar
  const lens = tn.querySelector('#tn-lens'), toggle = tn.querySelector('#tn-toggle');
  const ticks = [...lens.querySelectorAll('.tn__ticks')], iris = [...lens.querySelectorAll('.tn__iris')], txt = [...lens.querySelectorAll('.tn__read')];
  let lensOn = true;
  try { lensOn = localStorage.getItem('dd-tn-lens') !== '0'; } catch {}
  const setLensOn = on => { lensOn = on; lens.hidden = !on; toggle.setAttribute('aria-pressed', on); toggle.classList.toggle('is-off', !on); try { localStorage.setItem('dd-tn-lens', on ? '1' : '0'); } catch {} };
  setLensOn(lensOn);
  toggle.addEventListener('click', () => setLensOn(!lensOn));
  // Ir a un proyecto desde el índice: la cámara vuela hasta su portada
  const go = i => { const d = mod(i * GAP - tz, LEN); tz += d > LEN / 2 ? d - LEN : d; tz -= GAP * 2.2; };

  const onWheel = e => {
    e.preventDefault();
    used();
    // Pellizco del trackpad llega como rueda con Ctrl: acercar = avanzar
    // Cualquier dirección del trackpad mueve por el túnel (nunca se sale de las fotos)
    if (e.ctrlKey) tz -= e.deltaY * 9;
    else tz += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 1.6;
  };
  tn.addEventListener('wheel', onWheel, { passive: false });
  const offDrag = bindDrag(tn, {
    onMove: (dx, dy) => { used(); tz -= (Math.abs(dy) >= Math.abs(dx) ? dy : -dx) * 3.2; },
    onTap: e => { const b = pick(e.clientX, e.clientY); if (b) { const it = items[+b.dataset.j]; open(it.i, b.querySelector('img'), it.k, 0); } },
  });
  let px = -1e4, py = -1e4;
  const onMove = e => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; } };
  addEventListener('pointermove', onMove, { passive: true });
  const label = j => `${pad(items[j].i + 1)} ${L(DESIGN[items[j].i], 'title')}`;
  // Se puede tocar cualquier foto que se vea: si hay varias bajo el dedo, gana la más nítida.
  // El punto se pasa antes a su sitio real (las esquinas estiran lo que ves)
  const pick = (x, y) => {
    const under = document.elementsFromPoint(x, y).map(q => q.closest?.('.tn__i')).filter((b, k, a) => b && a.indexOf(b) === k && +b.style.opacity > .3);
    return under.sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0] || null;
  };
  const setHover = j => {
    if (j === hover) return;
    hover = j;
    if (finePointer) setCursorLabel(j >= 0 ? label(j) : '');
  };
  tn.addEventListener('pointerleave', () => { px = py = -1e4; setHover(-1); });
  const onKey = e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { tz += (e.key === 'ArrowUp' ? 1 : -1) * GAP; used(); }
  };
  addEventListener('keydown', onKey);

  let near = -1, hoverT = 0;
  const stop = ticker.add(dt => {
    const pz = z;
    z = damp(z, tz, 3.2, dt);
    zv = damp(zv, Math.abs(z - pz) / Math.max(dt, .001), 8, dt);
    // Esquinas: solo al avanzar
    const k = edgeAmt(zv / 3200, 0, 1);
    const TW = tn.clientWidth, TH = tn.clientHeight, CX = TW / 2, CY = TH / 2;
    // Ratón: para el imán y para saber qué foto señala
    if (px > -1e3) {
      const b = tn.getBoundingClientRect();
      cx = px - b.left - b.width / 2; cy = py - b.top - b.height / 2;
      hoverT -= dt;
      if (hoverT <= 0) { hoverT = .08; const hb = pick(px, py); setHover(hb ? +hb.dataset.j : -1); }
    } else { cx = cy = -1e4; }
    tox = damp(tox, 0, .6, dt); toy = damp(toy, 0, .6, dt);
    mx = damp(mx, finePointer ? tmx : 0, 3, dt); my = damp(my, finePointer ? tmy : 0, 3, dt);
    ox = damp(ox, tox - mx * 160, 5, dt); oy = damp(oy, toy - my * 120, 5, dt);
    const W = innerWidth, H = innerHeight, rx = W * (isNarrow() ? .36 : .42), ry = H * (isNarrow() ? .3 : .38);
    // Giro de la cámara con el ratón (antes rotateX/rotateY del espacio)
    const RM = new DOMMatrix().rotateAxisAngleSelf(1, 0, 0, my * 6).rotateAxisAngleSelf(0, 1, 0, mx * -8);
    let best = -1, bd = 1e9;
    for (let j = 0; j < n; j++) {
      const el = els[j];
      // Distancia por delante de la cámara (0 = pegada, sigue sin fin)
      const d = mod(j * GAP - z, LEN);
      const vis = d < FAR;
      if (el.hidden === vis) el.hidden = !vis;
      if (!vis) continue;
      const p = pos[j];
      const x0 = Math.cos(p.a) * rx * p.r + ox, y0 = Math.sin(p.a) * ry * p.r + oy;
      // Dónde cae en pantalla (perspectiva de 700 px: escala 700 / d)
      const sc = PERS / Math.max(d - p.az, 60);
      const X = (x0 + p.ax) * sc, Y = (y0 + p.ay) * sc;
      // Imán: si el ratón está cerca, la foto se le acerca (de lado y hacia ti)
      const md = Math.hypot(cx - X, cy - Y), R = isNarrow() ? 0 : 300;
      const pull = finePointer && md < R ? (1 - md / R) ** 2 : 0;
      p.ax = damp(p.ax, pull * (cx - X) * .32 / sc, 4, dt);
      p.ay = damp(p.ay, pull * (cy - Y) * .32 / sc, 4, dt);
      p.az = damp(p.az, pull * 150, 4, dt);
      const x = x0 + p.ax, y = y0 + p.ay, zz = NEAR - d + p.az;
      // Ronda 14: se apagan antes de llegar a la cámara (no pasan por encima, enormes)
      const op = clamp((FAR - d) / (GAP * 3.5), 0, 1) * clamp((d - p.az - 560) / 320, 0, 1);
      // Cuatro esquinas: en el espacio, giradas, proyectadas y (al avanzar) estiradas
      const [w, h] = sz[j];
      let bad = false;
      const q = [[0, 0], [w, 0], [w, h], [0, h]].map(([u, v]) => {
        const lx = x + u - w / 2, ly = y + v - h / 2;
        const X = RM.m11 * lx + RM.m21 * ly + RM.m31 * zz, Y = RM.m12 * lx + RM.m22 * ly + RM.m32 * zz, Z = RM.m13 * lx + RM.m23 * ly + RM.m33 * zz;
        const [sx, sy, dz] = persp([CX + X, CY + Y, Z], PERS, CX, CY);
        if (dz < 40) bad = true;
        const [wx, wy] = k > .004 ? edgeFwd(sx, sy, k, TW, TH) : [sx, sy];
        return [wx - CX, wy - CY];
      });
      if (bad || op <= 0) { el.style.opacity = '0'; el.style.pointerEvents = 'none'; if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; continue; }
      if (el.style.visibility) el.style.visibility = '';
      el.style.transform = quadCSS(w, h, q);
      el.style.opacity = op.toFixed(3);
      el.style.zIndex = String(Math.round(FAR - d));
      // Las que pasan pegadas a la cámara son enormes y casi transparentes: no tapan los clics
      el.style.pointerEvents = op > .3 ? 'auto' : 'none';
      if (d > 560 && d < bd) { bd = d; best = j; }
    }
    // El nombre del proyecto más cercano, discreto, abajo en el centro
    const show = hover >= 0 ? hover : best;
    if (show !== near) { near = show; name.textContent = show >= 0 ? label(show) : ''; if (show >= 0) index?.setActive(items[show].i); }
    if (lensOn) {
      const v = Math.min(Math.abs(tz - z) / 900, 1);
      ticks.forEach((t, q) => t.setAttribute('transform', `rotate(${((q ? -z : z) * .02).toFixed(2)} 500 500)`));
      iris.forEach(c => c.setAttribute('r', (440 - v * 60).toFixed(1)));
      txt.forEach((t, q) => { t.textContent = q ? `${pad(mod(Math.round(z / GAP), n) + 1)}/${n}` : `F/${(1.4 + v * 6).toFixed(1)}`; });
    }
  });

  return { go, off: () => {
    stop(); offDrag(); setCursorLabel(''); ro.disconnect();
    tn.removeEventListener('wheel', onWheel);
    removeEventListener('pointermove', onMove);
    removeEventListener('keydown', onKey);
  } };
}
