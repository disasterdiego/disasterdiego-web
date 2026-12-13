// Base común de las home del Lab: armazón, lienzo, puntero, objetivos de pintado y
// los fragmentos de shader que comparten (encuadre, luma, grano). Cada home vive en su
// archivo y se carga solo al entrar.
import { WORLDS, PROJECTS, DESIGN, CONTENT } from '../../data.js';
import { opt, isNarrow, loadImage, texture } from '../../lib.js';

export const pad = n => String(n).padStart(2, '0');
const COUNT = { advertising: PROJECTS.advertising.length, design: DESIGN.length, content: CONTENT.length };
const poster = (u, w) => (u.includes('/video/upload/') ? u.replace('/video/upload/', `/video/upload/c_limit,w_${w},so_2/`).replace(/\.mp4$/i, '.jpg') : opt(u, w));
// Una imagen real por sección (nada inventado: portada, pieza de identidad, clip y retrato)
export const SECTIONS = WORLDS.map((w, i) => ({
  id: w.id, label: w.label, n: pad(i + 1), count: COUNT[w.id] || 0,
  img: { advertising: opt(PROJECTS.advertising[0].cover, 1600), design: '../assets/id/mask.webp', content: poster(CONTENT[0].src, 1200), about: '../assets/home/under.webp' }[w.id],
}));
export const posterOf = poster;

export function shell(root, id, { kicker = '', hint = '', html = '', gesture = '' } = {}) {
  root.innerHTML = `<div class="hx hx--${id}" id="hx"${gesture ? ` data-gesture="${gesture}"` : ''}>
    <canvas class="hx__gl" id="hx-gl"></canvas>${html}
    <h1 class="sr">disasterdiego</h1>
    ${kicker ? `<p class="hx__k">${kicker}</p>` : ''}
    ${hint ? `<p class="hx__hint" id="hx-hint">${hint}</p>` : ''}
    <a class="pt__back" href="#/lab" data-cursor-ui>← Lab</a>
  </div>`;
  const el = root.querySelector('#hx');
  // Una imagen de relleno que no carga no deja el icono de roto: desaparece
  el.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; }, true);
  return { el, canvas: el.querySelector('#hx-gl'), $: s => el.querySelector(s), $$: s => [...el.querySelectorAll(s)] };
}

// Lista de secciones lista para colocar donde cada home la necesite
export const secLinks = (cls = '') => `<nav class="hx__secs ${cls}" aria-label="Secciones">${SECTIONS.map(s =>
  `<a href="#/${s.id}" data-sec="${s.id}" data-cursor-ui><i>${s.n}</i><span>${s.label}</span>${s.count ? `<small>${pad(s.count)}</small>` : ''}</a>`).join('')}</nav>`;

// Tamaño del lienzo en píxeles reales, con tope de densidad
export function stage(el, canvas, { maxDpr = 1.5, onResize } = {}) {
  const s = { W: 1, H: 1, dpr: 1, cw: 2, ch: 2, narrow: false };
  const size = () => {
    s.W = Math.max(1, el.clientWidth); s.H = Math.max(1, el.clientHeight); s.narrow = isNarrow();
    s.dpr = Math.min(devicePixelRatio || 1, s.narrow ? Math.min(maxDpr, 1.5) : maxDpr);
    const cw = Math.max(2, Math.round(s.W * s.dpr)), ch = Math.max(2, Math.round(s.H * s.dpr));
    if (canvas && (canvas.width !== cw || canvas.height !== ch)) { canvas.width = cw; canvas.height = ch; }
    s.cw = cw; s.ch = ch;
    onResize?.(s);
  };
  addEventListener('resize', size, { passive: true });
  size();
  s.refresh = size;
  s.destroy = () => removeEventListener('resize', size);
  return s;
}

// Puntero relativo al armazón: posición, velocidad suavizada (px/s) y si hay ratón a la vista
export function pointer(el) {
  const p = { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, speed: 0, down: false, seen: 0, has: false, type: 'mouse', moved: 0 };
  let tx = 0, ty = 0, first = true;
  const at = e => { const b = el.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top; p.type = e.pointerType || 'mouse'; p.seen = 4; p.has = true; if (first) { p.x = p.px = tx; p.y = p.py = ty; first = false; } };
  const mv = e => { at(e); p.moved++; };
  const dn = e => { if (e.button) return; at(e); p.down = true; if (e.pointerType !== 'mouse') { p.x = p.px = tx; p.y = p.py = ty; } };
  const up = () => { p.down = false; };
  addEventListener('pointermove', mv, { passive: true });
  el.addEventListener('pointerdown', dn);
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  // k: rigidez del seguimiento. Devuelve el propio puntero ya actualizado
  p.update = (dt, k = 26) => {
    p.px = p.x; p.py = p.y;
    const a = 1 - Math.exp(-k * dt);
    p.x += (tx - p.x) * a; p.y += (ty - p.y) * a;
    const ix = (p.x - p.px) / Math.max(dt, .001), iy = (p.y - p.py) / Math.max(dt, .001), b = 1 - Math.exp(-14 * dt);
    p.vx += (ix - p.vx) * b; p.vy += (iy - p.vy) * b; p.speed = Math.hypot(p.vx, p.vy);
    p.seen = Math.max(0, p.seen - dt);
    return p;
  };
  p.target = () => [tx, ty];
  p.destroy = () => { removeEventListener('pointermove', mv); el.removeEventListener('pointerdown', dn); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  return p;
}

// Objetivo de pintado (textura + framebuffer). half: media precisión en coma flotante
export function target(gl, w, h, { half = false, linear = true, depth = false } = {}) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  const f = linear ? gl.LINEAR : gl.NEAREST;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  let rb = null;
  if (depth) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); }
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { t, f: fb, w, h, free() { gl.deleteTexture(t); gl.deleteFramebuffer(fb); if (rb) gl.deleteRenderbuffer(rb); } };
}
export const pair = (gl, w, h, o) => { let a = target(gl, w, h, o), b = target(gl, w, h, o); return { get r() { return a; }, get w() { return b; }, swap() { [a, b] = [b, a]; }, free() { a.free(); b.free(); } }; };
export const isGL2 = gl => typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
export const canFloat = gl => isGL2(gl) && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));

