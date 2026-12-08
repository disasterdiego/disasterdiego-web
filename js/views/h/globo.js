// DESIGN · Globo. Las láminas forran una esfera que se gira con la mano y sigue por
// inercia. La que queda de frente se despega un poco; con la rueda, la cámara entra en
// ella hasta que ocupa la pantalla.
import { ticker, damp, clamp, reduced, isNarrow } from '../../lib.js';
import { pulse } from '../../flow.js';
import { shell } from './kit.js';
import { ALL, esc, pad } from './des.js';

export function mountGlobo(root) {
  const list = ALL.filter(s => !s.video).slice(0, isNarrow() ? 26 : 36), n = list.length;
  const { el, $ } = shell(root, 'globo', {
    kicker: `Globo · ${pad(n)} láminas`,
    hint: isNarrow() ? 'Gira con el dedo · pellizca o toca para entrar' : 'Arrastra y suelta: sigue girando · rueda para entrar en la lámina de delante',
    html: `<div class="gb__stage" id="gb-stage"><div class="gb__ball" id="gb-ball">${list.map((s, i) => `<figure class="gb__t" data-i="${i}"><img src="${s.thumb}" data-full="${s.src}" alt="" draggable="false"></figure>`).join('')}</div></div><p class="ds__meta"><span id="gb-k"></span><b id="gb-t"></b></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const ball = $('#gb-ball'), tiles = [...ball.children];
  // Reparto uniforme sobre la esfera (espiral de Fibonacci), dejando libres los polos
  const P = tiles.map((_, i) => { const y = 1 - (i + .5) / n * 2, lat = Math.asin(y * .86), lon = i * 2.39996; return { lat, lon }; });
  let ry = .4, rx = -.1, vy = .25, vx = 0, down = false, lx = 0, ly = 0, zoom = 0, zt = 0, front = -1, moved = 0;
  const dn = e => { if (e.button || e.target.closest('a,button')) return; down = true; moved = 0; lx = e.clientX; ly = e.clientY; vy = vx = 0; try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('is-dragging'); };
  const mv = e => { if (!down) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy); ry += dx * .005; rx = clamp(rx - dy * .004, -.9, .9); vy = dx * .3; vx = -dy * .2; };
  const up = () => { if (!down) return; down = false; el.classList.remove('is-dragging'); if (moved < 6) zt = zt > .5 ? 0 : 1; };
  el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const onWheel = e => { e.preventDefault(); zt = clamp(zt + e.deltaY * .0022, 0, 1); };
  el.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => { if (e.key === 'ArrowRight') vy -= 2.2; else if (e.key === 'ArrowLeft') vy += 2.2; else if (e.key === 'Enter') zt = zt > .5 ? 0 : 1; else if (e.key === 'Escape') zt = 0; };
  addEventListener('keydown', onKey);
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const W = el.clientWidth, H = el.clientHeight, R = Math.min(W, H) * (isNarrow() ? .46 : .4), tw = R * .36;
    if (!down) {
      ry += vy * dt; rx = clamp(rx + vx * dt, -.9, .9); const f = Math.exp(-(zt > .3 ? 4 : .9) * dt); vy *= f; vx *= f;
      // Entrando, la esfera se orienta sola hacia la lámina de delante
      if (zt > .05 && front >= 0) { const p = P[front]; let d = (-p.lon - ry) % (Math.PI * 2); d = ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI; ry += d * Math.min(1, dt * 5 * zt); rx += (p.lat - rx) * Math.min(1, dt * 5 * zt); }
      else if (Math.abs(vy) < .12 && !reduced) vy = .12 * Math.sign(vy || 1);
    }
    zoom = damp(zoom, zt, 5, dt);
    let best = -2, bi = -1;
    P.forEach((p, i) => {
      // Normal de la lámina tras girar: cuánto mira a cámara
      const a = p.lon + ry, cz = Math.cos(p.lat) * Math.cos(a), sy = Math.sin(p.lat), z = cz * Math.cos(rx) + sy * Math.sin(rx);
      if (z > best) { best = z; bi = i; }
      p.z = z;
    });
    if (bi !== front && zoom < .5) { front = bi; const s = list[bi]; $('#gb-k').textContent = `${s.post.n} · ${s.post.tag} · ${pad(s.k + 1)} / ${pad(s.post.slides.length)}`; $('#gb-t').textContent = s.post.title; const im = tiles[bi].firstElementChild; if (im.dataset.full) { im.src = im.dataset.full; im.dataset.full = ''; } }
    tiles.forEach((el2, i) => {
      const p = P[i], isF = i === front, pop = isF ? 26 + zoom * 40 : 0;
      el2.style.width = `${tw}px`;
      el2.style.transform = `rotateY(${p.lon.toFixed(4)}rad) rotateX(${(-p.lat).toFixed(4)}rad) translateZ(${(R + pop).toFixed(1)}px)`;
      el2.style.opacity = (p.z < -.15 ? .16 : .35 + .65 * clamp((p.z + .15) / .9, 0, 1)) * (isF ? 1 : 1 - zoom * .85); el2.style.zIndex = isF ? 5 : 1;
      el2.classList.toggle('is-front', isF);
    });
    // La cámara entra: el escenario crece hasta que la lámina de delante llena el alto
    const s = 1 + zoom * (H * .8 / (tw * 1.25) - 1);
    ball.style.transform = `translateZ(${(-R * 1.0).toFixed(1)}px) scale(${s.toFixed(4)}) rotateX(${rx.toFixed(4)}rad) rotateY(${ry.toFixed(4)}rad)`;
    pulse.v = clamp(vy * .25, -1.2, 1.2);
  });
  return () => { stop(); el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey); pulse.v = 0; };
}
