// ABOUT · Hélice. El recorrido como una tira de película enrollada en espiral: el scroll
// la hace girar y avanzar. Los fotogramas son lo que hay en la web: la bio, las marcas y
// las piezas de identidad; los tres puestos del recorrido van tal cual están en data.js,
// entre corchetes, para que se vea dónde irán.
import { ticker, damp, clamp, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell } from './kit.js';
import { A, BRANDS, LINES, todo, esc, pad } from './abo.js';

export function mountHelice(root) {
  const ids = ['inverted', 'mask', 'disc', 'tribal', 'tunnel', 'detail'];
  const F = [{ k: 't', t: 'Disasterdiego', s: 'Art direction · Design · Content' }, ...LINES.map(l => ({ k: 'q', t: l })),
    ...A.career.map(c => ({ k: 'c', t: c.what, s: `${c.when} · ${c.where}`, todo: todo(c.what) })),
    ...BRANDS.flatMap((b, i) => (i % 2 ? [{ k: 'b', t: b }, { k: 'i', src: `../assets/id/${ids[(i >> 1) % ids.length]}.webp` }] : [{ k: 'b', t: b }]))];
  const n = F.length, STEP = 150;
  const { el, $ } = shell(root, 'helice', {
    gesture: 'y',
    kicker: `Recorrido en espiral · ${pad(n)} fotogramas`,
    hint: isNarrow() ? 'Desliza: la tira gira y avanza' : 'Rueda o arrastra: la tira gira y avanza · lo que está entre corchetes está por rellenar',
    html: `<div class="hl__stage"><div class="hl__helix" id="hl">${F.map((f, i) => `<div class="hl__f hl__f--${f.k}${f.todo ? ' is-todo2' : ''}">${f.k === 'i' ? `<img src="${f.src}" alt="" draggable="false">` : `<p>${esc(f.t)}</p>${f.s ? `<small>${esc(f.s)}</small>` : ''}`}<i>${pad(i + 1)}</i></div>`).join('')}</div></div><p class="hl__now" id="hl-now"></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const N = [...el.querySelectorAll('.hl__f')];
  const flow = createFlow(el, { axis: 'y', stiffness: 5, step: STEP, min: 0, max: (n - 1) * STEP, snap: t => Math.round(t / STEP) * STEP });
  let cur = -1;
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), turn = flow.pos / STEP, H = el.clientHeight, W = el.clientWidth, narrow = isNarrow();
    const fw = Math.min(W * (narrow ? .46 : .2), 300), fh = fw * .72, PER = narrow ? 5 : 7, R = fw * PER / (Math.PI * 2) * 1.12, rise = fh * 1.3;
    const near = clamp(Math.round(turn), 0, n - 1);
    if (near !== cur) { cur = near; const f = F[near]; $('#hl-now').textContent = `${pad(near + 1)} / ${pad(n)} · ${{ t: 'Cabecera', q: 'Bio', c: f.todo ? 'Recorrido · por rellenar' : 'Recorrido', b: 'Marca', i: 'Identidad' }[f.k]}`; }
    N.forEach((nd, i) => {
      const d = i - turn, a = d / PER * Math.PI * 2, z = Math.cos(a) * R - R, x = Math.sin(a) * R, y = d / PER * rise;
      if (Math.abs(d) > PER * 1.6) { nd.style.visibility = 'hidden'; return; }
      nd.style.visibility = 'visible'; nd.style.width = `${fw}px`; nd.style.height = `${fh}px`;
      nd.style.transform = `translate3d(${(x - fw / 2).toFixed(1)}px,${(y - fh / 2).toFixed(1)}px,${z.toFixed(1)}px) rotateY(${a.toFixed(4)}rad)`;
      const front = Math.cos(a); nd.style.opacity = clamp(.14 + (front + 1) * .5 - Math.abs(d) / (PER * 2), .05, 1).toFixed(3);
      nd.style.filter = reduced ? '' : `blur(${((1 - front) * 2.2 + Math.abs(vel) * 3).toFixed(1)}px)`; nd.style.zIndex = Math.round(front * 100) + 200; nd.classList.toggle('is-on', i === near);
    });
    pulse.v = vel;
  });
  return () => { stop(); flow.destroy(); };
}
