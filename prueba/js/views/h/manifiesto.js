// ABOUT · Manifiesto. Las frases que la web ya dice de Diego, una por escena, y cada una
// vista por un objetivo distinto: ojo de pez, tilt-shift, anamórfico con su destello y,
// al final, un 50 mm limpio. El scroll cambia de escena y la óptica se funde.
import { getGL, ticker, damp, clamp, lerp, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, prog, quad, VS, bindTex, imageTex, GL_COMMON } from './kit.js';
import { LINES, esc, pad } from './abo.js';

const SC = [{ src: '../assets/home/top.webp', lens: 'Ojo de pez · 8 mm', m: [1, 0, 0] }, { src: '../assets/id/manifesto.webp', lens: 'Tilt-shift · 90 mm', m: [0, 1, 0] }, { src: '../assets/id/tunnel.webp', lens: 'Anamórfico · 2×', m: [0, 0, 1] }, { src: '../assets/home/clean.webp', lens: '50 mm · f/1.4', m: [0, 0, 0] }];
const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB; uniform vec2 uRes; uniform vec3 uM; uniform float uVA, uIA, uIB, uMix, uT, uMove;
${GL_COMMON}
vec3 img(vec2 c, float lod){
  // Ojo de pez: el centro se hincha y los bordes se cierran
  float r = length(c), f = mix(1., (1.-.42*r*r)/(1.-.42*.2), uM.x);
  vec2 d = c*mix(1., .8, uM.x)/max(f, .25);
  // Anamórfico: la imagen se comprime en horizontal
  d.x *= mix(1., .78, uM.z);
  vec2 uv = d/vec2(uVA,1.)+.5;
  vec3 a = texture2D(uA, cover(uv, uVA, uIA, vec2(.5,.42)), lod).rgb;
  return uMix < .002 ? a : mix(a, texture2D(uB, cover(uv, uVA, uIB, vec2(.5,.42)), lod).rgb, uMix);
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), c = (uv-.5)*vec2(uVA,1.);
  // Tilt-shift: solo una banda está en foco
  float band = smoothstep(.07, .4, abs(c.y+.02))*uM.y;
  float R = (band*24.+uMove*30.)*uRes.y/900.;
  vec3 col = vec3(0.); float k = (uM.x*.02+uMove*.012)*dot(c,c);
  if(R < .1) col = vec3(img(c*(1.+k), 0.).r, img(c, 0.).g, img(c*(1.-k), 0.).b);
  else { float lod = max(0., log2(R/2.6)); for(int i=0;i<12;i++){ float a = float(i)*2.39996, r = sqrt((float(i)+.5)/12.)*R/uRes.y; vec2 o = vec2(cos(a), sin(a))*r; col += vec3(img((c+o)*(1.+k), lod).r, img(c+o, lod).g, img((c+o)*(1.-k), lod).b); } col /= 12.; }
  col = mix(col, col*col*(3.-2.*col)*1.06, uM.y*.5);             // tilt-shift: color de maqueta
  // Destello anamórfico: una raya azul que cruza y su halo ovalado
  float fy = .34+sin(uT*.4)*.05, fx = -.2+sin(uT*.27)*.3;
  float streak = exp(-abs(c.y+fy-.5)*90.)*exp(-abs(c.x-fx)*1.1) + exp(-pow((c.y+fy-.5)*5., 2.)-pow((c.x-fx)*1.6, 2.))*.3;
  col += vec3(.25,.5,1.)*streak*uM.z*.9;
  col *= 1.-(.25+uM.x*.5)*smoothstep(.3, 1.05, length(c)/length(vec2(uVA,1.)*.5));
  gl_FragColor = vec4(col, 1.);
}`;
export function mountManifiesto(root) {
  const lines = LINES.slice(0, SC.length); while (lines.length < SC.length) lines.push(LINES[LINES.length - 1]);
  const n = SC.length, STEP = 640;
  const { el, canvas, $ } = shell(root, 'manifiesto', {
    gesture: 'y',
    hint: isNarrow() ? 'Desliza: otra frase, otro objetivo' : 'Rueda o ↑ ↓: otra frase, otro objetivo',
    html: `<div class="mf__txt" id="mf">${lines.map((l, i) => `<p class="display" data-i="${i}">${esc(l)}</p>`).join('')}</div><p class="mf__lens"><b id="mf-n">01</b> / ${pad(n)}<span id="mf-l"></span></p>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u, st = stage(el, canvas, { maxDpr: 1.5 });
  let alive = true; const T = SC.map(() => null);
  SC.forEach((s, i) => imageTex(gl, s.src, { mips: true }).then(t => { if (alive && t) { T[i] = t; if (i === 0) el.classList.add('is-ready'); } }));
  const flow = createFlow(el, { axis: 'y', stiffness: 5, step: STEP, min: 0, max: (n - 1) * STEP, snap: t => Math.round(t / STEP) * STEP });
  const P_ = [...el.querySelectorAll('#mf p')]; let cur = -1;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), s = clamp(flow.pos / STEP, 0, n - 1), i0 = Math.min(n - 2, Math.floor(s)), f = s - i0, e = f * f * (3 - 2 * f), near = Math.round(s);
    if (near !== cur) { cur = near; $('#mf-n').textContent = pad(near + 1); $('#mf-l').textContent = SC[near].lens; }
    P_.forEach((p, i) => { const d = s - i, a = clamp(1 - Math.abs(d) * 2.2, 0, 1); p.style.opacity = a.toFixed(3); p.style.transform = `translate3d(0,${(-d * 70).toFixed(1)}px,0)`; p.style.filter = reduced || a > .98 ? '' : `blur(${((1 - a) * 12).toFixed(1)}px)`; p.style.letterSpacing = `${(SC[i].m[2] * .16 * a).toFixed(3)}em`; });
    const A = T[i0], B = T[i0 + 1]; if (!A) return;
    const a = SC[i0].m, b = SC[i0 + 1].m;
    gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p); bindTex(gl, 0, A.tex, U.uA); bindTex(gl, 1, (B || A).tex, U.uB);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform3f(U.uM, lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e));
    gl.uniform1f(U.uVA, st.W / st.H); gl.uniform1f(U.uIA, A.w / A.h); gl.uniform1f(U.uIB, (B || A).w / (B || A).h); gl.uniform1f(U.uMix, B ? e : 0); gl.uniform1f(U.uT, t); gl.uniform1f(U.uMove, reduced ? 0 : Math.sin(Math.PI * f));
    Q.draw(); pulse.v = vel;
  });
  return () => { alive = false; stop(); st.destroy(); flow.destroy(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
