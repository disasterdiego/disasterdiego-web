// RETRATO 3D EN MICROPUNTOS: una cabeza con volumen de verdad (cabeza, cuello y hombros
// cerrados, ~116.000 puntos con color y normal) que, de frente, coincide con la foto.
// El archivo sale de tools/head: photo2head.py (provisional, desde la foto) o
// mesh2points.py (desde un 3D real); la web no distingue uno de otro.
// - Con la rueda (o arrastrando en el móvil) gira sobre sí misma con inercia; al soltar,
//   vuelve de frente. Cuanto más rápido gira, más se abren los puntos.
// - Al pasar el ratón, un fluido en GPU empuja los puntos en pantalla: se apartan, se
//   arremolinan y vuelven. Como es un fluido, nunca se mueve igual dos veces.
// Si el equipo no tiene WebGL2 con color en coma flotante, queda la foto quieta.
import { getGL, program, ticker, damp, clamp, isNarrow, reduced, finePointer } from './lib.js';
import { createLiquid } from './liquid.js';

const IMG = '../assets/home/clean.webp', HEAD = '../assets/home/head.bin';

const VS = `#version 300 es
precision highp float;
in vec3 aPos; in vec2 aNrm; in vec4 aCol;
uniform vec2 uRes, uOrigin, uSimTex;
uniform float uK, uSC, uYaw, uPitch, uT, uIn, uDpr, uSize, uF, uFlowK, uPush, uScatter, uFluid, uNight, uBurst;
uniform sampler2D uVel, uDye;
out vec3 vCol; out float vA;
float h(float n){ return fract(sin(n)*43758.5453); }
vec3 oct(vec2 e){
  vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y));
  if(v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.);
  return normalize(v);
}
void main(){
  float r = aCol.a;
  vec3 p = aPos*uSC*uK;
  vec3 n = oct(aNrm);
  // Al girar deprisa, los puntos se abren hacia fuera, cada uno a su distancia
  p += n*uBurst*uK*(.012 + .05*r*r);
  p.y += uBurst*uK*.012*(h(r*17.3)-.5);
  // Respira un poco
  p += n*sin(uT*.9 + r*40.)*1.1;
  // Entrada: llegan dispersos y se ordenan
  float inn = clamp(uIn*1.25 - r*.25, 0., 1.); inn = inn*inn*(3.-2.*inn);
  p += (1.-inn)*vec3((h(r*13.1)-.5)*uRes.x*.9, (h(r*71.9)-.5)*uRes.y*.9, (h(r*5.3)-.2)*uK*.6);
  // Giro: la rueda y el ratón
  float cy = cos(uYaw), sy = sin(uYaw);
  p = vec3(p.x*cy + p.z*sy, p.y, -p.x*sy + p.z*cy);
  n = vec3(n.x*cy + n.z*sy, n.y, -n.x*sy + n.z*cy);
  float cx = cos(uPitch), sx = sin(uPitch);
  p = vec3(p.x, p.y*cx - p.z*sx, p.y*sx + p.z*cx);
  n = vec3(n.x, n.y*cx - n.z*sx, n.y*sx + n.z*cx);
  float per = uF/max(uF - p.z, 1.);
  vec2 sp = uOrigin + p.xy*per;
  // El fluido, en pantalla: se apartan del rastro y el remolino los arrastra
  float dye = 0.;
  if(uFluid > .5){
    vec2 st = vec2(sp.x/uRes.x, 1.-sp.y/uRes.y);
    vec2 e = uSimTex*1.5;
    dye = texture(uDye, st).r;
    float gx = texture(uDye, st+vec2(e.x,0.)).r - texture(uDye, st-vec2(e.x,0.)).r;
    float gy = texture(uDye, st+vec2(0.,e.y)).r - texture(uDye, st-vec2(0.,e.y)).r;
    vec2 vel = texture(uVel, st).xy;
    vec2 push = -vec2(gx, -gy)/(e*2.)*uPush;
    push /= 1. + length(push)/150.;
    vec2 flow = vec2(vel.x, -vel.y)*uFlowK;
    flow /= 1. + length(flow)/240.;
    float k = .55 + r*.9;
    float d = clamp(dye, 0., 1.6);
    sp += (push + flow)*k + vec2(h(r*91.7+floor(uT*7.))-.5, h(r*37.3+floor(uT*7.))-.5)*d*d*6.;
    per *= 1. + d*(r-.4)*.25;
  }
  gl_Position = vec4(sp.x/uRes.x*2.-1., 1.-sp.y/uRes.y*2., 0., 1.);
  // Solo la cara que mira a cámara; el borde se funde
  float face = smoothstep(-.06, .28, n.z);
  vec3 c = aCol.rgb;
  float lum = dot(c, vec3(.3,.59,.11));
  // Luz suave de arriba a la izquierda: dibuja el volumen al girar sin apagar la foto
  vec3 L = normalize(vec3(-.45, -.5, .75));
  float sh = .8 + .3*dot(n, L);
  c *= mix(1., sh, smoothstep(.02, .35, abs(uYaw) + abs(uPitch)*2.) * .8 + .2);
  c = mix(vec3(lum), c, 1.12);
  c = (c-.5)*1.06+.5;
  if(uNight > .5) c *= .9;
  vCol = clamp(c, 0., 1.);
  gl_PointSize = uSize*mix(.62, 1.12, 1.-pow(lum, 1.25))*per*(1.+clamp(dye,0.,1.)*.35)*(1.+uBurst*.25)*uDpr;
  vA = face*inn*(1.-clamp(dye-.9, 0., 1.)*.35);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vCol; in float vA;
out vec4 o;
void main(){
  vec2 q = gl_PointCoord*2.-1.;
  float d = dot(q,q);
  float a = (1.-smoothstep(.55, 1., d))*vA;
  if(a < .01) discard;
  o = vec4(vCol*a, a);
}`;

