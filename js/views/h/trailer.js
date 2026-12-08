// PROYECTO · Tráiler del siguiente. El final de un caso no es un título: al seguir
// bajando, una masa de líquido sube desde abajo y dentro corre un tráiler de tres
// segundos del caso siguiente, a cortes rápidos, con su nombre calado. Si sigues, lo
// llena todo y entras. El cursor también abre ventanas al tráiler.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { createLiquid } from '../../liquid.js';
import { createFlow, pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell, stage, pointer, canFloat, prog, quad, VS, bindTex, GL_COMMON, GL_SURF, night } from './kit.js';
import { withProject, build, mediaTag, esc, pad } from './proj.js';

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB, uDye, uText; uniform vec2 uRes, uHPx; uniform float uVA, uIA, uIB, uP, uT, uCut, uFluid, uNight, uZoom;
${GL_COMMON}
float H(vec2 uv){
  // Nivel del líquido: sube con el empuje, con oleaje y una panza en el centro
  float lvl = 1.08-uP*1.3, x = uv.x*uVA;
  float w = sin(x*3.1+uT*1.3)*.022+sin(x*7.3-uT*1.9)*.011+(fbm(vec2(x*2.2, uT*.3))-.5)*.07 - .05*exp(-pow((uv.x-.5)*2.4, 2.));
  float h = smoothstep(-.03, .03, uv.y-lvl-w)*1.2;
  if(uFluid > .5) h += texture2D(uDye, vec2(uv.x, 1.-uv.y)).r;
  return h;
}
${GL_SURF}
vec3 reel(vec2 uv){
  // Corte duro entre planos, con un empujón de zoom y un fogonazo en el empalme
  vec2 q = (uv-.5)/uZoom+.5;
  vec3 a = texture2D(uA, cover(q, uVA, uIA, vec2(.5))).rgb;
  return a + smoothstep(.1, 0., uCut)*.55;
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), px = 1./uRes;
  Surf s = surf(uv, .03);
  float bend = s.rim*s.rim; vec2 off = s.n*bend*s.band*.6*px, ca = s.n*(bend*.9+s.rim*.25)*6.*px + vec2(.0015,0.);
  vec3 in_ = vec3(reel(uv+off+ca).r, reel(uv+off).g, reel(uv+off-ca*.8).b);
  in_ = mix(in_, vec3(.97,.965,.95), texture2D(uText, uv+off).r*.96);
  if(s.inside < .002){ gl_FragColor = vec4(gloss(vec3(0.), s, 1.)*0., 0.); }
  vec3 paper = mix(PAPER, vec3(.067,.067,.065), uNight);
  vec3 col = gloss(mix(paper, in_, s.inside), s, 1.);
  // Fuera del líquido el lienzo es transparente: debajo sigue el final del caso, en HTML
  float a = max(s.inside, smoothstep(-s.band*.6, 0., s.sd)*.5);
  gl_FragColor = vec4(col*a, a);
}`;

export const mountTrailer = withProject((root, c, sw) => {
  const nx = build(c.next), last = c.medias[c.medias.length - 1];
  const { el, canvas, $ } = shell(root, 'trailer', {
    gesture: 'y',
    kicker: 'Final de caso',
    hint: isNarrow() ? 'Sigue deslizando: sube el tráiler del siguiente' : 'Sigue bajando: sube el tráiler del siguiente caso · llénalo todo para entrar',
    html: `<article class="tr__end"><figure>${mediaTag(last)}</figure><p>Fin · ${c.n} / ${c.total}</p><h2 class="display">${esc(c.title)}</h2><dl><div><dt>Cliente</dt><dd>${esc(c.client || '—')}</dd></div><div><dt>Papel</dt><dd>${esc(c.role || c.cat)}</dd></div><div><dt>Fecha</dt><dd>${esc(c.date)}</dd></div></dl></article>
      <p class="tr__push" id="tr-push"><i><i id="tr-bar"></i></i><span>Siguiente · ${nx.n} / ${nx.total}</span></p>`,
  });
  const gl = getGL(canvas, { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  let liquid = null; if (canFloat(gl)) { try { liquid = createLiquid(gl, { dyeLife: 1.1, velLife: .6, vorticity: 5, tension: .5, viscosity: .32 }); } catch { liquid = null; } }
  const text = texture(gl, null);
  let alive = true;
  const draw = s => {
    const cv = document.createElement('canvas'); cv.width = s.cw; cv.height = s.ch; const x = cv.getContext('2d'), k = s.cw / s.W;
    x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const words = nx.title.split(' '), lines = s.narrow && words.length > 1 ? words : [nx.title];
    x.font = "400 100px 'Syne Mono', monospace"; const adv = Math.max(...lines.map(l => x.measureText(l).width)) / 100;
    const fs = Math.min(cv.width * .9 / adv, cv.height * (s.narrow ? .13 : .3));
    x.font = `400 ${fs}px 'Syne Mono', monospace`;
    lines.forEach((l, i) => x.fillText(l, cv.width / 2, cv.height * .56 + (i - (lines.length - 1) / 2) * fs * .86 + fs * .32));
    x.font = `400 ${13 * k}px 'Syne Mono', monospace`;
    x.fillText(`SIGUIENTE CASO  ·  ${nx.cat.toUpperCase()}  ·  ${nx.date}`, cv.width / 2, cv.height * .56 - fs * (lines.length * .43 + .22));
    gl.bindTexture(gl.TEXTURE_2D, text); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  };
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => { if (liquid) { liquid.resize(s.W, s.H); if (!liquid.ok) { liquid.destroy(); liquid = null; } } draw(s); } });
  document.fonts?.load("400 100px 'Syne Mono'").then(() => { if (alive) { draw(st); el.classList.add('is-ready'); } }).catch(() => el.classList.add('is-ready'));
  const ptr = pointer(el);
  // Planos del tráiler: las piezas del caso siguiente
  const shots = []; nx.medias.slice(0, 8).forEach(m => loadImage(m.thumb.replace(/w_520/, 'w_1100').replace(/&w=520/, '&w=1100')).then(im => { if (alive) shots.push({ tex: texture(gl, im), a: im.naturalWidth / im.naturalHeight }); }).catch(() => {}));
  const SPAN = 900; let gone = false;
  const flow = createFlow(el, { axis: 'y', stiffness: 5, step: SPAN / 3, min: 0, max: SPAN, snap: t => (t > SPAN * .72 ? SPAN : t < SPAN * .16 ? 0 : t) });
  const bar = $('#tr-bar');
  let lx = 0, ly = 0, started = false, peek = 0, shot = -1, idle = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), p0 = clamp(flow.pos / SPAN, 0, 1);
    idle = Math.abs(vel) > .01 ? 0 : idle + dt;
    // Sin tocar nada, el líquido asoma solo: es la invitación
    peek = damp(peek, p0 < .02 && idle > 1.2 ? .2 + Math.sin(t * 1.1) * .02 : 0, 2.5, dt);
    const p = Math.max(p0, peek);
    bar.style.transform = `scaleX(${p0.toFixed(3)})`;
    if (p0 >= .995 && !gone) { gone = true; sound.shutter?.(); setTimeout(() => { location.hash = `#/p/${nx.id}`; }, 240); }
    const q = ptr.update(dt, 20), { W, H } = st, has = q.has && (q.type === 'mouse' ? q.seen > 0 : q.down);
    if (liquid) { if (has) { if (!started) { lx = q.x; ly = q.y; started = true; } liquid.splat(lx / W, ly / H, q.x / W, q.y / H, q.vx * .4, q.vy * .4, .045 * (1 + Math.min(q.speed / 2600, .5)), q.speed > 80 ? 1.1 : 0, W); lx = q.x; ly = q.y; } else started = false; liquid.step(dt); Q.bind(); }
    const n = shots.length, ct = t / .38, k = n ? mod(Math.floor(ct), n) : -1, f = ct - Math.floor(ct);
    if (k !== shot && k >= 0) shot = k;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!n) return;
    gl.useProgram(P.p);
    bindTex(gl, 0, shots[k].tex, U.uA); bindTex(gl, 2, text, U.uText);
    if (liquid) { bindTex(gl, 1, liquid.dye, U.uDye); const [dw, dh] = liquid.dyeSize; gl.uniform2f(U.uHPx, 1 / dw, 1 / dh); } else gl.uniform2f(U.uHPx, 1 / st.cw, 1 / st.ch);
    gl.uniform1f(U.uFluid, liquid ? 1 : 0); gl.uniform2f(U.uRes, st.cw, st.ch);
    gl.uniform1f(U.uVA, W / H); gl.uniform1f(U.uIA, shots[k].a); gl.uniform1f(U.uP, p); gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uCut, reduced ? 1 : f); gl.uniform1f(U.uZoom, 1.04 + f * .07); gl.uniform1f(U.uNight, night() ? 1 : 0);
    Q.draw();
    pulse.v = vel;
  });
  return () => { alive = false; stop(); st.destroy(); ptr.destroy(); flow.destroy(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
});
