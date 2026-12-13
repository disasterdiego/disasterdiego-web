// ABOUT · Entrevista. Lo que la web dice de Diego, en grande, y el scroll lo va diciendo:
// cada palabra pasa de casi invisible a tinta cuando le toca. Al lado, el retrato
// reacciona: enfoca, cambia de capa y sigue la lectura.
import { ticker, damp, clamp, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell } from './kit.js';
import { A, esc, pad } from './abo.js';

export function mountEntrevista(root) {
  const parts = [['Quién', A.bio], ['Qué hace', A.short]];
  let wi = 0;
  const html = parts.map(([k, t]) => `<p class="en__q">${k}</p><p class="en__a">${t.split(/\s+/).map(w => `<span data-w="${wi++}">${esc(w)}</span>`).join(' ')}</p>`).join('');
  const { el, $ } = shell(root, 'entrevista', {
    gesture: 'y',
    kicker: 'En sus palabras',
    hint: isNarrow() ? 'Desliza: el texto se va diciendo' : 'Rueda: el texto se va diciendo, palabra a palabra',
    html: `<figure class="en__pic" id="en-pic"><img src="../assets/home/clean.webp" alt="Retrato de Diego"><img src="../assets/home/top.webp" alt=""><img src="../assets/home/under.webp" alt=""></figure><div class="en__text" id="en-text">${html}</div><p class="en__read"><b id="en-n">00</b> / ${pad(wi)} palabras</p>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const words = [...el.querySelectorAll('[data-w]')], imgs = [...el.querySelectorAll('#en-pic img')], pic = $('#en-pic'), text = $('#en-text');
  const SPAN = wi * 46, flow = createFlow(el, { axis: 'y', stiffness: 6, step: 230, min: 0, max: SPAN });
  let shown = -1;
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), p = clamp(flow.pos / SPAN, 0, 1), f = p * (wi + 1), k = Math.floor(f);
    words.forEach((w, i) => { const a = clamp(f - i, 0, 1); w.style.opacity = (.16 + .84 * a).toFixed(3); w.classList.toggle('is-now', i === k - 1 || (i === k && a > .3)); });
    if (k !== shown) { shown = k; $('#en-n').textContent = pad(Math.min(wi, k)); }
    // El retrato enfoca a medida que se lee y cambia de capa en cada tercio
    const layer = p < .4 ? 0 : p < .78 ? 1 : 2;
    imgs.forEach((im, i) => { im.style.opacity = i === layer ? 1 : 0; });
    pic.style.filter = reduced ? '' : `blur(${(Math.abs(vel) * 10 + (1 - Math.min(1, p * 5)) * 8).toFixed(1)}px) grayscale(${(1 - Math.min(1, p * 2.2)).toFixed(2)})`;
    pic.style.transform = `translate3d(0,${(-p * 30).toFixed(1)}px,0) scale(${(1.04 + p * .06).toFixed(4)})`;
    // El texto sube para que la palabra que toca quede a media altura
    const cur = words[Math.min(wi - 1, Math.max(0, k - 1))], H = el.clientHeight;
    text.style.transform = `translate3d(0,${(H * (isNarrow() ? .12 : .46) - cur.offsetTop).toFixed(1)}px,0)`;
    pulse.v = vel;
  });
  return () => { stop(); flow.destroy(); };
}
