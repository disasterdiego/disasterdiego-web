// PROYECTO · Capas. El líquido del cursor deja ver lo que hay debajo de la pieza final:
// el volumen en arcilla o el dibujo a línea. Aviso: aquí esas capas están SIMULADAS a
// partir de la propia pieza (relieve por luminancia y detección de bordes) para enseñar
// la mecánica; en la web real serían el boceto y el 3D en gris de cada proyecto.
import { getGL, ticker, damp, clamp, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { createLiquid } from '../../liquid.js';
import { pulse } from '../../flow.js';
import { shell, stage, pointer, canFloat, prog, quad, VS, bindTex, GL_COMMON, GL_SURF, night } from './kit.js';
import { withProject, esc, pad } from './proj.js';

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uTex, uDye; uniform vec2 uRes, uHPx, uMouse, uTx; uniform float uVA, uIA, uLayer, uHead, uFluid, uNight, uT;
${GL_COMMON}
float H(vec2 uv){ float d = length((uv-uMouse)*vec2(uVA,1.)); float h = 1.25*exp(-d*d/(uHead*uHead)); if(uFluid > .5) h += texture2D(uDye, vec2(uv.x,1.-uv.y)).r; return h; }
${GL_SURF}
vec2 iu(vec2 uv){ return cover(uv, uVA, uIA, vec2(.5)); }
float L(vec2 p){ return lum(texture2D(uTex, p).rgb); }
float Lb(vec2 p, float r){ vec2 e = uTx*r; return (L(p)+L(p+vec2(e.x,0.))+L(p-vec2(e.x,0.))+L(p+vec2(0.,e.y))+L(p-vec2(0.,e.y))+L(p+e)+L(p-e)+L(p+vec2(e.x,-e.y))+L(p+vec2(-e.x,e.y)))/9.; }
// Arcilla: la luminancia hace de relieve y se ilumina de lado, en blanco mate
vec3 clay(vec2 p){
  float r = 5.; vec2 e = uTx*r;
  vec2 g = vec2(Lb(p+vec2(e.x,0.), r)-Lb(p-vec2(e.x,0.), r), Lb(p+vec2(0.,e.y), r)-Lb(p-vec2(0.,e.y), r));
  vec3 n = normalize(vec3(-g*7., 1.));
  float d = clamp(dot(n, normalize(vec3(-.5,-.6,.62))), 0., 1.), ao = .7+.3*smoothstep(.0,.6,Lb(p, 9.));
  return mix(vec3(.36,.355,.345), vec3(.95,.945,.925), d*d*(3.-2.*d))*ao;
}
// Línea: bordes a lápiz sobre papel, con rayado en las sombras y pauta de construcción
vec3 line(vec2 p, vec2 uv){
  vec2 e = uTx*1.4;
  float gx = L(p+vec2(e.x,-e.y))+2.*L(p+vec2(e.x,0.))+L(p+e)-L(p-e)-2.*L(p-vec2(e.x,0.))-L(p+vec2(-e.x,e.y));
  float gy = L(p+vec2(-e.x,e.y))+2.*L(p+vec2(0.,e.y))+L(p+e)-L(p-e)-2.*L(p-vec2(0.,e.y))-L(p+vec2(e.x,-e.y));
  float m = smoothstep(.07,.34,length(vec2(gx,gy)));
  vec2 px = uv*uRes;
  float hatch = step(.62, fract((px.x+px.y)/7.))*smoothstep(.42,.12,Lb(p,4.))*.3;
  vec2 gr = abs(fract(px/64.)-.5)*64.;
  vec3 c = vec3(.965,.96,.94)*(1.-.035*vn(px*.7));
  c = mix(c, vec3(.3,.5,.95), (1.-smoothstep(0.,1.1,min(gr.x,gr.y)))*.16);
  return c*(1.-clamp(m*(.75+.25*vn(px*.9))+hatch, 0., .92));
}
vec3 layer(vec2 p, vec2 uv, float k){ return k < .5 ? texture2D(uTex, p).rgb : k < 1.5 ? clay(p) : line(p, uv); }
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), px = 1./uRes;
  Surf s = surf(uv, .03);
  float bend = s.rim*s.rim; vec2 off = s.n*bend*s.band*.6*px, ca = s.n*(bend*.9+s.rim*.25)*6.*px;
  vec3 top = texture2D(uTex, iu(uv)).rgb;
  vec3 under = vec3(layer(iu(uv+off+ca), uv, uLayer).r, layer(iu(uv+off), uv, uLayer).g, layer(iu(uv+off-ca*.8), uv, uLayer).b);
  vec3 col = gloss(mix(top, under, s.inside), s, 1.);
  gl_FragColor = vec4(col, 1.);
}`;
const NAMES = ['Volumen', 'Línea'];
export const mountCapas = withProject((root, c, sw) => {
  const pics = c.medias.filter(m => m.kind === 'image' && !/\.gif/i.test(m.url)).slice(0, 7);
  const { el, canvas, $, $$ } = shell(root, 'capas', {
    kicker: 'Capas · simuladas a partir de la pieza final',
    hint: isNarrow() ? 'Arrastra el dedo: el líquido enseña la capa de debajo' : 'Pasa el líquido por la pieza · rueda o 1 · 2 para cambiar de capa',
    html: `<div class="cp2__lay" role="group" aria-label="Capa que enseña el líquido">${NAMES.map((n, i) => `<button type="button" data-l="${i + 1}" data-cursor-ui><i>${pad(i + 1)}</i>${n}</button>`).join('')}</div>
      <ol class="cp2__pics">${pics.map((m, i) => `<li><button type="button" data-i="${i}" data-cursor-ui aria-label="Pieza ${i + 1}"><img src="${m.thumb}" alt="" draggable="false"></button></li>`).join('')}</ol>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl || !pics.length) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  let liquid = null; if (canFloat(gl)) { try { liquid = createLiquid(gl, { dyeLife: 1.6, velLife: .6, vorticity: 5, tension: .5, viscosity: .32 }); } catch { liquid = null; } }
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => { if (liquid) { liquid.resize(s.W, s.H); if (!liquid.ok) { liquid.destroy(); liquid = null; } } } });
  const ptr = pointer(el);
  let alive = true, cur = null, layer = 1, pi = 0;
  const T = pics.map(() => null);
  const pick = i => { pi = i; $$('.cp2__pics button').forEach((b, k) => b.classList.toggle('is-on', k === i)); if (T[i]) { cur = T[i]; return; } loadImage(pics[i].src).then(im => { if (!alive) return; T[i] = { tex: texture(gl, im, { mips: false }), a: im.naturalWidth / im.naturalHeight, w: im.naturalWidth, h: im.naturalHeight }; if (pi === i) cur = T[i]; el.classList.add('is-ready'); }).catch(() => {}); };
  const setL = l => { layer = clamp(l, 1, 2); $$('.cp2__lay button').forEach(b => b.classList.toggle('is-on', +b.dataset.l === layer)); };
  pick(0); setL(1);
  el.addEventListener('click', e => { const a = e.target.closest('[data-l]'), b = e.target.closest('[data-i]'); if (a) setL(+a.dataset.l); else if (b) pick(+b.dataset.i); });
  let acc = 0;
  const onWheel = e => { e.preventDefault(); acc += e.deltaY; if (Math.abs(acc) > 80) { setL(layer === 1 ? 2 : 1); acc = 0; } };
  el.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => { if (e.key === '1') setL(1); else if (e.key === '2') setL(2); else if (e.key === 'ArrowRight') pick((pi + 1) % pics.length); else if (e.key === 'ArrowLeft') pick((pi - 1 + pics.length) % pics.length); };
  addEventListener('keydown', onKey);
  let lx = 0, ly = 0, started = false, head = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05); if (!cur) return;
    const p = ptr.update(dt, 20), { W, H } = st, has = p.has && (p.type === 'mouse' ? p.seen > 0 : p.down);
    head = damp(head, 1, 4, dt);
    if (liquid) { if (has) { if (!started) { lx = p.x; ly = p.y; started = true; } liquid.splat(lx / W, ly / H, p.x / W, p.y / H, p.vx * .4, p.vy * .4, .06 * (1 + Math.min(p.speed / 2600, .5)), p.speed > 60 ? 1.1 : 0, W); lx = p.x; ly = p.y; } else started = false; liquid.step(dt); Q.bind(); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p);
    bindTex(gl, 0, cur.tex, U.uTex);
    if (liquid) { bindTex(gl, 1, liquid.dye, U.uDye); const [dw, dh] = liquid.dyeSize; gl.uniform2f(U.uHPx, 1 / dw, 1 / dh); } else gl.uniform2f(U.uHPx, 1 / st.cw, 1 / st.ch);
    gl.uniform1f(U.uFluid, liquid ? 1 : 0); gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uTx, 1 / cur.w, 1 / cur.h);
    gl.uniform2f(U.uMouse, p.has ? p.x / W : .5 + Math.sin(t * .6) * .12, p.has ? p.y / H : .5 + Math.cos(t * .5) * .08);
    gl.uniform1f(U.uVA, W / H); gl.uniform1f(U.uIA, cur.a); gl.uniform1f(U.uLayer, layer); gl.uniform1f(U.uHead, (st.narrow ? .16 : .2) * head); gl.uniform1f(U.uNight, night() ? 1 : 0); gl.uniform1f(U.uT, t);
    Q.draw();
    pulse.v = has ? clamp(p.speed / 2600, 0, 1.2) : 0;
  });
  return () => { alive = false; stop(); st.destroy(); ptr.destroy(); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey); pulse.v = 0; gl.getExtension('WEBGL_lose_context')?.loseContext(); };
});