// Textura desde URL; resuelve con { tex, w, h } o null si la imagen falla (la home sigue)
export async function imageTex(gl, src, o) {
  try { const im = await loadImage(src); return { tex: texture(gl, im, o), w: im.naturalWidth, h: im.naturalHeight, img: im }; }
  catch { return null; }
}
// Vídeo silencioso en bucle listo para volcar a textura
export function videoSource(src, { loop = true } = {}) {
  const v = document.createElement('video');
  v.crossOrigin = 'anonymous'; v.muted = true; v.loop = loop; v.playsInline = true; v.preload = 'auto';
  v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  v.src = src;
  return v;
}

// GLSL compartido
export const GL_COMMON = `
float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
// Encuadre «cover»: uv de pantalla (y hacia abajo) → uv de imagen, con punto de interés
vec2 cover(vec2 uv, float va, float ia, vec2 focus){
  vec2 s = va > ia ? vec2(1., ia/va) : vec2(va/ia, 1.);
  return (uv-.5)*s + mix(vec2(.5), focus, 1.-s);
}
vec2 contain(vec2 uv, float va, float ia){
  vec2 s = va > ia ? vec2(va/ia, 1.) : vec2(1., ia/va);
  return (uv-.5)*s + .5;
}
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*vn(p); p = p*2.03+7.1; a *= .5; } return s; }
const vec3 PAPER = vec3(.953,.949,.933);
const vec3 INK = vec3(.067);
`;
export const night = () => document.documentElement.classList.contains('is-night');

// Programa con los atributos en posiciones fijas (aPos = 0): así conviven con el fluido,
// que pinta con el mismo triángulo
export function prog(gl, vs, fs, attribs = ['aPos']) {
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n').slice(0, 4000)); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  attribs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(p, i).name.replace(/\[0\]$/, ''); u[nm] = gl.getUniformLocation(p, nm); }
  return { p, u };
}
// Triángulo a pantalla completa en el atributo 0
export function quad(gl) {
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return { bind() { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }, draw() { gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}
export const VS = `attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos*.5+.5; gl_Position = vec4(aPos,0.,1.); }`;
export const bindTex = (gl, unit, tex, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); if (loc) gl.uniform1i(loc, unit); };

// Superficie de líquido a partir de una altura H(uv) (uv con y hacia abajo): distancia al
// borde en píxeles, normal, menisco y la misma luz que el líquido de la home.
// Necesita: float H(vec2), uniform vec2 uRes (px del lienzo), uniform vec2 uHPx (texel de la altura)
export const GL_SURF = `
struct Surf { float sd; vec2 n; float inside; float rim; float lip; float band; float m; };
Surf surf(vec2 uv, float bandK){
  Surf s; s.m = H(uv);
  vec2 e = uHPx*1.5;
  vec2 gp = vec2(H(uv+vec2(e.x,0.))-H(uv-vec2(e.x,0.)), H(uv+vec2(0.,e.y))-H(uv-vec2(0.,e.y)))/(2.*e*uRes);
  float gn = length(gp)+1e-5;
  s.sd = clamp((s.m-.5)/gn, -80., 80.);
  s.n = -gp/gn;
  s.inside = clamp(s.sd/1.4+.5, 0., 1.);
  s.band = uRes.y*bandK;
  s.rim = (1.-smoothstep(0., s.band, s.sd))*s.inside;
  s.lip = smoothstep(-s.band*.7, 0., s.sd)*(1.-s.inside);
  return s;
}
// Brillo fino arriba a la izquierda, cáustica enfrente y sombra fuera
vec3 gloss(vec3 col, Surf s, float k){
  vec2 L = normalize(vec2(-.55,-.83));
  float toL = dot(s.n, L);
  float edge = smoothstep(.2, 1.6, s.sd)*(1.-smoothstep(2.2, 6.5, s.sd));
  float spec = pow(max(toL,0.), 2.5)*edge;
  float caus = pow(max(-toL,0.), 1.6)*s.rim*(1.-edge);
  float shade = smoothstep(-s.band*.55, 0., s.sd)*(1.-s.inside)*max(-toL*.75+.25,0.);
  col *= 1.-shade*.2*k;
  col *= 1.-s.rim*max(toL,0.)*.1*k;
  col += caus*.16*(.4+col)*k;
  col += spec*.62*k;
  return col;
}`;
