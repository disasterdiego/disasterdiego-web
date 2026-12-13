// DESIGN · Órbita 2. La órbita de la primera ronda, en 3D de verdad: las láminas giran
// alrededor del logotipo de cromo (el de Blender), con profundidad de campo (lo que no
// está delante se desenfoca) y un suelo que las refleja.
import { ticker, damp, clamp, mod, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { createHead } from '../../head3d.js';
import { shell } from './kit.js';
import { POSTS, postTabs, tabs, esc, pad } from './des.js';

const STEP = 300;
export function mountOrbita2(root) {
  const { el, $ } = shell(root, 'orbita2', {
    gesture: 'x',
    kicker: 'Órbita · profundidad de campo y reflejo',
    hint: isNarrow() ? 'Desliza para girar la órbita' : 'Rueda o arrastra: la órbita gira · solo lo de delante está enfocado · ↑ ↓ cambia de post',
    html: `${postTabs()}<div class="o2__stage"><div class="o2__ring" id="o2-ring"></div><div class="o2__ring o2__ring--r" id="o2-refl" aria-hidden="true"></div></div><canvas class="o2__head" id="o2-head"></canvas><p class="ds__meta"><span id="o2-k"></span><b id="o2-t"></b><em id="o2-d"></em></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const ring = $('#o2-ring'), refl = $('#o2-refl'), hc = $('#o2-head');
  let cards = [], rc = [], n = 1, post = POSTS[0], head = null, alive = true;
  createHead(hc, { materials: ['chrome'] }).then(h => { if (!alive) { h?.destroy(); return; } head = h; }).catch(() => {});
  const flow = createFlow(el, { axis: 'x', stiffness: 5, step: STEP, snap: t => Math.round(t / STEP) * STEP });
  const T = tabs(el, p => { post = p; n = p.slides.length; const html = p.slides.map(s => `<figure class="o2__c"><img src="${s.src}" alt="" draggable="false"></figure>`).join(''); ring.innerHTML = html; refl.innerHTML = html; cards = [...ring.children]; rc = [...refl.children]; flow.to(0, true); $('#o2-t').textContent = p.title; $('#o2-d').textContent = p.desc; });
  const onKey = e => { if (e.key === 'ArrowDown') { e.stopPropagation(); e.preventDefault(); T.set(T.i + 1); } else if (e.key === 'ArrowUp') { e.stopPropagation(); e.preventDefault(); T.set(T.i - 1); } };
  addEventListener('keydown', onKey, true);
  let shown = -1, yaw = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), turn = flow.pos / STEP, W = el.clientWidth, H = el.clientHeight, narrow = isNarrow();
    const ch = H * (narrow ? .26 : .34), cw = ch * .8, R = Math.max(cw * 1.5, (n * cw * 1.12) / (Math.PI * 2));
    refl.style.setProperty('--rh', `${(ch + 10).toFixed(0)}px`);
    const cur = mod(Math.round(turn), n);
    if (cur !== shown) { shown = cur; $('#o2-k').textContent = `${post.tag} · lámina ${pad(cur + 1)} / ${pad(n)}`; }
    cards.forEach((c, i) => {
      const a = (i - turn) / n * Math.PI * 2, z = Math.cos(a), x = Math.sin(a);
      const tr = `translate3d(${(x * R - cw / 2).toFixed(1)}px,${(-ch / 2).toFixed(1)}px,${(z * R - R).toFixed(1)}px) rotateY(${a.toFixed(4)}rad)`;
      // Profundidad de campo: el foco está en la lámina de delante
      const blur = reduced ? 0 : (1 - z) * 5.5 + Math.abs(vel) * 3, op = .3 + .7 * clamp((z + 1) / 1.4, 0, 1);
      for (const [el2, k] of [[c, 1], [rc[i], .34]]) { el2.style.width = `${cw}px`; el2.style.height = `${ch}px`; el2.style.transform = tr; el2.style.filter = blur > .25 ? `blur(${(blur * (k < 1 ? 1.6 : 1)).toFixed(1)}px)` : ''; el2.style.opacity = (op * k).toFixed(3); el2.style.zIndex = Math.round(z * 100) + 200; }
      c.style.setProperty('--z', z.toFixed(3));
    });
    // El cromo, en el centro de la órbita: gira con ella
    yaw = damp(yaw, -turn * .6, 4, dt);
    if (head) { const s = Math.min(W, H) * (narrow ? .34 : .3); if (hc.clientWidth !== Math.round(s)) { hc.style.width = hc.style.height = `${Math.round(s)}px`; } head.resize(s, s, Math.min(devicePixelRatio || 1, 1.75)); head.draw({ yaw, pitch: .08, size: .7, wobble: Math.min(1, Math.abs(vel) * 2), t, dt }); }
    pulse.v = vel;
  });
  return () => { alive = false; stop(); flow.destroy(); removeEventListener('keydown', onKey, true); head?.destroy(); };
}
