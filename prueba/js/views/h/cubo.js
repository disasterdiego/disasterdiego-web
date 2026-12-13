// CONTENT · Cubo de historias. El giro de cubo de las historias, con peso: se arrastra,
// sigue por inercia y encaja en la cara siguiente. Debajo, el reflejo.
import { ticker, damp, clamp, mod, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell } from './kit.js';
import { CLIPS, NC, media, esc, pad } from './con.js';

export function mountCubo(root) {
  const STEP = 420;
  const { el, $ } = shell(root, 'cubo', {
    gesture: 'x',
    kicker: 'Historias · giro de cubo',
    hint: isNarrow() ? 'Arrastra a los lados' : 'Arrastra, usa la rueda o ← → : el cubo gira y encaja',
    html: `<div class="cu__stage"><div class="cu__cube" id="cu-cube">${[0, 1, 2, 3].map(f => `<div class="cu__f" data-f="${f}"></div>`).join('')}</div><div class="cu__cube cu__cube--r" id="cu-refl" aria-hidden="true">${[0, 1, 2, 3].map(f => `<div class="cu__f" data-f="${f}"></div>`).join('')}</div></div>
      <ol class="cu__bars" id="cu-bars">${CLIPS.map(() => '<li><i></i></li>').join('')}</ol><p class="cn__meta"><span id="cu-k"></span><b id="cu-t"></b></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const cube = $('#cu-cube'), refl = $('#cu-refl'), F = [...cube.children], FR = [...refl.children], bars = [...el.querySelectorAll('#cu-bars i')];
  const flow = createFlow(el, { axis: 'x', stiffness: 6.5, step: STEP, snap: t => Math.round(t / STEP) * STEP });
  const on = [-9, -9, -9, -9]; let cur = -99;
  // Cada cara enseña el clip que le toca según por dónde va el giro
  const fill = turn => { const base = Math.round(turn); for (let f = 0; f < 4; f++) { let k = base + ((f - mod(base, 4) + 6) % 4) - 2; if (k < base - 1) k += 4; if (on[f] !== k) { on[f] = k; const c = CLIPS[mod(k, NC)]; F[f].innerHTML = `${media(c)}<p><b>${c.n}</b>${esc(c.title)}</p>`; FR[f].innerHTML = `<img src="${c.poster}" alt="">`; } } };
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), turn = flow.pos / STEP, near = Math.round(turn), H = el.clientHeight, W = el.clientWidth, narrow = isNarrow();
    const ch = Math.min(H * (narrow ? .52 : .6), (W - 40) * 16 / 9), cw = ch * 9 / 16;
    fill(turn);
    if (near !== cur) { cur = near; const c = CLIPS[mod(near, NC)]; $('#cu-k').textContent = `${c.n} / ${pad(NC)}${c.video ? '' : ' · imagen de relleno'}`; $('#cu-t').textContent = c.title; bars.forEach((b, i) => { b.style.transform = `scaleX(${i < mod(near, NC) ? 1 : i === mod(near, NC) ? 1 : 0})`; b.parentNode.classList.toggle('is-on', i === mod(near, NC)); }); sound.tick?.(); F.forEach((f, k) => { const v = f.querySelector('video'); if (v) { if (on[k] === near) v.play().catch(() => {}); else v.pause(); } }); }
    for (const [cb, list] of [[cube, F], [refl, FR]]) {
      cb.style.width = `${cw}px`; cb.style.height = `${ch}px`; cb.style.marginLeft = `${-cw / 2}px`; cb.style.marginTop = `${-ch / 2}px`;
      list.forEach((f, k) => { f.style.transform = `rotateY(${k * 90}deg) translateZ(${(cw / 2).toFixed(1)}px)`; });
    }
    // Al girar, el cubo se aleja un poco: así las aristas no se salen de cuadro
    const t = Math.abs(turn - near), back = Math.sin(t * Math.PI) * cw * .42;
    const tr = `translateZ(${(-cw / 2 - back).toFixed(1)}px) rotateY(${(-turn * 90).toFixed(3)}deg)`;
    cube.style.transform = tr; refl.style.transform = `translateY(${(ch + 8).toFixed(0)}px) scaleY(-1) ${tr}`;
    pulse.v = vel;
  });
  return () => { stop(); flow.destroy(); F.forEach(f => f.querySelector('video')?.pause()); };
}
