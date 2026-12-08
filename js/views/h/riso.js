// DESIGN · Risografía. Cada lámina se imprime en tres tintas planas (azul, rojo y
// amarillo, las del sistema) con su trama y su grano. Mientras la tira se mueve, las
// planchas se desregistran, cada una a su ritmo; al parar, encajan y la imagen se cierra.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, prog, quad, VS, bindTex, GL_COMMON, night } from './kit.js';
import { POSTS, slideAtlas, ATLAS, postTabs, tabs, esc, pad } from './des.js';

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uAt; uniform vec2 uRes, uCard; uniform float uVA, uPos, uG0, uCount, uVel, uT, uNight, uGap, uSolo;
${GL_COMMON}
${ATLAS}
// Densidad de una tinta en un punto: su canal, con trama de puntos a su ángulo y grano
float ink(vec2 p, float ch, float ang, vec2 off){
  vec2 q = p+off; float i = floor(q.x/(uCard.x+uGap)+.5);
  vec2 l = vec2(q.x-i*(uCard.x+uGap), q.y)/uCard+.5;
  if(l.x < 0. || l.x > 1. || l.y < 0. || l.y > 1.) return 0.;
  vec3 c = slide(uAt, uG0+mod(i, uCount), l);
  float d = 1.-(ch < .5 ? c.r : ch < 1.5 ? c.g : c.b);
  d = smoothstep(.04, .96, d);
  float cs = cos(ang), sn = sin(ang); vec2 r = vec2(q.x*cs-q.y*sn, q.x*sn+q.y*cs)*uRes.y/5.2;
  float dot_ = length(fract(r)-.5)*1.42;
  float ht = smoothstep(.06, -.06, dot_-sqrt(d)*.98);
  float g = vn(q*uRes.y*.9+ch*31.)*.5+vn(q*uRes.y*.23+ch*7.)*.5;
  return mix(ht, d, .35)*(.86+.2*g)*step(.5-.5, 1.);
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), p = (uv-vec2(.5,.47))*vec2(uVA,1.); p.x += uPos;
  vec3 paper = mix(vec3(.953,.949,.933), vec3(.11,.11,.105), uNight);
  paper *= 1.-.035*vn(uv*uRes*.5);
  // Desregistro: cada plancha se va por su lado con la velocidad
  float v = uVel;
  float c = ink(p, 0., .26, vec2(v*.05, v*.012)+vec2(.0008,0.));
  float m = ink(p, 1., 1.31, vec2(-v*.034, -v*.02));
  float y = ink(p, 2., 0., vec2(v*.016, v*.03)+vec2(0.,.0008));
  vec3 col = paper;
  col *= mix(vec3(1.), vec3(.04,.43,.98), c*.92);
  col *= mix(vec3(1.), vec3(.98,.2,.17), m*.9);
  col *= mix(vec3(1.), vec3(1.,.82,.05), y*.9);
  if(uNight > .5) col = paper + (vec3(.2,.55,1.)*c + vec3(1.,.25,.2)*m + vec3(1.,.82,.1)*y)*.62;
  gl_FragColor = vec4(col, 1.);
}`;

export function mountRiso(root) {
  const { el, canvas, $ } = shell(root, 'riso', {
    gesture: 'x',
    kicker: 'Risografía · 3 tintas · azul, rojo, amarillo',
    hint: isNarrow() ? 'Desliza: las tintas se desregistran y encajan al parar' : 'Rueda o arrastra: las tintas se desregistran con la velocidad y encajan al parar · ↑ ↓ cambia de post',
    html: `${postTabs()}<p class="ds__meta"><span id="rs-k"></span><b id="rs-t"></b><em id="rs-d"></em></p>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  const st = stage(el, canvas, { maxDpr: 1.5 });
  const A = slideAtlas(gl, () => el.classList.add('is-ready'));
  let post = POSTS[0], STEP = 400, shown = -1;
  const geo = () => { const h = st.narrow ? .46 : .62; return { w: h * .8, h, gap: .035 }; };
  const flow = createFlow(el, { axis: 'x', stiffness: 6, step: 400, snap: t => Math.round(t / STEP) * STEP });
  const T = tabs(el, p => { post = p; flow.to(0, true); shown = -1; $('#rs-t').textContent = p.title; $('#rs-d').textContent = p.desc; });
  const onKey = e => { if (e.key === 'ArrowDown') { e.preventDefault(); T.set(T.i + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); T.set(T.i - 1); } };
  addEventListener('keydown', onKey, true);
  let v = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const g = geo(); STEP = (g.w + g.gap) * st.H;
    const vel = flow.update(dt); v = damp(v, vel, 9, dt);
    const k = mod(Math.round(flow.pos / STEP), post.slides.length);
    if (k !== shown) { shown = k; $('#rs-k').textContent = `${post.tag} · lámina ${pad(k + 1)} / ${pad(post.slides.length)}`; }
    gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p); bindTex(gl, 0, A.tex, U.uAt);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uCard, g.w, g.h); gl.uniform1f(U.uGap, g.gap);
    gl.uniform1f(U.uVA, st.W / st.H); gl.uniform1f(U.uPos, flow.pos / st.H); gl.uniform1f(U.uG0, post.slides[0].g); gl.uniform1f(U.uCount, post.slides.length);
    gl.uniform1f(U.uVel, reduced ? 0 : clamp(v, -1.3, 1.3)); gl.uniform1f(U.uT, t); gl.uniform1f(U.uNight, night() ? 1 : 0);
    Q.draw();
  });
  return () => { stop(); st.destroy(); A.stop(); flow.destroy(); removeEventListener('keydown', onKey, true); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
