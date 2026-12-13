// ABOUT · Retrato en capas. Tres capas del mismo retrato, una encima de otra: la foto, la
// trama de fotocopia y el cuerpo tribal. El scroll las va pelando con un borde que se
// rasga, y cada capa trae su texto (los que ya están en la web).
import { DESIGN } from '../../data.js';
import { getGL, ticker, damp, clamp, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, prog, quad, VS, bindTex, imageTex, GL_COMMON, night } from './kit.js';
import { A, esc, pad } from './abo.js';

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB; uniform vec2 uRes; uniform float uVA, uIA, uP, uT, uNight, uVel;
${GL_COMMON}
vec3 photo(vec2 uv){ return texture2D(uA, cover(uv, uVA, uIA, vec2(.5,.4))).rgb; }
vec3 tribal(vec2 uv){ return texture2D(uB, cover(uv, uVA, uIA, vec2(.5,.4))).rgb; }
// Trama: el mismo retrato en puntos de tinta sobre papel
vec3 trama(vec2 uv){
  vec2 g = uv*uRes/7.; g = vec2(g.x*.7071-g.y*.7071, g.x*.7071+g.y*.7071);
  vec2 c = floor(g)+.5; vec2 cu = vec2(c.x*.7071+c.y*.7071, -c.x*.7071+c.y*.7071)*7./uRes;
  float d = 1.-smoothstep(.06, .9, lum(photo(cu)));
  float k = 1.-smoothstep(-.1, .1, length(g-c)-sqrt(d)*.72);
  return mix(mix(PAPER, vec3(.09), uNight), mix(INK, vec3(.9), uNight), k);
}
float edge(vec2 uv, float p){
  // Borde que se rasga en diagonal, con fibras
  float n = fbm(uv*vec2(uVA,1.)*4.+p*2.)*.22+vn(uv*uRes*.08)*.03;
  return smoothstep(-.012, .012, (uv.y*.8+uv.x*.35) - (1.35-p*1.75) - n + .11);
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  float p1 = clamp(uP, 0., 1.), p2 = clamp(uP-1., 0., 1.);
  float e1 = edge(uv, p1), e2 = edge(uv+vec2(.31,.17), p2);
  float k = uVel*.004;
  vec3 a = vec3(photo(uv+vec2(k,0.)).r, photo(uv).g, photo(uv-vec2(k,0.)).b);
  vec3 col = mix(a, trama(uv), e1);
  col = mix(col, tribal(uv), e2);
  // Sombra del papel que se levanta, justo por delante del borde
  float s1 = edge(uv-vec2(.012,.016), p1)-e1, s2 = edge(uv+vec2(.31,.17)-vec2(.012,.016), p2)-e2;
  col *= 1.-clamp(max(-s1, -s2), 0., 1.)*.0 - clamp(max(s1, s2), 0., 1.)*.0;
  col *= 1.-.16*clamp(abs(s1)+abs(s2), 0., 1.);
  gl_FragColor = vec4(col, 1.);
}`;
const LAY = [['01', 'La foto', A.short], ['02', 'La trama', DESIGN[0].desc], ['03', 'El tribal', A.bio]];
export function mountRetrato(root) {
  const { el, canvas, $ } = shell(root, 'retrato', {
    gesture: 'y',
    kicker: 'Retrato · tres capas',
    hint: isNarrow() ? 'Desliza: se pela una capa' : 'Rueda o ↑ ↓: el scroll pela una capa y aparece la de debajo',
    html: `<div class="rt2__txt" id="rt2">${LAY.map((l, i) => `<section data-i="${i}"><p>${l[0]} / 03</p><h2 class="display">${l[1]}</h2><p class="rt2__p">${esc(l[2])}</p></section>`).join('')}</div><ol class="rt2__idx">${LAY.map(l => `<li>${l[0]}</li>`).join('')}</ol>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u, st = stage(el, canvas, { maxDpr: 1.5 });
  let A_ = null, B_ = null, alive = true;
  imageTex(gl, '../assets/home/clean.webp', { mips: true }).then(t => { if (alive && t) { A_ = t; el.classList.add('is-ready'); } });
  imageTex(gl, '../assets/home/under.webp', { mips: true }).then(t => { if (alive && t) B_ = t; });
  const STEP = 700, flow = createFlow(el, { axis: 'y', stiffness: 4.5, step: STEP, min: 0, max: STEP * 2, snap: t => Math.round(t / STEP) * STEP });
  const secs = [...el.querySelectorAll('#rt2 section')], idx = [...el.querySelectorAll('.rt2__idx li')];
  let cur = -1;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), p = flow.pos / STEP, near = Math.round(p);
    if (near !== cur) { cur = near; secs.forEach((s, i) => s.classList.toggle('is-on', i === near)); idx.forEach((s, i) => s.classList.toggle('is-on', i === near)); el.classList.toggle('is-dark', near === 1 ? false : false); }
    if (!A_) return;
    gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p); bindTex(gl, 0, A_.tex, U.uA); bindTex(gl, 1, (B_ || A_).tex, U.uB);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform1f(U.uVA, st.W / st.H); gl.uniform1f(U.uIA, A_.w / A_.h); gl.uniform1f(U.uP, p); gl.uniform1f(U.uT, t); gl.uniform1f(U.uNight, night() ? 1 : 0); gl.uniform1f(U.uVel, reduced ? 0 : vel * 3);
    Q.draw(); pulse.v = vel;
  });
  return () => { alive = false; stop(); st.destroy(); flow.destroy(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