export function mountPortrait(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'dp__gl';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  const flat = () => { canvas.remove(); if (!host.querySelector('.dp__flat')) host.insertAdjacentHTML('beforeend', `<img class="dp__flat" src="${IMG}" alt="">`); return () => {}; };
  const gl = getGL(canvas, { antialias: false, preserveDrawingBuffer: true });
  const gl2 = gl && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  if (!gl2) return flat();
  let P;
  try { P = program(gl, VS, FS); } catch (e) { console.error(e); return flat(); }
  const U = P.u;
  let liquid = null;
  try { liquid = createLiquid(gl, { sim: 128, dye: 320, vorticity: 16, velLife: .7, dyeLife: 1.05, pressure: .8, iters: 14, tension: .18, viscosity: .15 }); } catch { liquid = null; }

  // Cada dibujo con su geometría: el fluido pinta un triángulo a pantalla completa en el
  // atributo 0 y los puntos tienen la suya; dos VAO y no se pisan
  const tri = gl.createVertexArray();
  gl.bindVertexArray(tri);
  const tb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, tb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const pts = gl.createVertexArray();
  gl.bindVertexArray(null);

  const narrow = isNarrow();
  let alive = true, count = 0, buf = null, inT = 0, ready = false, SC = 1, CX = 0;
  fetch(HEAD).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(ab => {
    if (!alive) return;
    const dv = new DataView(ab);
    if (String.fromCharCode(...new Uint8Array(ab, 0, 4)) !== 'DDH1') throw new Error('head.bin');
    const n = dv.getUint32(4, true);
    SC = dv.getFloat32(8, true); CX = dv.getFloat32(12, true);
    // En el móvil, un subconjunto (los puntos vienen barajados: cualquier prefijo es uniforme)
    count = narrow ? Math.min(n, 62000) : n;
    gl.bindVertexArray(pts);
    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(ab, 16, count * 12), gl.STATIC_DRAW);
    const at = (name, size, type, norm, off) => { const l = gl.getAttribLocation(P.p, name); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, type, norm, 12, off); };
    at('aPos', 3, gl.SHORT, true, 0); at('aNrm', 2, gl.BYTE, true, 6); at('aCol', 4, gl.UNSIGNED_BYTE, true, 8);
    gl.bindVertexArray(null);
    ready = true;
    host.classList.add('is-ready');
  }).catch(e => { console.warn(e); if (alive) flat(); });

  // Encaje: en escritorio la foto cubre la pantalla; en móvil se aleja y se apoya abajo
  let W = 1, H = 1, dpr = 1, fit = [0, 0, 1, 1];
  const size = () => {
    W = host.clientWidth || innerWidth; H = host.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, narrow ? 1.5 : 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const ir = 1920 / 1080;
    let dw, dh;
    if (narrow) { dh = H * .8; dw = dh * ir; if (dw < W * 1.6) { dw = W * 1.6; dh = dw / ir; } }
    else if (ir > W / H) { dh = H; dw = H * ir; } else { dw = W; dh = W / ir; }
    fit = [(W - dw) / 2, narrow ? H - dh : (H - dh) / 2, dw, dh];
    liquid?.resize(W, H);
    if (liquid && !liquid.ok) { liquid.destroy(); liquid = null; }
  };
  size();
  addEventListener('resize', size, { passive: true });

  // Ratón y fluido
  let tx = null, ty = null, lx = null, ly = null, touched = 0, idle = 0, mx = .5, my = .5;
  // Giro con la rueda: velocidad angular con inercia; al soltar, vuelve de frente
  let spin = 0, spinV = 0, wheelT = 9, burst = 0, look = 0, pitch = 0;
  const onMove = e => { tx = e.clientX; ty = e.clientY; touched = 3; };
  const onWheel = e => {
    if (document.body.classList.contains('menu-open')) return;
    const d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 18 : 1);
    spinV = clamp(spinV + d * .0075, -9, 9);
    wheelT = 0;
  };
  // En el táctil, arrastrar en horizontal también lo gira
  let dragX = null;
  const onDown = e => { onMove(e); if (e.pointerType !== 'mouse') dragX = e.clientX; };
  const onTouchMove = e => {
    onMove(e);
    if (dragX === null || e.pointerType === 'mouse') return;
    const d = e.clientX - dragX; dragX = e.clientX;
    spin += d * .009; spinV = d * .6; wheelT = 0;
  };
  const onUp = e => { if (e.pointerType !== 'mouse') { lx = ly = null; dragX = null; } };
  addEventListener('pointermove', onTouchMove, { passive: true });
  addEventListener('pointerdown', onDown, { passive: true });
  addEventListener('pointerup', onUp, { passive: true });
  addEventListener('pointercancel', onUp, { passive: true });
  addEventListener('wheel', onWheel, { passive: true });

  const TAU = Math.PI * 2;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    if (!ready) return;
    inT = reduced ? 1 : Math.min(1, inT + dt / 1.8);
    touched = Math.max(0, touched - dt);
    wheelT += dt;
    // Giro: inercia mientras se usa la rueda; luego un muelle lo deja de frente (la vuelta
    // más cercana, nunca rebobina)
    if (reduced) { spin = 0; spinV = 0; }
    else if (wheelT < .7 || Math.abs(spinV) > 1.2) { spin += spinV * dt; spinV *= Math.exp(-dt * 2.2); }
    else {
      const target = Math.round(spin / TAU) * TAU;
      spinV += ((target - spin) * 9 - spinV * 5.2) * dt;
      spin += spinV * dt;
      if (Math.abs(target - spin) < 1e-4 && Math.abs(spinV) < 1e-3) { spin = spinV = 0; }
    }
    burst = damp(burst, clamp((Math.abs(spinV) - .5) / 6, 0, 1), 6, dt);

    let px = tx, py = ty, force = 1;
    if (!touched && !reduced) {
      // Sin ratón, una brisa lenta cruza la cara de vez en cuando
      idle += dt;
      const ph = idle * .45;
      const fx = fit[0] + fit[2] * .5, fy = fit[1] + fit[3] * .45;
      px = fx + Math.sin(ph) * fit[2] * .12 + Math.sin(ph * 2.3) * 30;
      py = fy + Math.sin(ph * 1.3 + 1) * fit[3] * .14;
      force = .07 + .09 * Math.max(0, Math.sin(idle * .3));
    }
    gl.bindVertexArray(tri);
    if (px !== null) {
      if (lx === null) { lx = px; ly = py; }
      const dx = px - lx, dy = py - ly, dist = Math.hypot(dx, dy);
      if (liquid && dist > .3) liquid.splat(lx / W, ly / H, px / W, py / H, dx / dt * 1.05 * force, dy / dt * 1.05 * force, (narrow ? .1 : .085), 1.3 * force, W);
      lx = px; ly = py;
      mx = px / W; my = py / H;
    }
    if (finePointer && touched) { look = damp(look, (mx - .5) * .42, 2.6, dt); pitch = damp(pitch, (my - .5) * -.22, 2.6, dt); }
    else { look = damp(look, Math.sin(t * .23) * .12, 1.2, dt); pitch = damp(pitch, Math.sin(t * .17) * .05, 1.2, dt); }
    if (liquid) liquid.step(dt);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.p);
    gl.bindVertexArray(pts);
    const K = fit[3];
    gl.uniform2f(U.uRes, W, H);
    gl.uniform2f(U.uOrigin, fit[0] + fit[2] / 2 - CX * K, fit[1] + K / 2);
    gl.uniform1f(U.uK, K); gl.uniform1f(U.uSC, SC);
    gl.uniform1f(U.uYaw, reduced ? 0 : spin + look); gl.uniform1f(U.uPitch, reduced ? 0 : pitch);
    gl.uniform1f(U.uBurst, burst);
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uIn, inT); gl.uniform1f(U.uDpr, dpr);
    gl.uniform1f(U.uSize, K * 3.6 / 1080 * 1.05);
    gl.uniform1f(U.uF, Math.max(W, H) * 1.6);
    gl.uniform1f(U.uNight, document.documentElement.classList.contains('is-night') ? 1 : 0);
    if (liquid) {
      const [sw] = liquid.simSize, [dw, dh] = liquid.dyeSize;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, liquid.vel); gl.uniform1i(U.uVel, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, liquid.dye); gl.uniform1i(U.uDye, 1);
      gl.uniform2f(U.uSimTex, 1 / dw, 1 / dh);
      gl.uniform1f(U.uFlowK, W / sw * .15);
      gl.uniform1f(U.uPush, 5.5);
      gl.uniform1f(U.uFluid, 1);
    } else gl.uniform1f(U.uFluid, 0);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
  });

  return () => {
    alive = false; stop();
    removeEventListener('resize', size);
    removeEventListener('pointermove', onTouchMove);
    removeEventListener('pointerdown', onDown);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onUp);
    removeEventListener('wheel', onWheel);
    liquid?.destroy();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove();
  };
}
