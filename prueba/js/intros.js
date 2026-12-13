// PRUEBA v3 · INTROS para comparar (?intro=polvo | desastre | enfoque | original)
// Las tres siguen el mismo contrato que la intro de la web (js/intro.js): la carga es real, la
// web se monta tapada (mount) y al abrir se llama a open(); al acabar, el cargador desaparece.
// · Polvo: tu cabeza en 3D se arma desde una nube de puntos mientras carga; al terminar se
//   deshace hacia arriba como polvo y debajo aparece la web.
// · Desastre: «disasterdiego» se escribe perfecto; al 100 % algo falla: el papel se raja en
//   tres trozos y se cae con las letras, por gravedad, y deja ver la web.
// · Enfoque: un visor de cámara; el nombre está desenfocado y se enfoca con la carga (la escala
//   de distancias va hacia ∞). Al disparar, el visor se abre hasta las esquinas y la web entra.
// Sin píxeles en ninguna: todo son curvas, desenfoques y movimientos con inercia.
import { ticker, reduced, esc, isNarrow } from './lib.js';
import { tr } from './i18n.js';
import { mountHead3 } from './head3.js';

const clamp01 = t => (t < 0 ? 0 : t > 1 ? 1 : t);
const inOut = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const EXPO = 'cubic-bezier(.16,1,.3,1)';
const SUB = () => tr('Dirección de arte — publicidad, diseño y contenido', 'Art direction — advertising, design and content');

// Lo que de verdad hay que cargar antes de abrir
function loading() {
  const parts = [
    document.fonts?.load("400 40px 'Syne Mono'").catch(() => {}),
    document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true })),
  ];
  const st = { done: 0, total: parts.length };
  parts.forEach(p => Promise.resolve(p).then(() => { st.done++; }));
  return st;
}

// Prepara el cargador: esconde lo de la intro original y deja un escenario propio
function stage(kind) {
  const loader = document.getElementById('loader');
  loader.classList.add('ld--v3', `ld--${kind}`);
  const s = document.createElement('div');
  s.className = `lx lx--${kind}`;
  loader.append(s);
  return { loader, s, bg: loader.querySelector('.ld__bg') };
}

// Bucle común: progreso real y por tiempo (el menor de los dos), montaje y espera a la web
function run({ quick, mount, ready, dur }, frame, finish) {
  const real = loading();
  const t0 = performance.now();
  let shown = 0, mounted = 0, doneAt = 0;
  return new Promise(done => {
    const stop = ticker.add(dt => {
      const t = (performance.now() - t0) / 1000;
      const timeP = reduced ? 1 : clamp01(t / (quick ? dur * .4 : dur));
      const target = Math.min(real.done / real.total, timeP);
      shown += (target - shown) * Math.min(1, dt * 9);
      if (target >= 1 && shown > .995) shown = 1;
      if (!mounted && shown > .85) { mounted = t; mount(); }
      const homeReady = mounted && (ready ? ready() : true) || (mounted && t - mounted > 2);
      frame(t, shown);
      if (shown >= 1 && homeReady && !doneAt) {
        doneAt = t; stop();
        Promise.resolve(finish()).then(done);
      }
    }, { always: true });
  });
}

const letters = (el, text) => { el.innerHTML = [...text].map(ch => `<span>${ch === ' ' ? ' ' : esc(ch)}</span>`).join(''); return [...el.children]; };

