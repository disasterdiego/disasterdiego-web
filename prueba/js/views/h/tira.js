// ADVERTISING · Tira de película. Las campañas son fotogramas de 35 mm que pasan por la
// ventanilla: perforaciones, el arrastre a saltos de la cruz de Malta, desenfoque de
// movimiento y la película curvándose hacia los rodillos. El fotograma que se para en la
// ventanilla está iluminado; si es un spot propio, se reproduce.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow, texture } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell, stage, prog, quad, VS, bindTex, videoSource, GL_COMMON, night, pad } from './kit.js';
import { ADS, N, metaHTML, meta, open } from './adv.js';
import { coverAtlas, ATLAS_GLSL } from './atlasimg.js';

const PITCH = 19, STEP = 300; // paso del fotograma en mm de película; px de rueda por fotograma
const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uAtlas, uVid, uEdge; uniform vec2 uRes; uniform float uVA, uPos, uVel, uCx, uHW, uT, uNight, uVidOn, uVidA, uCur, uJit;
${GL_COMMON}
${ATLAS_GLSL}
const float NP = ${N}.;
float rbox(vec2 p, vec2 b, float r){ vec2 d = abs(p)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
// Película en mm: x en -17.5..17.5; y a lo largo de la tira. Devuelve color y opacidad
vec4 film(vec2 m, float lit){
  float fi = floor(m.y/${PITCH}.+.5), ly = m.y-fi*${PITCH}.;
  vec3 base = vec3(.075,.068,.06);
  float a = .93;
  // Perforaciones: cuatro por fotograma a cada lado
  float py = mod(m.y+2.375, 4.75)-2.375;
  float perf = rbox(vec2(abs(m.x)-14.6, py), vec2(1.4,1.), .35);
  a *= smoothstep(-.06, .06, perf);
  // Fotograma
  float fr = rbox(vec2(m.x, ly), vec2(11., 8.), .25);
  float idx = mod(fi, NP);
  vec2 uv = vec2(m.x/22.+.5, ly/16.+.5);
  vec3 img;
  if(idx < .5 && uVidOn > .5 && abs(fi-uCur) < .5){ float fa = 22./16.; vec2 s = fa > uVidA ? vec2(1., uVidA/fa) : vec2(fa/uVidA, 1.); img = texture2D(uVid, (uv-.5)*s+.5).rgb; }
  else img = atlas(uAtlas, idx, (uv-.5)*vec2(.86,1.)+.5);
  float inFr = 1.-smoothstep(-.05, .05, fr);
  vec3 c = mix(base, img*mix(.34, 1.06, lit), inFr);
  // Rótulo de borde
  vec2 eu = vec2((m.x-15.9)/1.5, fract(m.y/${PITCH}.));
  if(eu.x > 0. && eu.x < 1.) c = mix(c, vec3(.95,.66,.25)*mix(.5,1.,lit), texture2D(uEdge, eu).r*.9);
  return vec4(c, mix(a, 1., inFr));
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), p = (uv-.5)*vec2(uVA,1.);
  vec3 paper = mix(PAPER, vec3(.067,.067,.065), uNight);
  // Ventanilla: la luz del proyector, justo detrás del fotograma del centro
  float mmPer = uHW/17.5, x = (p.x-uCx)/mmPer + uJit;
  float gate = (1.-smoothstep(8.2, 9.6, abs(p.y/mmPer)))*(1.-smoothstep(11.4, 12.6, abs(x)));
  vec3 bg = paper*(1.-.03*vn(uv*uRes*.5)) + vec3(1.,.97,.9)*gate*mix(.12,.5,uNight);
  // La tira se curva hacia los rodillos de arriba y abajo
  float R = .78, s = clamp(p.y/R, -1., 1.), th = asin(s), yl = R*th;
  float inStrip = 1.-smoothstep(17.5-.08, 17.5+.08, abs(x));
  vec4 f = vec4(0.);
  float blur = uVel*2.2;
  for(int i=0;i<7;i++){
    float o = (float(i)-3.)/3.*blur;
    float my = yl/mmPer + uPos + o + uJit*.5;
    f += film(vec2(x, my), 1.-smoothstep(7., 10.5, abs(yl/mmPer+o)));
  }
  f /= 7.;
  // Brillo de la emulsión al curvarse, y caída de luz hacia los rodillos
  float c = cos(th);
  f.rgb = f.rgb*(.25+.75*c*c) + vec3(1.)*pow(max(sin(th*2.4+.5),0.), 18.)*.1*(1.-c);
  // Sombra de la tira sobre el papel
  float sh = (1.-smoothstep(17.5, 20.5, abs(x-.9)))*(1.-inStrip)*.14;
  vec3 col = mix(bg*(1.-sh), mix(bg, f.rgb, f.a), inStrip);
  col *= 1.+.012*sin(uT*50.)*gate;
  gl_FragColor = vec4(col, 1.);
}`;

export function mountTira(root) {
  const { el, canvas } = shell(root, 'tira', {
    gesture: 'y',
    kicker: '35 mm · 4 perforaciones · 24 fps',
    hint: isNarrow() ? 'Desliza: la película avanza fotograma a fotograma · toca para abrir' : 'Rueda o ↑ ↓: la película avanza a saltos · clic en el fotograma para abrir',
    html: metaHTML('ti__meta'),
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  const st = stage(el, canvas, { maxDpr: 1.5 });
  const A = coverAtlas(gl, () => el.classList.add('is-ready')), M = meta(el);
  // Rótulo de borde de la película
  const ec = document.createElement('canvas'); ec.width = 48; ec.height = 512;
  const ex = ec.getContext('2d'); ex.fillStyle = '#000'; ex.fillRect(0, 0, 48, 512); ex.fillStyle = '#fff'; ex.font = "400 26px 'Syne Mono', monospace"; ex.textBaseline = 'middle'; ex.textAlign = 'center';
  ex.save(); ex.translate(24, 256); ex.rotate(Math.PI / 2); ex.fillText('DISASTERDIEGO  5219  ▸  SAFETY FILM', 0, 2); ex.restore();
  const edge = texture(gl, ec);
  const vsrc = ADS[0].video, video = vsrc && !reduced ? videoSource(vsrc) : null, vtex = texture(gl, null);
  let vok = false; video?.addEventListener('loadeddata', () => { vok = true; });

  const geo = () => { const hw = st.narrow ? Math.min(.36, st.W / st.H * .44) : .3; return { hw, cx: st.narrow ? 0 : -st.W / st.H * .15 }; };
  const rect = () => { const { hw, cx } = geo(), mm = hw / 17.5 * st.H, b = el.getBoundingClientRect(); return { left: b.left + st.W / 2 + cx * st.H - 11 * mm, top: b.top + st.H / 2 - 8 * mm, width: 22 * mm, height: 16 * mm }; };
  const flow = createFlow(el, { axis: 'y', stiffness: 11, step: STEP, snap: t => Math.round(t / STEP) * STEP,
    onTap: e => { if (!e.target.closest('a,button')) open(ADS[mod(Math.round(flow.pos / STEP), N)], rect()); } });
  let last = 0, vel = 0, shown = -99, playing = false;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    flow.update(dt);
    // Arrastre intermitente: el fotograma se queda quieto en la ventanilla y salta al siguiente
    const p = flow.pos / STEP, i = Math.floor(p), f = p - i, shaped = i + f * f * f * (f * (f * 6 - 15) + 10);
    const raw = (shaped - last) / Math.max(dt, .001); last = shaped;
    vel = damp(vel, raw, 18, dt);
    const cur = Math.round(shaped), idx = mod(cur, N);
    if (cur !== shown) { shown = cur; M.set(idx); sound.tick?.(); }
    const rest = Math.abs(shaped - cur) < .02 && Math.abs(vel) < .15;
    if (video) { const want = rest && idx === 0; if (want && !playing) { playing = true; video.play().catch(() => {}); } else if (!want && playing) { playing = false; video.pause(); } }
    if (vok && playing && video.readyState >= 2) { gl.bindTexture(gl.TEXTURE_2D, vtex); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); } catch { vok = false; } }
    const { hw, cx } = geo();
    gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p);
    bindTex(gl, 0, A.tex, U.uAtlas); bindTex(gl, 1, vtex, U.uVid); bindTex(gl, 2, edge, U.uEdge);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform1f(U.uVA, st.W / st.H);
    gl.uniform1f(U.uPos, shaped * PITCH); gl.uniform1f(U.uVel, reduced ? 0 : clamp(vel, -9, 9)); gl.uniform1f(U.uCx, cx); gl.uniform1f(U.uHW, hw);
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uNight, night() ? 1 : 0);
    gl.uniform1f(U.uVidOn, vok && playing ? 1 : 0); gl.uniform1f(U.uVidA, vok ? video.videoWidth / video.videoHeight : 1.78); gl.uniform1f(U.uCur, cur);
    // Vaivén de ventanilla: la película nunca está del todo quieta
    gl.uniform1f(U.uJit, reduced ? 0 : (Math.sin(t * 31) * .5 + Math.sin(t * 17.3)) * .035);
    Q.draw();
    pulse.v = clamp(vel / 6, -1.2, 1.2); pulse.raw = vel * 300;
  });
  return () => { stop(); st.destroy(); A.stop(); flow.destroy(); if (video) { video.pause(); video.removeAttribute('src'); video.load(); } gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
