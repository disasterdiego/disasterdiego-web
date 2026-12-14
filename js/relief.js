// HOME · Escultura y foto (ronda 16): en reposo se ve tu busto de escayola (foto 9) sobre el papel;
// por donde pasa el ratón, el líquido destapa la foto real a color (foto 10). Las dos están en la
// misma escala (corte en raccord) y su fondo se ha igualado al papel (tools/head/photo2paper.py).
// · El líquido es una simulación de fluido (liquid.js) que hace de máscara; el canto refracta y brilla.
// · De noche, mapa degradado en blanco y negro (sin color): el papel negro y las dos fotos con la luz
//   invertida, suave, para que la cara se lea con detalle sin deslumbrar.
// · Al entrar, si no mueves el ratón, una pasada lenta recorre la cara; si nadie toca nada,
//   un recorrido fantasma la va descubriendo. El ratón manda siempre.
// · Encuadre: la cara cae donde estaba la de la web publicada (mismos ojos, mismo tamaño de cara).
import { getGL, program, ticker, isNarrow, reduced, pointer, NOISE } from './lib.js';
import { createLiquid } from './liquid.js';

const SRC = ['assets/home/sculpt.webp', 'assets/home/color.webp'];
const IR = 1600 / 1039;
// La foto publicada (1920×1080): ojos al 45,7 % de su alto; de ojos a barbilla, 24,2 %.
// Las nuevas: ojos al 50,8 %; de ojos a barbilla, 24,6 %
const PUB = { ir: 16 / 9, eyes: .457, face: .242 }, OWN = { eyes: .508, face: .246 };

const FLUID = { sim: 128, dye: 560, vorticity: 1.2, velLife: .22, dyeLife: 1.3, pressure: .8, iters: 12, tension: .5, viscosity: .55 };

let cached = null;
const load = src => new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => im.decode().then(() => res(im), () => res(im)); im.onerror = rej; im.src = src; });
const getImages = () => cached || (cached = Promise.all(SRC.map(load)));

const VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos*.5+.5; gl_Position = vec4(aPos, 0., 1.); }`;

const FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 outC;
uniform sampler2D uS, uC, uDye;
uniform vec2 uRes; uniform vec4 uFit; uniform vec3 uPaper;
uniform float uNight, uMinEx, uReady, uHasDye, uT, uWarp;
${NOISE}
const vec3 PD = vec3(.953, .949, .933);
float dyeAt(vec2 uv){ return uHasDye > .5 ? texture(uDye, uv).r : 0.; }
vec2 toUv(vec2 p){ return (p - uFit.xy)/uFit.zw; }
float luma(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
// Ronda 16e: solo bajan las altas luces y los blancos (sombras y medios, como en la foto).
// Se aplica a las dos fotos para que el corte entre ellas siga casando
// 15/12/2026: la home pasa al blanco del papel (antes la curva dejaba la pared en gris #d2d1ce).
// La pared queda exactamente en el papel; por encima (los brillos del mármol) se comprime mucho para
// que la piedra no se queme, y por debajo se oscurecen un poco los medios para que el relieve se lea.
vec3 lows(vec3 c){
  float L = luma(c), W = luma(PD), Lh = L;
  if(L > W) Lh = W + (L - W)*.32;
  else if(L > .45) Lh = L - .045*sin(3.14159*(L - .45)/(W - .45));
  return c*(Lh/max(L, 1e-3));
}
// Ronda 16g. El fondo de la página es el mismo gris que toma la pared de las fotos (de día y de noche),
// así no hay salto. Además, lejos de la figura la pared se funde poco a poco con ese gris liso
// (elipses generosas para cabeza y hombros): solo cuentan la silueta y el retrato.
float LB(){ return luma(lows(PD)); }
const vec3 NB = vec3(.218, .216, .211), NT = vec3(1., .993, .973);
vec3 base(){ return uNight > .5 ? NB : lows(PD); }
float figure(vec2 iu){
  float head = smoothstep(1.3, .8, length((iu - vec2(.5, .36))/vec2(.27, .36)));
  float body = smoothstep(1.25, .8, length((iu - vec2(.5, 1.02))/vec2(.5, .44)));
  return max(head, body)*smoothstep(1., .86, iu.y)*smoothstep(0., .04, iu.y);
}
// Noche: degradado blanco y negro invertido, continuo. Pendiente finita en el tono de la pared
// (antes la curva disparaba las diferencias mínimas de la pared y salían bandas) y sin recortar
// los negros (antes el pelo y las sombras más oscuras se quedaban planos)
vec3 night(float L, float top){
  if(L >= LB()) return NB - (L - LB())*.6;
  float f = clamp((LB() - L)/(LB() - .03), 0., 1.);
  f = 1. - pow(1. - f, 1.6);
  return mix(NB, NT*top, f);
}
vec3 S(vec2 iu){
  vec3 s = lows(texture(uS, clamp(iu, 0., 1.)).rgb);
  if(uNight > .5) s = night(luma(s), .74);
  return mix(base(), s, figure(iu)*uReady);
}
vec3 C(vec2 iu){
  vec3 c = lows(texture(uC, clamp(iu, 0., 1.)).rgb);
  if(uNight > .5) c = night(luma(c), .64);
  return mix(base(), c, figure(iu)*uReady);
}
void main(){
  vec2 px = vec2(vUv.x, 1.-vUv.y)*uRes;
  vec2 iu = toUv(px);
  float dd = dyeAt(vUv);
  // El tinte del fluido es la máscara; el canto refracta la foto y brilla
  vec2 e = 6./uRes;
  vec2 g = vec2(dyeAt(vUv+vec2(e.x,0.)) - dyeAt(vUv-vec2(e.x,0.)), -(dyeAt(vUv+vec2(0.,e.y)) - dyeAt(vUv-vec2(0.,e.y))));
  float ex = smoothstep(.08, .6, dd + (fbm(px*.012 + uT*.05) - .5)*.3*smoothstep(0., .3, dd));
  ex = max(ex*ex*(3.-2.*ex), uMinEx);
  vec3 col = mix(S(iu), C(toUv(px + g*uFit.w*uWarp)), ex);
  float rim = clamp(length(g)*3.2, 0., 1.);
  float lit = dot(normalize(g + 1e-5), normalize(vec2(-.6, -.8)));
  col += rim*rim*(uNight > .5 ? .05 : .1)*max(lit, 0.);
  col -= rim*rim*(uNight > .5 ? .03 : .06)*max(-lit, 0.);
  // Poro muy fino del papel
  col *= 1. - (fbm(px*.06) - .5)*.03;
  // Tramado de 1/255 para que los degradados suaves no hagan escalones
  col += (fract(sin(dot(px, vec2(12.9898, 78.233)))*43758.5453) - .5)/255.;
  outC = vec4(col, 1.);
}`;

