// HOME · Revelado. La página es papel fotográfico sin revelar y el líquido del cursor es
// el revelador: por donde pasa, la copia aparece (primero las sombras, luego los medios
// tonos) y se queda. La rueda agita la cubeta. De noche, luz roja de laboratorio.
import { getGL, ticker, damp, clamp, reduced, isNarrow } from '../../lib.js';
import { createLiquid } from '../../liquid.js';
import { pulse } from '../../flow.js';
import { shell, stage, pointer, pair, target, canFloat, prog, quad, VS, bindTex, imageTex, GL_COMMON, GL_SURF, night, pad } from './kit.js';

const NEGS = [
  { src: '../assets/home/top.webp', name: 'Retrato', focus: [.5, .4] },
  { src: '../assets/home/under.webp', name: 'Tribal', focus: [.5, .4] },
  { src: '../assets/home/clean.webp', name: 'Sin tinta', focus: [.5, .4] },
];

// Exposición acumulada: lo que el revelador ha tocado, con un poco de sangrado
const FS_EXP = `precision highp float; varying vec2 vUv;
uniform sampler2D uPrev, uDye; uniform vec2 uPx; uniform vec4 uBrush; uniform float uGain, uSpread, uKeep;
void main(){
  float e = texture2D(uPrev, vUv).r;
  float a = texture2D(uPrev, vUv+vec2(uPx.x,0.)).r+texture2D(uPrev, vUv-vec2(uPx.x,0.)).r+texture2D(uPrev, vUv+vec2(0.,uPx.y)).r+texture2D(uPrev, vUv-vec2(0.,uPx.y)).r;
  e = mix(e, max(e, a*.25), uSpread);
  float d = texture2D(uDye, vUv).r;
  e += smoothstep(.06, .7, d)*uGain;
  vec2 q = (vUv-uBrush.xy)*vec2(uBrush.w,1.); e += exp(-dot(q,q)/(.0045))*uBrush.z;
  gl_FragColor = vec4(min(e, 1.6)*uKeep, 0., 0., 1.);
}`;

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uPhoto, uExp, uDye, uVel;
uniform vec2 uRes, uHPx, uFocus, uSimSize;
uniform float uVA, uIA, uT, uSafe, uFluid, uZoom;
${GL_COMMON}
float H(vec2 uv){ return texture2D(uDye, vec2(uv.x, 1.-uv.y)).r; }
${GL_SURF}
// Copia en gelatina de plata: negros profundos, tono apenas cálido
vec3 silver(float dens){
  vec3 paper = vec3(.972,.966,.948), black = vec3(.058,.055,.052);
  vec3 mid = vec3(.52,.505,.485);
  return dens < .5 ? mix(paper, mid, dens*2.) : mix(mid, black, dens*2.-1.);
}
float density(vec2 uv, float e){
  vec2 iu = cover(uv, uVA, uIA, uFocus);
  iu = (iu-uFocus)/uZoom+uFocus;
  float l = lum(texture2D(uPhoto, iu).rgb);
  float d0 = 1.-smoothstep(.02, .97, l);
  d0 = pow(d0, .9);
  // El revelador no moja por igual: vetas finas que siguen el papel
  e *= .82+.36*fbm(uv*vec2(uVA,1.)*5.+3.);
  float start = (1.-d0)*.42;                       // las sombras salen antes
  float k = smoothstep(start, start+.6, e);
  return pow(d0*k, mix(1.7, 1., k));               // nace plana y gana contraste
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  vec2 px = 1./uRes;
  float e0 = texture2D(uExp, vUv).r;
  vec3 col;
  if(uFluid > .5){
    Surf s = surf(uv, .028);
    vec2 flow = texture2D(uVel, vUv).xy/uSimSize; flow.y = -flow.y;
    flow *= .003/(1.+length(flow)*1.4);
    float bend = s.rim*s.rim;
    vec2 off = s.n*bend*s.band*.6*px - flow*s.inside;
    vec2 ca = s.n*(bend*.9+s.rim*.25)*5.*px;
    float dR = density(uv+off+ca, texture2D(uExp, vUv+vec2(off.x+ca.x, -(off.y+ca.y))).r);
    float dG = density(uv+off, texture2D(uExp, vUv+vec2(off.x, -off.y)).r);
    float dB = density(uv+off-ca*.8, texture2D(uExp, vUv+vec2(off.x-ca.x*.8, -(off.y-ca.y*.8))).r);
    col = vec3(silver(dR).r, silver(dG).g, silver(dB).b);
    col *= 1.-s.inside*.05;                         // el papel mojado oscurece un punto
    col = gloss(col, s, 1.);
  } else {
    col = silver(density(uv, e0));
  }
  // Fibra del papel baritado
  float fib = vn(uv*uRes*.5)*.6+vn(uv*uRes*.11)*.4;
  col *= .985+.03*fib;
  // Luz de seguridad: todo se ve en rojo, como en el laboratorio
  if(uSafe > .001){
    float l = lum(col);
    vec2 q = (uv-vec2(.22,-.1))*vec2(uVA,1.);
    float lamp = 1.15-.55*smoothstep(.2, 1.5, length(q));
    vec3 red = vec3(.95,.105,.06)*pow(l, 1.25)*lamp + vec3(.035,0.,0.);
    col = mix(col, red, uSafe);
  }
  gl_FragColor = vec4(col, 1.);
}`;

export function mountRevelado(root) {
  const { el, canvas, $ } = shell(root, 'revelado', {
    kicker: `Laboratorio · copia <b id="rv-n">01</b> / ${pad(NEGS.length)} · <span id="rv-name">${NEGS[0].name}</span>`,
    hint: isNarrow() ? 'Arrastra el dedo: el líquido revela la copia' : 'Pasa el cursor: el líquido es el revelador · la rueda agita la cubeta',
    html: `<div class="rv__meter" aria-live="polite">
        <span class="rv__lab" id="rv-lab">Revelando</span>
        <b class="rv__pct display"><i id="rv-pct">00</i><small>%</small></b>
        <span class="rv__time" id="rv-time">00:00.0</span>
        <i class="rv__bar"><i id="rv-bar"></i></i>
      </div>
      <button type="button" class="rv__next" id="rv-next" data-cursor-ui hidden>Otra copia <span aria-hidden="true">→</span></button>`,
  });
  const sheet = canvas;
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat'); el.insertAdjacentHTML('afterbegin', `<img class="hx__flat" src="${NEGS[0].src}" alt="Retrato de Diego">`); return () => {}; }
  const Q = quad(gl);
  const P = prog(gl, VS, FS), PE = prog(gl, VS, FS_EXP), U = P.u, UE = PE.u;
  const float = canFloat(gl);
  let liquid = null;
  try { liquid = createLiquid(gl, { dyeLife: 2.1, velLife: .8, vorticity: 5, tension: .5, viscosity: .32 }); } catch { liquid = null; }
  let exp = null, probe = target(gl, 16, 9), ew = 0, eh = 0;
  const texs = NEGS.map(() => null);
  let cur = 0, ready = false, alive = true;

  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => {
    if (liquid) { liquid.resize(s.W, s.H); if (!liquid.ok) { liquid.destroy(); liquid = null; } }
    const w = Math.min(720, Math.round(s.cw / 2)), h = Math.max(2, Math.round(w * s.H / s.W));
    if (w !== ew || h !== eh) { exp?.free(); exp = pair(gl, w, h, { half: float }); ew = w; eh = h; }
  } });
  const ptr = pointer(el);
  NEGS.forEach((n, i) => imageTex(gl, n.src, { mips: true }).then(t => { if (!alive || !t) return; texs[i] = t; if (i === 0) { ready = true; el.classList.add('is-ready'); } }));

  // Ondas de agitación: una lámina de revelador cruza la cubeta
  const waves = [];
  const wave = dir => { if (waves.length < 3) waves.push({ p: dir > 0 ? -.08 : 1.08, dir, life: 0 }); };
  let acc = 0;
  const onWheel = e => { e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; acc += d; if (Math.abs(acc) > 90) { wave(Math.sign(acc)); acc = 0; } pulse.raw = d * 20; };
  el.addEventListener('wheel', onWheel, { passive: false });

  let touched = 0, dev = 0, devShown = -1, time = 0, fixed = false, idle = 0, demo = false, moving = false;
  const lab = $('#rv-lab'), pct = $('#rv-pct'), tim = $('#rv-time'), bar = $('#rv-bar'), next = $('#rv-next'), nEl = $('#rv-n'), nameEl = $('#rv-name');

  const reset = () => {
    for (let i = 0; i < 2; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, exp.w.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); exp.swap(); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    dev = 0; time = 0; fixed = false; idle = 0; demo = false;
    lab.textContent = 'Revelando'; next.hidden = true; el.classList.remove('is-fixed');
  };
  // Otra copia: la hoja sale de la cubeta y entra papel nuevo con el siguiente negativo
  const another = async () => {
    if (moving) return;
    moving = true;
    if (!reduced) await sheet.animate([{ transform: 'none' }, { transform: 'translate3d(104%,3%,0) rotate(2.4deg)' }], { duration: 520, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' }).finished.catch(() => {});
    cur = (cur + 1) % NEGS.length;
    nEl.textContent = pad(cur + 1); nameEl.textContent = NEGS[cur].name;
    reset();
    if (!reduced) await sheet.animate([{ transform: 'translate3d(-104%,-2%,0) rotate(-2deg)' }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).finished.catch(() => {});
    sheet.getAnimations().forEach(a => a.cancel());
    moving = false;
  };
  next.addEventListener('click', another);
  const onKey = e => { if (e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey) return; if (e.key === 'Enter' && fixed) another(); else if (e.key === 'r' || e.key === 'R') another(); else if (e.key === ' ') { e.preventDefault(); wave(1); } };
  addEventListener('keydown', onKey);

  let lx = 0, ly = 0, started = false, safe = night() ? 1 : 0, probeT = 0;
  const buf = new Uint8Array(16 * 9 * 4);
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    if (!ready || !exp) return;
    const p = ptr.update(dt, 22), { W, H } = st;
    const active = p.has && (p.type === 'mouse' ? p.seen > 0 : p.down);
    idle = active ? 0 : idle + dt;
    // Nadie ha tocado nada: una primera agitación enseña de qué va
    if (!demo && idle > 1.6 && dev < .05) { demo = true; wave(1); }
    if (liquid) {
      if (active) {
        if (!started) { lx = p.x; ly = p.y; started = true; }
        const d = Math.hypot(p.x - lx, p.y - ly);
        const r = (st.narrow ? .06 : .05) * (1 + Math.min(p.speed / 2600, .5));
        if (d > .4 || p.type !== 'mouse') liquid.splat(lx / W, ly / H, p.x / W, p.y / H, p.vx * .4, p.vy * .4, r, 1.1, W);
        // Salpicaduras al ir deprisa
        if (p.speed > 1100 && Math.random() < dt * 22) {
          const a = Math.atan2(p.vy, p.vx) + (Math.random() - .5) * 1.5, k = 30 + Math.random() * 70;
          const x = p.x + Math.cos(a) * k, y = p.y + Math.sin(a) * k;
          liquid.splat(x / W, y / H, x / W, y / H, Math.cos(a) * p.speed * .5, Math.sin(a) * p.speed * .5, r * (.14 + Math.random() * .16), .95, W);
        }
        lx = p.x; ly = p.y; touched = 1;
      } else started = false;
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i], x0 = w.p;
        w.p += w.dir * dt * 1.25; w.life += dt;
        // Frente irregular: la lámina no avanza recta
        const n = 5;
        for (let k = 0; k < n; k++) {
          const y0 = k / n, y1 = (k + 1) / n, wob = Math.sin(k * 2.1 + w.life * 5 + i) * .03;
          liquid.splat(x0 + wob, y0, w.p + wob, y1, w.dir * 900, Math.sin(k * 1.7 + w.life * 3) * 260, .085, .34, W);
        }
        if (w.p < -.15 || w.p > 1.15) waves.splice(i, 1);
      }
      liquid.step(dt);
      Q.bind();
    }
    // Acumula exposición
    gl.disable(gl.BLEND);
    gl.useProgram(PE.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, exp.w.f); gl.viewport(0, 0, ew, eh);
    bindTex(gl, 0, exp.r.t, UE.uPrev);
    if (liquid) bindTex(gl, 1, liquid.dye, UE.uDye);
    gl.uniform2f(UE.uPx, 1 / ew, 1 / eh);
    gl.uniform4f(UE.uBrush, p.x / W, 1 - p.y / H, !liquid && active ? dt * 1.4 : 0, W / H);
    gl.uniform1f(UE.uGain, liquid ? dt * .46 : 0); gl.uniform1f(UE.uSpread, Math.min(1, dt * .6)); gl.uniform1f(UE.uKeep, 1);
    Q.draw(); exp.swap();
    // Medición cada cuarto de segundo: cuánto papel está ya revelado
    probeT += dt;
    if (probeT > .25) {
      probeT = 0;
      gl.bindFramebuffer(gl.FRAMEBUFFER, probe.f); gl.viewport(0, 0, 16, 9);
      bindTex(gl, 0, exp.r.t, UE.uPrev); gl.uniform1f(UE.uGain, 0); gl.uniform4f(UE.uBrush, 0, 0, 0, 1); gl.uniform1f(UE.uSpread, 0); gl.uniform1f(UE.uKeep, 1 / 1.05);
      Q.draw();
      gl.readPixels(0, 0, 16, 9, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      let s = 0; for (let i = 0; i < buf.length; i += 4) s += Math.min(1, buf[i] / 232);
      dev = s / 144;
    }
    if (!fixed && dev > .005) time += dt;
    if (!fixed && dev > .93) { fixed = true; lab.textContent = 'Copia fijada'; next.hidden = false; el.classList.add('is-fixed'); }
    const shown = Math.round(Math.min(1, dev / .93) * 100);
    if (shown !== devShown) { devShown = shown; pct.textContent = pad(shown); bar.style.transform = `scaleX(${(shown / 100).toFixed(3)})`; }
    const mm = Math.floor(time / 60), ss = time - mm * 60;
    tim.textContent = `${pad(mm)}:${ss.toFixed(1).padStart(4, '0')}`;

    safe = damp(safe, night() ? 1 : 0, 5, dt);
    const T = texs[cur] || texs[0];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch);
    gl.useProgram(P.p);
    bindTex(gl, 0, T.tex, U.uPhoto); bindTex(gl, 1, exp.r.t, U.uExp);
    if (liquid) { bindTex(gl, 2, liquid.dye, U.uDye); bindTex(gl, 3, liquid.vel, U.uVel); const [dw, dh] = liquid.dyeSize, [sw, sh] = liquid.simSize; gl.uniform2f(U.uHPx, 1 / dw, 1 / dh); gl.uniform2f(U.uSimSize, sw, sh); }
    gl.uniform1f(U.uFluid, liquid ? 1 : 0);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform1f(U.uVA, W / H); gl.uniform1f(U.uIA, T.w / T.h);
    gl.uniform2f(U.uFocus, NEGS[cur].focus[0], NEGS[cur].focus[1]);
    gl.uniform1f(U.uZoom, st.narrow ? 1 : 1.04);
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uSafe, safe);
    Q.draw();
    pulse.v = clamp(p.speed / 2600, 0, 1.2) * (active ? 1 : 0); pulse.raw = active ? p.speed : pulse.raw * .9;
  });

  return () => {
    alive = false; stop(); st.destroy(); ptr.destroy();
    el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey);
    pulse.v = 0; pulse.raw = 0;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
