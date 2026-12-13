// DESIGN · Folioscopio. Las láminas de un carrusel pasan como las hojas de un folioscopio:
// la velocidad del scroll es la cadencia. Despacio se ve cada hoja doblarse y caer;
// deprisa, el carrusel se convierte en una animación.
import { ticker, damp, clamp, mod, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell } from './kit.js';
import { POSTS, postTabs, tabs, esc, pad } from './des.js';

const STEP = 90;
export function mountFolio(root) {
  const { el, $ } = shell(root, 'folio', {
    gesture: 'y',
    kicker: 'Folioscopio · la velocidad es la cadencia',
    hint: isNarrow() ? 'Desliza despacio y luego rápido' : 'Rueda despacio: las hojas caen una a una · rueda rápido: el carrusel se anima · ← → cambia de post',
    html: `${postTabs()}<div class="fo__stage"><div class="fo__book" id="fo-book"></div></div>
      <p class="fo__read"><span>Hoja</span><b id="fo-n">01</b><span>Cadencia</span><b id="fo-fps">0 fps</b></p><p class="ds__meta"><span id="fo-k"></span><b id="fo-t"></b></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const book = $('#fo-book'); let pages = [], n = 1, post = POSTS[0];
  const flow = createFlow(el, { axis: 'y', stiffness: 9, step: STEP });
  const T = tabs(el, p => { post = p; n = p.slides.length; book.innerHTML = p.slides.map((s, i) => `<figure class="fo__p"><img src="${s.src}" alt="" draggable="false"><i></i></figure>`).join(''); pages = [...book.children]; $('#fo-t').textContent = p.title; $('#fo-k').textContent = `${p.tag} · ${pad(n)} hojas`; });
  const onKey = e => { if (e.key === 'ArrowRight') { e.stopPropagation(); T.set(T.i + 1); } else if (e.key === 'ArrowLeft') { e.stopPropagation(); T.set(T.i - 1); } };
  addEventListener('keydown', onKey, true);
  let last = 0, fps = 0, shown = -1;
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), p = flow.pos / STEP, i0 = Math.floor(p), f = p - i0, cur = mod(i0, n);
    if (i0 !== last) { sound.tick?.(); last = i0; }
    fps = damp(fps, Math.abs(flow.vel) * 2400 / STEP, 8, dt);
    if (cur !== shown) { shown = cur; $('#fo-n').textContent = `${pad(cur + 1)} / ${pad(n)}`; }
    $('#fo-fps').textContent = `${fps < .5 ? 0 : Math.round(fps)} fps`;
    // La hoja actual gira sobre su borde de arriba y cae; debajo ya está la siguiente
    pages.forEach((pg, k) => {
      const rel = mod(k - cur, n);
      if (rel === 0) { const a = f * f * (3 - 2 * f); pg.style.transform = `rotateX(${(-a * 178).toFixed(2)}deg)`; pg.style.zIndex = 30; pg.lastElementChild.style.opacity = (Math.sin(a * Math.PI) * .5).toFixed(3); pg.style.opacity = 1; }
      else { pg.style.transform = `translate3d(0,${(rel * 1.6).toFixed(1)}px,${(-rel * 2)}px)`; pg.style.zIndex = 20 - rel; pg.lastElementChild.style.opacity = rel === 1 ? ((1 - f) * .28).toFixed(3) : 0; pg.style.opacity = rel < 6 ? 1 : 0; }
    });
    book.style.filter = !reduced && fps > 14 ? `blur(${Math.min(2.4, (fps - 14) * .06).toFixed(2)}px)` : '';
  });
  return () => { stop(); flow.destroy(); removeEventListener('keydown', onKey, true); };
}