export function mountRelief(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'rl__gl';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  const flat = () => { canvas.remove(); return () => {}; };
  const gl = getGL(canvas, { antialias: false });
  const gl2 = gl && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  if (!gl2) return flat();
  let P;
  try { P = program(gl, VS, FS); } catch (e) { console.error(e); return flat(); }
  const U = P.u;

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(P.p, 'aPos');
  for (const l of new Set([0, loc])) { if (l < 0) continue; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
  gl.bindVertexArray(null);

  let W = 1, H = 1, fit = [0, 0, 1, 1];
  let liquid = null;
  const makeLiquid = () => {
    // v3: en el móvil, el dedo revela poco y se cierra antes (antes se borraba media cara de un toque)
    try { liquid = createLiquid(gl, isNarrow() ? { ...FLUID, dyeLife: .75, velLife: .14, vorticity: .6 } : FLUID); } catch { liquid = null; }
    liquid?.resize(W, H);
    if (liquid && !liquid.ok) { liquid.destroy(); liquid = null; }
  };

  let alive = true, tex = [null, null], ready = 0;
  getImages().then(ims => {
    if (!alive) return;
    tex = ims.map(im => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.generateMipmap(gl.TEXTURE_2D);
      return t;
    });
    host.classList.add('is-ready');
  }).catch(() => { if (alive) flat(); });

  // Encuadre de la web publicada: dónde quedaban sus ojos y qué alto tenía su cara
  const narrow = isNarrow();
  const size = () => {
    W = host.clientWidth || innerWidth; H = host.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, narrow ? 1.5 : 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    let dwp, dhp;
    if (narrow) { dhp = H * .76; dwp = dhp * PUB.ir; if (dwp < W) { dwp = W; dhp = W / PUB.ir; } }
    else if (PUB.ir > W / H) { dhp = H; dwp = H * PUB.ir; } else { dwp = W; dhp = W / PUB.ir; }
    const eyes = (H - dhp) / 2 + dhp * PUB.eyes;
    const dh = dhp * PUB.face / OWN.face, dw = dh * IR;
    fit = [(W - dw) / 2, eyes - dh * OWN.eyes, dw, dh];
    liquid?.resize(W, H);
    if (liquid && !liquid.ok) { liquid.destroy(); liquid = null; }
  };
  size();
  makeLiquid();
  addEventListener('resize', size, { passive: true });

  let tx = null, ty = null, lx = null, ly = null, still = 9, ghost = 0, t = 0;
  if (pointer.x >= 0 && performance.now() - pointer.t < 4000) { tx = pointer.x; ty = pointer.y; still = 0; }
  const onMove = e => { tx = e.clientX; ty = e.clientY; still = 0; };
  const onUp = e => { if (e.pointerType !== 'mouse') { lx = ly = null; tx = ty = null; } };
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerdown', onMove, { passive: true });
  addEventListener('pointerup', onUp, { passive: true });
  addEventListener('pointercancel', onUp, { passive: true });

  let sweep = reduced ? 1 : 0;
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    t += dt;
    const night = document.documentElement.classList.contains('is-night');
    still += dt;
    let px = null, py = null, force = narrow ? .85 : 1, rad = narrow ? .06 : .085;
    if (tx !== null && still < 2.4) {
      px = tx; py = ty; sweep = 1;
    } else if (sweep < 1) {
      sweep = Math.min(1, sweep + dt / 3.2);
      const k = sweep, fx = fit[0] + fit[2] * .5, fy = fit[1] + fit[3] * .45;
      px = fx + (k - .5) * fit[2] * .3 + Math.sin(k * 7) * fit[2] * .018;
      py = fy + Math.sin(k * Math.PI * 2) * fit[3] * .15;
      force = .8; rad *= 1.4;
      if (sweep >= 1) lx = ly = null;
    } else if (!reduced) {
      ghost += dt;
      const ph = ghost * .3, fx = fit[0] + fit[2] * .5, fy = fit[1] + fit[3] * .48;
      px = fx + Math.sin(ph) * fit[2] * .12 + Math.sin(ph * 2.7) * fit[2] * .02;
      py = fy + Math.sin(ph * 1.31 + 1.2) * fit[3] * .22;
      force = .7 * Math.max(0, Math.sin(ghost * .36)) ** .6;
    }
    gl.bindVertexArray(vao);
    if (px !== null && liquid) {
      if (lx === null) { lx = px; ly = py; }
      const dx = px - lx, dy = py - ly, dist = Math.hypot(dx, dy);
      if (dist > .3 && force > .02) liquid.splat(lx / W, ly / H, px / W, py / H, dx / dt * (narrow ? .05 : .14) * force, dy / dt * (narrow ? .05 : .14) * force, rad, force, W);
      lx = px; ly = py;
    } else if (px === null) { lx = ly = null; }
    if (liquid) liquid.step(dt);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(P.p);
    ready = tex[0] ? Math.min(1, ready + dt / .45) : 0;
    gl.uniform2f(U.uRes, W, H);
    gl.uniform4f(U.uFit, fit[0], fit[1], fit[2], fit[3]);
    if (night) gl.uniform3f(U.uPaper, .085, .085, .082); else gl.uniform3f(U.uPaper, .953, .949, .933);
    gl.uniform1f(U.uNight, night ? 1 : 0);
    gl.uniform1f(U.uMinEx, reduced ? .7 : 0);
    gl.uniform1f(U.uReady, ready);
    gl.uniform1f(U.uT, t);
    // v3 · rondas 3 y 4: el canto apenas refracta (antes la foto a color se deformaba mucho)
    gl.uniform1f(U.uWarp, narrow ? .012 : .022);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[0]); gl.uniform1i(U.uS, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[1]); gl.uniform1i(U.uC, 1);
    if (liquid) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, liquid.dye); gl.uniform1i(U.uDye, 2); }
    gl.uniform1f(U.uHasDye, liquid ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  });

  const off = () => {
    alive = false; stop();
    removeEventListener('resize', size);
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerdown', onMove);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onUp);
    liquid?.destroy();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove();
  };
  return off;
}
