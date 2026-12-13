// CONTENT · Carrusel de móviles. Tarjetas 9:16 en arco, con su reflejo en el suelo. La
// del centro está de frente y se reproduce; un clic le da sonido.
import { ticker, damp, clamp, mod, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell } from './kit.js';
import { CLIPS, NC, media, esc, pad } from './con.js';

export function mountMoviles(root) {
  const STEP = 260;
  const { el, $ } = shell(root, 'moviles', {
    gesture: 'x',
    kicker: 'Carrusel · 9:16',
    hint: isNarrow() ? 'Desliza · toca la del centro para oírla' : 'Rueda, arrastra o ← → · clic en la del centro: sonido',
    html: `<div class="cm__stage"><div class="cm__row" id="cm-row">${CLIPS.map(c => `<figure class="cm__c" data-i="${c.i}">${media(c)}<div class="cm__r" aria-hidden="true"><img src="${c.poster}" alt="" draggable="false"></div></figure>`).join('')}</div></div>
      <p class="cn__meta"><span id="cm-k"></span><b id="cm-t"></b><em id="cm-d"></em></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const C = [...el.querySelectorAll('.cm__c')];
  const flow = createFlow(el, { axis: 'x', stiffness: 6, step: STEP, min: 0, max: (NC - 1) * STEP, snap: t => Math.round(t / STEP) * STEP,
    onTap: e => { const f = e.target.closest('.cm__c'); if (!f) return; const i = +f.dataset.i; if (i !== cur) flow.to(i * STEP); else { const v = f.querySelector('video'); if (v) { v.muted = !v.muted; el.classList.toggle('is-sound', !v.muted); } } } });
  let cur = -1;
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), turn = flow.pos / STEP, near = clamp(Math.round(turn), 0, NC - 1), H = el.clientHeight, W = el.clientWidth, narrow = isNarrow();
    const ch = H * (narrow ? .42 : .5), cw = ch * 9 / 16;
    if (near !== cur) { cur = near; const c = CLIPS[near]; $('#cm-k').textContent = `${c.n} / ${pad(NC)}${c.video ? '' : ' · imagen de relleno'}`; $('#cm-t').textContent = c.title; $('#cm-d').textContent = c.desc; C.forEach((n, i) => { const v = n.querySelector('video'); if (v) { if (i === near) v.play().catch(() => {}); else { v.pause(); v.muted = true; } } }); el.classList.remove('is-sound'); }
    C.forEach((n, i) => {
      const d = i - turn, a = clamp(d, -4, 4), ang = a * -.42, x = a * cw * (narrow ? .78 : .86), z = -Math.abs(a) * 170 + (Math.abs(d) < .5 ? (1 - Math.abs(d) * 2) * 90 : 0);
      n.style.width = `${cw}px`; n.style.height = `${ch}px`;
      n.style.transform = `translate3d(${(x - cw / 2).toFixed(1)}px,${(-ch / 2).toFixed(1)}px,${z.toFixed(1)}px) rotateY(${ang.toFixed(3)}rad)`;
      n.style.zIndex = 100 - Math.round(Math.abs(d) * 10); n.style.opacity = clamp(1.25 - Math.abs(d) * .25, 0, 1).toFixed(3);
      n.style.filter = reduced ? '' : `brightness(${clamp(1 - Math.abs(d) * .16, .4, 1).toFixed(2)})`;
    });
    pulse.v = vel;
  });
  return () => { stop(); flow.destroy(); C.forEach(n => n.querySelector('video')?.pause()); };
}
