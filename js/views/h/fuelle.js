// DESIGN · Fuelle. Cada carrusel es un leporello de papel: las láminas van unidas por
// sus cantos y se pliegan en zigzag. Arrastrando (o con la rueda) se estira hasta quedar
// plano o se cierra en un taco; cada cara se oscurece según cómo le da la luz.
import { ticker, damp, clamp, reduced, isNarrow } from '../../lib.js';
import { pulse } from '../../flow.js';
import { shell } from './kit.js';
import { POSTS, postTabs, tabs, esc, pad } from './des.js';

export function mountFuelle(root) {
  const { el, $ } = shell(root, 'fuelle', {
    gesture: 'x',
    kicker: 'Leporello · arrastra para estirarlo',
    hint: isNarrow() ? 'Arrastra a los lados: se abre y se cierra' : 'Arrastra a los lados o usa la rueda: el fuelle se abre y se cierra · ↑ ↓ cambia de post',
    html: `${postTabs()}<div class="fu__stage"><div class="fu__book" id="fu-book"></div><i class="fu__sh" id="fu-sh"></i></div><p class="ds__meta"><span id="fu-k"></span><b id="fu-t"></b><em id="fu-d"></em></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const book = $('#fu-book'), sh = $('#fu-sh');
  let panels = [], open = .2, target = .82, vel = 0, n = 1;
  const T = tabs(el, p => {
    n = p.slides.length;
    book.innerHTML = p.slides.map((s, i) => `<figure class="fu__p" style="--i:${i}"><img src="${s.src}" alt="" draggable="false"><i></i></figure>`).join('');
    panels = [...book.children]; open = .12; target = .82;
    $('#fu-t').textContent = p.title; $('#fu-d').textContent = p.desc; $('#fu-k').textContent = `${p.tag} · ${pad(n)} láminas`;
  });
  let down = false, lx = 0;
  const dn = e => { if (e.button || e.target.closest('button,a')) return; down = true; lx = e.clientX; try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('is-dragging'); };
  const mv = e => { if (!down) return; const d = e.clientX - lx; lx = e.clientX; target = clamp(target + d / (el.clientWidth * .55), .04, 1); };
  const up = () => { down = false; el.classList.remove('is-dragging'); };
  el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const onWheel = e => { e.preventDefault(); target = clamp(target + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * .0014, .04, 1); };
  el.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => { if (e.key === 'ArrowDown') { e.preventDefault(); T.set(T.i + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); T.set(T.i - 1); } else if (e.key === 'ArrowRight') target = clamp(target + .2, .04, 1); else if (e.key === 'ArrowLeft') target = clamp(target - .2, .04, 1); };
  addEventListener('keydown', onKey, true);
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    // Muelle: el papel llega, se pasa un poco y asienta
    vel += ((target - open) * 70 - vel * 11) * dt; open = clamp(open + vel * dt, .02, 1.04);
    const H = el.clientHeight, W = el.clientWidth, narrow = isNarrow();
    const ph = Math.min(H * (narrow ? .34 : .5), (W * (narrow ? .9 : .6)) / (n * .8) * 1.9), pw = ph * .8;
    const th = Math.acos(clamp(open, 0, 1)) * .98, c = Math.cos(th), s = Math.sin(th), total = n * pw * c;
    // Cadena de paneles: cada uno gira al revés que el anterior alrededor de su canto
    let x = -total / 2;
    panels.forEach((p, i) => {
      const odd = i % 2, a = (odd ? 1 : -1) * th;
      p.style.width = `${pw}px`; p.style.height = `${ph}px`;
      p.style.transform = `translate3d(${x.toFixed(2)}px,${(-ph / 2).toFixed(1)}px,${(odd ? -pw * s : 0).toFixed(2)}px) rotateY(${(-a).toFixed(4)}rad)`;
      // Caras que miran a la luz (izquierda) quedan claras; las otras, en sombra
      p.lastElementChild.style.opacity = (odd ? .1 + s * .42 : s * .14).toFixed(3);
      x += pw * c;
    });
    sh.style.width = `${(total + pw * s * .6 + 40).toFixed(0)}px`; sh.style.transform = `translate(-50%, ${(ph / 2 + 18).toFixed(0)}px)`; sh.style.opacity = (.5 + s * .3).toFixed(2);
    book.style.transform = `rotateX(${(8 + s * 6).toFixed(2)}deg) rotateY(${(-16 + (reduced ? 0 : Math.sin(t * .4) * 1.5)).toFixed(2)}deg)`;
    pulse.v = clamp(vel * .6, -1.2, 1.2);
  });
  return () => { stop(); el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey, true); pulse.v = 0; };
}
