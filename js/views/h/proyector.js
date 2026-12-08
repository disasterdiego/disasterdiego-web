// ADVERTISING · Proyector. Una campaña cada vez, proyectada en la pared. El cambio es el
// de un proyector de diapositivas: la que estaba sale de lado, un instante de luz blanca,
// entra la siguiente y el foco busca hasta clavar.
import { getGL, ticker, damp, clamp, reduced, isNarrow, bindDrag } from '../../lib.js';
import { pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell, stage, prog, quad, VS, bindTex, GL_COMMON, night, pad } from './kit.js';
import { ADS, N, metaHTML, meta, covers, open } from './adv.js';

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB; uniform vec2 uRes, uBox; uniform float uVA, uIA, uIB, uS, uBlur, uT, uNight, uDir;
${GL_COMMON}
// Diapositiva dentro de la ventanilla: q en -1..1; fuera de la película, luz de la lámpara
vec3 slide(sampler2D t, float ia, vec2 q, float off){
  q.x -= off;
  if(abs(q.x) > 1. || abs(q.y) > 1.) return vec3(1.,.975,.92);
  vec2 uv = q*.5+.5; float ba = uBox.x/uBox.y;
  vec2 s = ba > ia ? vec2(1., ia/ba) : vec2(ba/ia, 1.);
  return texture2D(t, (uv-.5)*s+.5).rgb;
}
vec3 gate(vec2 q){
  // 0–.32 sale la anterior · .32–.46 luz · .46–.8 entra la nueva
  float o = smoothstep(0., .32, uS), i = smoothstep(.46, .8, uS);
  float back = sin(i*3.14159)*.035*(1.-i);
  vec3 a = slide(uA, uIA, q, -uDir*o*o*2.4);
  vec3 b = slide(uB, uIB, q, uDir*((1.-i)*(1.-i)*2.4 - back));
  return uS < .4 ? a : b;
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), p = (uv-vec2(.5,.42))*vec2(uVA,1.);
  // Pared: papel en penumbra
  float amb = mix(.3, .1, uNight);
  vec3 wall = PAPER*(amb+.04*vn(uv*uRes*.4)) * (1.-.25*length(p));
  // Proyección con algo de trapecio y esquinas de marquito
  vec2 q = p/(uBox*.5); q.x *= 1.+q.y*.012;
  vec2 d = abs(q)-1.+.05; float sd = length(max(d,0.))+min(max(d.x,d.y),0.)-.05;
  float soft = .004+uBlur*.0009;
  float inside = 1.-smoothstep(-soft, soft, sd);
  vec3 img = vec3(0.);
  float R = uBlur/uRes.y/(uBox.y*.5), k = dot(q,q)*.004;
  for(int n=0;n<10;n++){
    float a = float(n)*2.39996, r = sqrt((float(n)+.5)/10.)*R;
    vec2 o = vec2(cos(a),sin(a))*r;
    img += vec3(gate(q*(1.+k)+o).r, gate(q+o).g, gate(q*(1.-k)+o).b);
  }
  img /= 10.;
  // Lámpara: más luz en el centro; motas de polvo en el objetivo
  img *= 1.08-.3*dot(q,q)*.5;
  for(int n=0;n<5;n++){ vec2 c = vec2(h21(vec2(float(n),3.)), h21(vec2(float(n),9.)))*1.7-.85; img *= 1.-.22*smoothstep(.035,.0,length(q-c)-.004*float(n)); }
  float flick = 1.+.012*sin(uT*47.)+.01*sin(uT*113.);
  vec3 col = wall + img*inside*flick*.94*PAPER;
  col += vec3(1.,.96,.88)*.07*exp(-max(sd,0.)*5.)*(1.-inside);
  gl_FragColor = vec4(col, 1.);
}`;

export function mountProyector(root) {
  const { el, canvas, $, $$ } = shell(root, 'proyector', {
    gesture: 'x',
    kicker: 'Proyector · carrusel de diapositivas',
    hint: isNarrow() ? 'Desliza para pasar · toca para abrir' : 'Rueda, ← → o arrastra para pasar · clic para abrir la campaña',
    html: `${metaHTML('is-light')}<ol class="pj__tray" aria-hidden="true">${ADS.map(() => '<li></li>').join('')}</ol>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  const st = stage(el, canvas, { maxDpr: 1.5 });
  const C = covers(gl, { onLoad: i => { if (i === 0) el.classList.add('is-ready'); } });
  const M = meta(el), slots = $$('.pj__tray li');
  let cur = 0, next = 0, s = 1, dir = 1, blur = 0, bv = 0, queued = 0, ticked = false;
  const label = i => { M.set(i); slots.forEach((n, k) => n.classList.toggle('is-on', k === i)); };
  label(0);
  const go = d => {
    if (s < 1) { queued = d; return; }
    dir = d; next = (cur + d + N) % N; s = reduced ? .99 : 0; ticked = false; sound.shutter?.();
  };
  let acc = 0, lastW = 0;
  const onWheel = e => { e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; const now = performance.now(); if (now - lastW > 260) acc = 0; lastW = now; acc += d; if (Math.abs(acc) > 60) { go(Math.sign(acc)); acc = 0; } };
  el.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => { if (e.metaKey || e.ctrlKey) return; if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Enter') open(ADS[cur], box()); };
  addEventListener('keydown', onKey);
  const box = () => { const b = el.getBoundingClientRect(), [w, h] = size(); return { left: b.left + (st.W - w) / 2, top: b.top + st.H * .42 - h / 2, width: w, height: h }; };
  const size = () => { const h = Math.min(st.H * (st.narrow ? .34 : .54), st.W * (st.narrow ? .9 : .62) / 1.5); return [h * 1.5, h]; };
  const offDrag = bindDrag(el, { onEnd: (e) => {}, onMove: (dx, dy, e, tx) => { if (Math.abs(tx) > 70 && s >= 1) { go(tx < 0 ? 1 : -1); } }, onTap: e => { if (!e.target.closest('a,button')) open(ADS[cur], box()); } });
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    if (s < 1) {
      s = Math.min(1, s + dt / .95);
      if (!ticked && s > .4) { ticked = true; label(next); sound.tick?.(); }
      if (s >= 1) { cur = next; bv = 16; if (queued) { const q = queued; queued = 0; go(q); } }
    }
    bv += (-blur * 130 - bv * 9) * dt; blur += bv * dt;
    const moving = s < 1 ? Math.sin(Math.PI * clamp((s - .0) / .8, 0, 1)) : 0;
    const [w, h] = size();
    gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p);
    bindTex(gl, 0, C.get(cur), U.uA); bindTex(gl, 1, C.get(next), U.uB);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uBox, w / st.H, h / st.H);
    gl.uniform1f(U.uVA, st.W / st.H); gl.uniform1f(U.uIA, C.a(cur)); gl.uniform1f(U.uIB, C.a(next));
    gl.uniform1f(U.uS, s >= 1 ? 0 : s); gl.uniform1f(U.uDir, dir);
    gl.uniform1f(U.uBlur, (Math.abs(blur) * 22 + moving * 3) * st.ch / 900); gl.uniform1f(U.uT, t); gl.uniform1f(U.uNight, night() ? 1 : 0);
    if (s >= 1) { bindTex(gl, 1, C.get(cur), U.uB); gl.uniform1f(U.uIB, C.a(cur)); }
    Q.draw();
    pulse.v = moving * dir; pulse.raw = moving * 900 * dir;
  });
  return () => { stop(); st.destroy(); C.stop(); offDrag(); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey); pulse.v = 0; pulse.raw = 0; gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
