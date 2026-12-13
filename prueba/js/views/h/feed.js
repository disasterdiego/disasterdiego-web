// DESIGN · Feed que estalla. Empieza como la cuadrícula de Instagram: una portada por
// post. Con el scroll, la cuadrícula se separa en el espacio y salen las láminas que
// cada post llevaba detrás. Al tocar un post, sus láminas se ordenan en carrusel.
import { ticker, damp, clamp, lerp, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell } from './kit.js';
import { POSTS, ALL, esc, pad } from './des.js';

export function mountFeed(root) {
  const list = ALL.filter(s => !s.video);
  const { el, $ } = shell(root, 'feed', {
    gesture: 'y',
    kicker: 'Feed · 06 posts',
    hint: isNarrow() ? 'Desliza: la cuadrícula estalla · toca un post' : 'Rueda: la cuadrícula se separa en el espacio · clic en un post: sus láminas se ordenan · Esc vuelve',
    html: `<div class="fd__stage"><div class="fd__world" id="fd-world">${list.map((s, i) => `<figure class="fd__t" data-i="${i}" data-p="${s.post.i}"><img src="${s.thumb}" data-full="${s.src}" alt="" draggable="false"></figure>`).join('')}</div></div><p class="ds__meta"><span id="fd-k"></span><b id="fd-t">Feed</b><em id="fd-d"></em></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
  const T = [...el.querySelectorAll('.fd__t')].map((n, i) => ({ n, s: list[i], x: 0, y: 0, z: 0, r: 0, sc: 1, o: 1, ex: rnd(), ey: rnd(), ez: rnd(), er: rnd() }));
  const SPAN = 800, flow = createFlow(el, { axis: 'y', stiffness: 5, step: SPAN, min: 0, max: SPAN, snap: t => (t > SPAN * .5 ? SPAN : 0) });
  let sel = -1, mx = 0, my = 0;
  const pick = p => { sel = p; const po = POSTS[p]; $('#fd-t').textContent = po ? po.title : 'Feed'; $('#fd-d').textContent = po ? po.desc : ''; $('#fd-k').textContent = po ? `${po.n} · ${po.tag} · ${pad(po.slides.length)} láminas` : ''; if (po) T.forEach(t => { if (t.s.post.i === p) { const im = t.n.firstElementChild; if (im.dataset.full) { im.src = im.dataset.full; im.dataset.full = ''; } } }); el.classList.toggle('is-sel', p >= 0); };
  el.addEventListener('click', e => { const f = e.target.closest('.fd__t'); if (flow.dragging) return; if (f) pick(sel === +f.dataset.p ? -1 : +f.dataset.p); else if (!e.target.closest('a,button')) pick(-1); });
  const onKey = e => { if (e.key === 'Escape') pick(-1); };
  addEventListener('keydown', onKey);
  const mv = e => { const b = el.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - .5; my = (e.clientY - b.top) / b.height - .5; };
  addEventListener('pointermove', mv, { passive: true });
  let px = 0, py = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), e0 = clamp(flow.pos / SPAN, 0, 1), e = e0 * e0 * (3 - 2 * e0), W = el.clientWidth, H = el.clientHeight, narrow = isNarrow();
    const cols = 3, cw = Math.min(W * (narrow ? .29 : .15), H * .21), ch = cw * 1.25, gap = 6, gw = cols * cw + (cols - 1) * gap, rows = Math.ceil(POSTS.length / cols), gh = rows * ch + (rows - 1) * gap;
    px = damp(px, mx, 4, dt); py = damp(py, my, 4, dt);
    T.forEach(tl => {
      const p = tl.s.post.i, col = p % cols, row = Math.floor(p / cols), k = tl.s.k;
      // Cuadrícula: la portada delante, el resto del carrusel escondido detrás
      const gx = -gw / 2 + col * (cw + gap) + cw / 2, gy = -gh / 2 + row * (ch + gap) + ch / 2;
      let x = gx, y = gy, z = -k * 2, r = 0, sc = 1, o = k === 0 ? 1 : 0;
      // Estallada: cada lámina a su sitio en el espacio
      const xx = gx * 1.5 + tl.ex * W * .7, xy = gy * 1.3 + tl.ey * H * .6, xz = tl.ez * 900 - 150;
      x = lerp(x, xx, e); y = lerp(y, xy, e); z = lerp(z, xz, e); r = tl.er * 26 * e; o = lerp(o, 1, clamp(e * 3, 0, 1));
      if (sel >= 0) {
        if (p === sel) { const n = tl.s.post.slides.filter(s => !s.video).length, idx = tl.s.post.slides.filter(s => !s.video).indexOf(tl.s), bw = Math.min(H * .5, W * .6) * .8, g2 = 14; x = (idx - (n - 1) / 2) * (bw + g2) * (narrow ? .42 : .62); y = 0; z = 120 - Math.abs(idx - (n - 1) / 2) * 40; r = 0; sc = bw / cw * (narrow ? .55 : .74); o = 1; }
        else { z -= 500; o *= .18; }
      }
      const a = 1 - Math.exp(-7 * dt);
      tl.x += (x - tl.x) * a; tl.y += (y - tl.y) * a; tl.z += (z - tl.z) * a; tl.r += (r - tl.r) * a; tl.sc += (sc - tl.sc) * a; tl.o += (o - tl.o) * a;
      tl.n.style.width = `${cw}px`; tl.n.style.height = `${ch}px`;
      tl.n.style.transform = `translate3d(${(tl.x - cw / 2).toFixed(1)}px,${(tl.y - ch / 2).toFixed(1)}px,${tl.z.toFixed(1)}px) rotateY(${(tl.r + (reduced ? 0 : Math.sin(t * .5 + tl.ex * 9) * 3 * e)).toFixed(2)}deg) scale(${tl.sc.toFixed(3)})`;
      tl.n.style.opacity = tl.o.toFixed(3); tl.n.style.pointerEvents = tl.o > .4 ? '' : 'none';
    });
    $('#fd-world').style.transform = `rotateY(${(px * 14 * e).toFixed(2)}deg) rotateX(${(-py * 9 * e).toFixed(2)}deg)`;
    pulse.v = vel;
  });
  return () => { stop(); flow.destroy(); removeEventListener('keydown', onKey); removeEventListener('pointermove', mv); };
}