// ---------------------------------------------------------------- 1 · POLVO
export function introPolvo(o = {}) {
  const { loader, s, bg } = stage('polvo');
  s.innerHTML = `<div class="lx__head"></div><p class="lx__name"></p><p class="lx__sub"></p><p class="lx__pc"><b>000</b><span>${tr('Cargando', 'Loading')}</span></p>`;
  const head = mountHead3(s.querySelector('.lx__head'), { model: o.model || 'cara', auto: false, fit: isNarrow() ? .4 : .5, cy: isNarrow() ? .38 : .43 });
  const name = letters(s.querySelector('.lx__name'), 'disasterdiego');
  const sub = s.querySelector('.lx__sub'); sub.textContent = SUB();
  const pc = s.querySelector('.lx__pc b');
  let shownName = 0;
  return run({ ...o, dur: 3.6 }, (t, p) => {
    head.progress(p * 1.05);
    while (shownName < name.length && p > .15 + shownName * .045) name[shownName++].classList.add('is-on');
    if (p > .55) sub.classList.add('is-on');
    pc.textContent = String(Math.round(p * 100)).padStart(3, '0');
  }, async () => {
    // Se deshace hacia arriba y el papel se va; la web entra con un pequeño zoom
    head.out(1); head.burst(.6);
    s.querySelectorAll('.lx__name, .lx__sub, .lx__pc').forEach(e => e.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(10px)', transform: 'translateY(-14px)' }], { duration: 520, easing: 'ease-in', fill: 'forwards' }));
    await wait(reduced ? 0 : 380);
    o.open?.();
    await bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 1 : 900, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
    await wait(200);
    head.destroy(); loader.remove();
  });
}

// ---------------------------------------------------------------- 2 · DESASTRE
export function introDesastre(o = {}) {
  const { loader, s, bg } = stage('desastre');
  s.innerHTML = `<p class="lx__big"></p><p class="lx__sub"></p><p class="lx__count"><b>000</b>/100</p><svg class="lx__crack" aria-hidden="true"></svg>`;
  const name = letters(s.querySelector('.lx__big'), 'disasterdiego');
  const sub = s.querySelector('.lx__sub'); sub.textContent = SUB();
  const count = s.querySelector('.lx__count b');
  let shownName = 0;
  return run({ ...o, dur: 3.2 }, (t, p) => {
    while (shownName < name.length && p > .05 + shownName * .05) name[shownName++].classList.add('is-on');
    if (p > .5) sub.classList.add('is-on');
    // Cerca del final algo empieza a fallar: unas letras tiemblan
    const shake = clamp01((p - .82) / .18);
    name.forEach((l, i) => { if (i % 3 === 1) l.style.transform = shake ? `translate(${(Math.sin(t * 60 + i) * 1.6 * shake).toFixed(2)}px, ${(Math.cos(t * 47 + i) * 1.2 * shake).toFixed(2)}px) rotate(${(Math.sin(t * 31 + i) * 2.5 * shake).toFixed(2)}deg)` : ''; });
    count.textContent = String(Math.round(p * 100)).padStart(3, '0');
  }, async () => {
    const W = innerWidth, H = innerHeight;
    // Dos grietas de arriba abajo, en zigzag
    const crack = (x0, k) => { const pts = []; for (let i = 0; i <= 7; i++) pts.push([x0 + Math.sin(i * 2.1 + k) * W * .05 + (i % 2 ? 1 : -1) * W * .018, H * i / 7]); return pts; };
    const c1 = crack(W * .36, 1), c2 = crack(W * .64, 4);
    const svg = s.querySelector('.lx__crack');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = [c1, c2].map(c => `<polyline points="${c.map(p => p.join(',')).join(' ')}" pathLength="1"/>`).join('');
    if (!reduced) await Promise.all([...svg.children].map((pl, i) => pl.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 260, delay: i * 90, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' }).finished.catch(() => {})));
    // El papel, en tres trozos que caen; detrás, la web
    const poly = pts => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
    const pieces = [
      [[0, 0], ...c1, [0, H]],
      [...c1, ...[...c2].reverse()],
      [...c2, [W, H], [W, 0]],
    ].map(pp => { const d = document.createElement('i'); d.className = 'lx__shard'; d.style.clipPath = poly(pp); s.prepend(d); return d; });
    bg.style.opacity = '0';
    svg.style.opacity = '0';
    o.open?.();
    const fall = (el, i, n) => {
      const dx = (Math.random() - .5) * W * .25, rot = (Math.random() - .5) * 40, del = i * 55 + Math.random() * 60;
      return el.animate([
        { transform: 'translate(0,0) rotate(0deg)' },
        { transform: `translate(${dx * .2}px, -${H * .03}px) rotate(${rot * .1}deg)`, offset: .14 },
        { transform: `translate(${dx}px, ${H * 1.25}px) rotate(${rot}deg)` },
      ], { duration: reduced ? 1 : 1150 + n * 40, delay: reduced ? 0 : del, easing: 'cubic-bezier(.5,0,.85,.35)', fill: 'forwards' }).finished.catch(() => {});
    };
    // Cada letra cae por su cuenta, con su giro
    const ls = name.map((l, i) => { const r = l.getBoundingClientRect(); l.style.transform = ''; return { l, r, i }; });
    await Promise.all([
      ...pieces.map((p, i) => fall(p, [1, 0, 2][i], 0)),
      ...ls.map(({ l, i }) => fall(l, 2 + (i * 7) % 9, 3)),
      sub.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.catch(() => {}),
      s.querySelector('.lx__count').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.catch(() => {}),
    ]);
    loader.remove();
  });
}

// ---------------------------------------------------------------- 3 · ENFOQUE
export function introEnfoque(o = {}) {
  const { loader, s, bg } = stage('enfoque');
  const marks = ['0,7', '1', '1,5', '2', '3', '5', '10', '∞'];
  s.innerHTML = `<div class="lx__vf"><i class="lx__c lx__c--tl"></i><i class="lx__c lx__c--tr"></i><i class="lx__c lx__c--bl"></i><i class="lx__c lx__c--br"></i>
      <span class="lx__rec"><i></i>REC <b>00:00:00:00</b></span><span class="lx__iso">ISO 200 · f/2.8 · 1/125</span>
      <p class="lx__focus"><i></i><i></i><i></i><i></i></p>
      <p class="lx__big"><span>disasterdiego</span></p><p class="lx__sub"></p>
      <div class="lx__scale"><div class="lx__ticks">${marks.map(m => `<span>${m}</span>`).join('')}</div><b class="lx__needle"></b><small>m</small></div>
    </div>`;
  const big = s.querySelector('.lx__big'), sub = s.querySelector('.lx__sub'), tc = s.querySelector('.lx__rec b'), needle = s.querySelector('.lx__needle'), vf = s.querySelector('.lx__vf');
  sub.textContent = SUB();
  const pad = n => String(n).padStart(2, '0');
  return run({ ...o, dur: 3.4 }, (t, p) => {
    const e = inOut(p);
    // Enfoque: de muy desenfocado a nítido (con un pequeño pasarse y volver, como a mano)
    const over = Math.sin(clamp01((p - .78) / .22) * Math.PI) * 2.2;
    big.style.filter = `blur(${Math.max(0, (1 - e) * 18 + over).toFixed(2)}px)`;
    big.style.transform = `scale(${(1.08 - .08 * e).toFixed(4)})`;
    sub.style.opacity = clamp01((p - .55) * 3).toFixed(3);
    needle.style.left = `${(e * 100).toFixed(2)}%`;
    const f = Math.floor(t * 25);
    tc.textContent = `00:00:${pad(Math.floor(f / 25))}:${pad(f % 25)}`;
  }, async () => {
    s.classList.add('is-shot');
    await wait(reduced ? 0 : 160);
    o.open?.();
    // El visor se abre hasta las esquinas y la web entra con un zoom
    const r = vf.getBoundingClientRect();
    const k = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.08;
    await Promise.all([
      vf.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${k.toFixed(3)})`, opacity: 0 }], { duration: reduced ? 1 : 900, easing: EXPO, fill: 'forwards' }).finished.catch(() => {}),
      bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduced ? 1 : 700, delay: reduced ? 0 : 120, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {}),
    ]);
    loader.remove();
  });
}

const wait = ms => new Promise(r => setTimeout(r, ms));
