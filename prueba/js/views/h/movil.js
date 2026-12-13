// CONTENT · Móvil 3D. Un teléfono en el centro reproduce el clip. El scroll lo gira: cada
// media vuelta, la otra cara trae el clip siguiente. Alrededor orbitan los datos reales
// de cada clip (número, formato, duración); no hay cifras de audiencia porque la web no
// las tiene.
import { ticker, damp, clamp, mod, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell } from './kit.js';
import { CLIPS, NC, media, mm, esc, pad } from './con.js';

export function mountMovil(root) {
  const STEP = 520;
  const { el, $ } = shell(root, 'movil', {
    gesture: 'x',
    kicker: 'Móvil · gira para cambiar de clip',
    hint: isNarrow() ? 'Desliza: el móvil gira y cambia de clip' : 'Rueda o arrastra: el móvil gira; cada media vuelta, otro clip · clic: sonido',
    html: `<div class="mo3__stage"><div class="mo3__orb" id="mo3-orb"><span></span><span></span><span></span><span></span></div>
        <div class="mo3__ph" id="mo3-ph"><div class="mo3__face mo3__face--a" id="mo3-a"></div><div class="mo3__face mo3__face--b" id="mo3-b"></div><i class="mo3__side mo3__side--l"></i><i class="mo3__side mo3__side--r"></i><i class="mo3__side mo3__side--t"></i><i class="mo3__side mo3__side--d"></i></div>
        <i class="mo3__sh"></i></div><p class="cn__meta"><span id="mo3-k"></span><b id="mo3-t"></b><em id="mo3-d"></em></p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const ph = $('#mo3-ph'), A = $('#mo3-a'), B = $('#mo3-b'), orb = [...el.querySelectorAll('#mo3-orb span')];
  const flow = createFlow(el, { axis: 'x', stiffness: 4.5, step: STEP, snap: t => Math.round(t / STEP) * STEP, onTap: e => { const v = (mod(cur, 2) ? B : A).querySelector('video'); if (v && e.target.closest('.mo3__ph')) v.muted = !v.muted; } });
  let cur = -99, fa = -99, fb = -99, mx = 0, my = 0, dur = {};
  const put = (node, k) => { const c = CLIPS[mod(k, NC)]; node.innerHTML = `${media(c)}<i class="mo3__gl"></i>`; const v = node.querySelector('video'); if (v) v.addEventListener('loadedmetadata', () => { dur[c.i] = v.duration; cur = -99; }); };
  const mv = e => { const b = el.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - .5; my = (e.clientY - b.top) / b.height - .5; };
  addEventListener('pointermove', mv, { passive: true });
  let tx = 0, ty = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), turn = flow.pos / STEP, near = Math.round(turn), H = el.clientHeight, narrow = isNarrow(), ph_h = H * (narrow ? .5 : .6), pw = ph_h * .485;
    // Caras: la A lleva los clips pares y la B los impares; se cargan justo antes de verse
    const ka = Math.round(turn / 2) * 2, kb = Math.floor(turn / 2) * 2 + 1;
    if (ka !== fa) { fa = ka; put(A, ka); } if (kb !== fb) { fb = kb; put(B, kb); }
    if (near !== cur) {
      cur = near; const c = CLIPS[mod(near, NC)];
      $('#mo3-k').textContent = `${c.n} / ${pad(NC)}`; $('#mo3-t').textContent = c.title; $('#mo3-d').textContent = c.video ? c.desc : 'Imagen de relleno: aquí irá un clip tuyo.';
      const d = dur[c.i]; ['Clip ' + c.n, c.tall ? '9:16' : '16:9', c.video ? (d ? mm(d) : '··:··') : 'sin vídeo', c.video ? 'vídeo propio' : 'relleno'].forEach((s, i) => { orb[i].textContent = s; });
      for (const [n, k] of [[A, ka], [B, kb]]) { const v = n.querySelector('video'); if (v) { if (k === near) v.play().catch(() => {}); else { v.pause(); v.muted = true; } } }
    }
    tx = damp(tx, mx, 4, dt); ty = damp(ty, my, 4, dt);
    ph.style.width = `${pw}px`; ph.style.height = `${ph_h}px`; ph.style.margin = `${-ph_h / 2}px 0 0 ${-pw / 2}px`;
    const ang = turn * 180 + tx * 22;
    ph.style.transform = `rotateX(${(-ty * 14 - 4).toFixed(2)}deg) rotateY(${ang.toFixed(2)}deg)`;
    ph.style.setProperty('--gl', `${(mod(ang, 180) / 180 * 160 - 30).toFixed(1)}%`);
    orb.forEach((s, i) => { const a = t * .5 + i * Math.PI / 2 - turn * Math.PI, r = pw * 1.25, z = Math.sin(a) * r; s.style.transform = `translate3d(${(Math.cos(a) * r).toFixed(1)}px,${((i - 1.5) * ph_h * .2).toFixed(1)}px,${z.toFixed(1)}px) translate(-50%,-50%)`; s.style.opacity = (.35 + .65 * clamp((z / r + 1) / 2, 0, 1)).toFixed(2); s.style.zIndex = z > 0 ? 3 : 0; });
    pulse.v = vel;
  });
  return () => { stop(); flow.destroy(); removeEventListener('pointermove', mv); el.querySelectorAll('video').forEach(v => v.pause()); };
}
