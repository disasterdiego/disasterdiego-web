// PRUEBA v3 · HOME 3D (versión secundaria, ?home=cara o ?home=boxhead)
// Tu cabeza en 3D hecha de puntos (assets/home/head.bin, la misma que salió de tu retrato) o tu
// Boxhead (el cubo de papel, muestreado en puntos desde assets/boxhead/atlas.webp).
// · Mira hacia el cursor (en el móvil, se gira arrastrando).
// · Por abajo se deshace: el cuello se abre en una niebla de colores pastel, como en la referencia.
// · Por donde pasa el ratón (o el dedo) los puntos se sueltan, salen volando y se tiñen; al poco
//   vuelven a su sitio. El rastro es una lista de toques que se apagan con el tiempo.
// También la usa la intro «Polvo» (js/intros.js): progress() la arma y out() la deshace.
import { getGL, program, ticker, damp, clamp, isNarrow, reduced, finePointer, loadImage } from './lib.js';
import { place, CELL, TILES } from './boxhead.js';

const NT = 24;
const VS = `#version 300 es
precision highp float;
in vec3 aPos; in vec3 aNrm; in vec4 aCol;
uniform vec2 uRes, uCenter;
uniform float uScale, uYaw, uPitch, uT, uIn, uDpr, uSize, uF, uBot0, uBot1, uNight, uBurst, uOut, uRev;
uniform vec4 uTrail[${NT}];
uniform int uNT;
out vec3 vCol; out float vA;
float h(float n){ return fract(sin(n)*43758.5453); }
vec3 pastel(float k){ return vec3(.9,.85,.93) + vec3(.1,.13,.07)*cos(6.2831*(k + vec3(0.,.3,.62))); }
void main(){
  float r = aCol.a;
  float r1 = h(r*91.7+.3), r2 = h(r*37.3+.7), r3 = h(r*13.9+.1);
  vec3 p = aPos, n = aNrm;
  // Por abajo se deshace en una niebla de colores que respira
  float b = smoothstep(uBot0, uBot1, p.y);
  float sw = uT*.35 + r1*6.2831;
  p.x += (r1-.5)*b*b*1.1 + sin(sw)*b*.05;
  p.z += (r2-.5)*b*b*.7;
  p.y += b*b*(.08 + .3*r3) + sin(uT*.5 + r2*6.2831)*b*.035;
  // Entrada: llegan de una nube de polvo y se ordenan, de arriba abajo
  float inn = clamp(uIn*1.6 - r*.45 - (p.y + .7)*.12, 0., 1.); inn = inn*inn*(3.-2.*inn);
  vec3 dust = vec3((r1-.5)*2.6, (r2-.5)*1.8 - .2, (r3-.5)*1.6);
  p = mix(dust, p, inn);
  // Salida (intro): se deshace hacia arriba como polvo
  float o = uOut*uOut;
  p += vec3((r1-.5)*.9, -(.35 + 1.1*r2), (r3-.5)*.7)*o*(.35 + r);
  // Giro (y hacia abajo en pantalla)
  float cy = cos(uYaw), sy = sin(uYaw);
  p = vec3(p.x*cy + p.z*sy, p.y, -p.x*sy + p.z*cy); n = vec3(n.x*cy + n.z*sy, n.y, -n.x*sy + n.z*cy);
  float cx = cos(uPitch), sx = sin(uPitch);
  p = vec3(p.x, p.y*cx - p.z*sx, p.y*sx + p.z*cx); n = vec3(n.x, n.y*cx - n.z*sx, n.y*sx + n.z*cx);
  float per = uF/max(uF - p.z*uScale, 1.);
  vec2 sp = uCenter + p.xy*uScale*per;
  // El rastro del ratón: los puntos se sueltan y salen volando
  float F = 0.; vec2 push = vec2(0.);
  for(int j = 0; j < ${NT}; j++){
    if(j >= uNT) break;
    vec4 tr = uTrail[j];
    vec2 d = sp - tr.xy;
    float f = tr.z*exp(-dot(d,d)/(tr.w*tr.w));
    F += f; push += d/(length(d) + 1.)*f;
  }
  F = min(F + uBurst, 1.6);
  float k = uScale/450.;
  sp += (push*(30. + 150.*r3) + vec2(r1-.5, r2-.5)*F*190. + n.xy*F*60. - vec2(0., F*F*(30. + 110.*r2)))*k;
  gl_Position = vec4(sp.x/uRes.x*2.-1., 1.-sp.y/uRes.y*2., 0., 1.);
  float face = smoothstep(-.12, .22, n.z);
  vec3 c = aCol.rgb;
  vec3 L = normalize(vec3(-.45, -.55, .75));
  c *= .8 + .32*max(dot(n, L), 0.);
  float ir = clamp(F, 0., 1.);
  vec3 pc = pastel(p.x*.45 + p.y*.3 + uT*.04 + r1*.18);
  c = mix(c, pc, max(smoothstep(0., .7, b), ir*.9));
  c = mix(c, pastel(r1 + uT*.05), clamp(o*1.4, 0., 1.));
  if(uNight > .5) c *= .92;
  vCol = clamp(c, 0., 1.);
  float al = face*inn;
  al *= 1. - smoothstep(.35, 1., b)*(.8 + .2*r3);
  al *= 1. - smoothstep(.25, 1.1, F)*(r3 > .4 ? .95 : .35);
  al *= 1. - clamp(o*(.6 + .8*r), 0., 1.);
  vA = al;
  gl_PointSize = uSize*per*(1. + b*1.8*r1 + F*.8*r1)*uDpr;
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vCol; in float vA;
out vec4 o;
void main(){
  vec2 q = gl_PointCoord*2.-1.;
  float d = dot(q,q);
  float a = (1.-smoothstep(.5, 1., d))*vA;
  if(a < .01) discard;
  o = vec4(vCol*a, a);
}`;

// Cabeza: head.bin (DDH1 · n · escala · centro x · n × [pos 3×int16, normal oct 2×int8, rgba])
async function loadHead(max) {
  const ab = await fetch('../assets/home/head.bin').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
  const dv = new DataView(ab);
  if (String.fromCharCode(...new Uint8Array(ab, 0, 4)) !== 'DDH1') throw new Error('head.bin');
  const n = Math.min(dv.getUint32(4, true), max), CX = dv.getFloat32(12, true);
  const out = new Float32Array(n * 10);
  for (let i = 0; i < n; i++) {
    const s = 16 + i * 12, o = i * 10;
    out[o] = dv.getInt16(s, true) / 32767 - CX; out[o + 1] = dv.getInt16(s + 2, true) / 32767; out[o + 2] = dv.getInt16(s + 4, true) / 32767;
    let ex = dv.getInt8(s + 6) / 127, ey = dv.getInt8(s + 7) / 127, ez = 1 - Math.abs(ex) - Math.abs(ey);
    if (ez < 0) { const tx = (1 - Math.abs(ey)) * (ex >= 0 ? 1 : -1), ty = (1 - Math.abs(ex)) * (ey >= 0 ? 1 : -1); ex = tx; ey = ty; }
    const l = Math.hypot(ex, ey, ez) || 1;
    out[o + 3] = ex / l; out[o + 4] = ey / l; out[o + 5] = ez / l;
    out[o + 6] = dv.getUint8(s + 8) / 255; out[o + 7] = dv.getUint8(s + 9) / 255; out[o + 8] = dv.getUint8(s + 10) / 255; out[o + 9] = dv.getUint8(s + 11) / 255;
  }
  // Encaje: de la coronilla (-0,66) a la barbilla (0,2) es lo que se ve entero; el cuello se deshace
  return { data: out, n, top: -.66, bottom: .3, cy: -.2, bot: [.2, .62], size: .0062, look: .36 };
}

// Boxhead: las seis caras del cubo de papel, muestreadas en una rejilla con un poco de azar
async function loadCube(G) {
  const img = await loadImage('assets/boxhead/atlas.webp');
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  const px = x.getImageData(0, 0, c.width, c.height).data, cw = c.width / 3, ch = c.height / 2;
  const A = { top: Math.PI / 2, lower: Math.PI / 2, back: Math.PI / 2, left: Math.PI / 2, right: Math.PI / 2 };
  // Debajo del cubo, una cola de polvo (con los colores del borde de abajo de la cara): es lo que
  // se deshace en niebla, como el cuello de la cabeza
  const TAIL = Math.round(G * G * .9);
  const n = TILES.length * G * G + TAIL, out = new Float32Array(n * 10);
  let k = 0, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const t of TILES) {
    const [cx, cy] = CELL[t];
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const u = (i + .2 + rnd() * .6) / G, v = (j + .2 + rnd() * .6) / G;
      const p = place(t, u, v, A);
      const X = p[0], Y = -p[1], Z = p[2];
      const ax = Math.abs(X), ay = Math.abs(Y), az = Math.abs(Z);
      const nrm = ax >= ay && ax >= az ? [Math.sign(X), 0, 0] : ay >= az ? [0, Math.sign(Y), 0] : [0, 0, Math.sign(Z)];
      const sx = Math.min(c.width - 1, Math.floor((cx + u) * cw)), sy = Math.min(c.height - 1, Math.floor((cy + v) * ch)), q = (sy * c.width + sx) * 4;
      const o = k++ * 10;
      out[o] = X; out[o + 1] = Y; out[o + 2] = Z;
      out[o + 3] = nrm[0]; out[o + 4] = nrm[1]; out[o + 5] = nrm[2];
      out[o + 6] = px[q] / 255; out[o + 7] = px[q + 1] / 255; out[o + 8] = px[q + 2] / 255; out[o + 9] = rnd();
    }
  }
  const [fx, fy] = CELL.front;
  for (let i = 0; i < TAIL; i++) {
    const t = rnd() ** .8, w = 1 - .35 * t;
    const X = (rnd() * 2 - 1) * w, Z = (rnd() * 2 - 1) * w * .9, Y = 1 + t * 1.1;
    const sx = Math.min(c.width - 1, Math.floor((fx + .5 + (X / 2) * .9) * cw)), sy = Math.floor((fy + .97) * ch), q = (sy * c.width + sx) * 4;
    const o = k++ * 10;
    out[o] = X; out[o + 1] = Y; out[o + 2] = Z;
    out[o + 3] = 0; out[o + 4] = .3; out[o + 5] = .95;
    out[o + 6] = px[q] / 255; out[o + 7] = px[q + 1] / 255; out[o + 8] = px[q + 2] / 255; out[o + 9] = rnd();
  }
  return { data: out, n, top: -1, bottom: 1, cy: .1, bot: [.72, 1.9], size: 2.9 / G, look: .55 };
}

// opts: model 'cara' | 'boxhead'; auto (se arma sola al cargar; si no, progress()); fit (alto en
// pantalla de la parte visible, 0…1); cy (centro vertical, 0…1)
export function mountHead3(host, { model = 'cara', auto = true, fit, cy } = {}) {
  const narrow = isNarrow();
  const canvas = document.createElement('canvas');
  canvas.className = 'h3__gl';
  canvas.setAttribute('aria-hidden', 'true');
  const haze = document.createElement('i');
  haze.className = 'h3__haze';
  host.append(haze, canvas);
  const gl = getGL(canvas, { antialias: false, alpha: true, premultipliedAlpha: true });
  const gl2 = gl && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const api = { ready: null, progress() {}, out() {}, burst() {}, destroy() { canvas.remove(); haze.remove(); } };
  if (!gl2) { host.classList.add('is-ready', 'h3--flat'); api.ready = Promise.resolve(false); return api; }
  let P;
  try { P = program(gl, VS, FS); } catch (e) { console.error(e); api.ready = Promise.resolve(false); return api; }
  const U = P.u;
  const vao = gl.createVertexArray();
  let M = null, alive = true;
  api.ready = (model === 'boxhead' ? loadCube(narrow ? 104 : 150) : loadHead(narrow ? 62000 : 1e9)).then(m => {
    if (!alive) return false;
    M = m;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW);
    const at = (name, size, off) => { const l = gl.getAttribLocation(P.p, name); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 40, off); };
    at('aPos', 3, 0); at('aNrm', 3, 12); at('aCol', 4, 24);
    gl.bindVertexArray(null);
    host.classList.add('is-ready');
    size();
    return true;
  }).catch(e => { console.warn(e); host.classList.add('is-ready'); return false; });

  let W = 1, H = 1, dpr = 1, scale = 1, cx0 = 0, cy0 = 0;
  const size = () => {
    W = host.clientWidth || innerWidth; H = host.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, narrow ? 1.75 : 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (!M) return;
    const span = M.bottom - M.top;
    const f = fit ?? (model === 'boxhead' ? (narrow ? .3 : .4) : (narrow ? .46 : .6));
    scale = Math.min(f * H / span, (narrow ? .9 : .5) * W / (model === 'boxhead' ? 2.2 : .85));
    cx0 = W / 2; cy0 = H * (cy ?? (narrow ? .42 : .47)) - M.cy * scale;
    // La niebla: debajo de la barbilla, ancha
    const hy = cy0 + (M.bot[0] + .22) * scale;
    Object.assign(haze.style, { left: `${cx0}px`, top: `${hy + (model === 'boxhead' ? scale * .55 : 0)}px`, width: `${scale * (model === 'boxhead' ? 3.4 : 2)}px`, height: `${scale * (model === 'boxhead' ? 1.6 : 1.1)}px` });
  };
  size();
  addEventListener('resize', size, { passive: true });

  // Rastro: toques que se apagan; el ratón añade uno cada pocos píxeles
  const trail = [];
  const tbuf = new Float32Array(NT * 4);
  let lx = null, ly = null, mx = .5, my = .5, touched = 0, inside = false;
  const add = (x, y, s) => { trail.push({ x, y, s }); if (trail.length > NT) trail.shift(); };
  const onMove = e => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    mx = x / W; my = y / H; touched = 2.5; inside = true;
    if (lx === null) { lx = x; ly = y; add(x, y, .5); return; }
    const d = Math.hypot(x - lx, y - ly), step = 12;
    if (d < step) return;
    const n = Math.min(6, Math.floor(d / step));
    for (let i = 1; i <= n; i++) add(lx + (x - lx) * i / n, ly + (y - ly) * i / n, .36);
    lx = x; ly = y;
  };
  const onLeave = () => { inside = false; lx = ly = null; };
  // Móvil: arrastrar en horizontal también la gira
  let dragX = null, spin = 0, spinV = 0;
  const onDown = e => { lx = ly = null; onMove(e); if (e.pointerType !== 'mouse') dragX = e.clientX; };
  const onPM = e => { onMove(e); if (dragX === null || e.pointerType === 'mouse') return; const d = e.clientX - dragX; dragX = e.clientX; spin += d * .006; spinV = d * .4; };
  const onUp = e => { if (e.pointerType !== 'mouse') { dragX = null; lx = ly = null; } };
  addEventListener('pointermove', onPM, { passive: true });
  addEventListener('pointerdown', onDown, { passive: true });
  addEventListener('pointerup', onUp, { passive: true });
  addEventListener('pointercancel', onUp, { passive: true });
  document.addEventListener('pointerleave', onLeave);

  let inT = 0, inTarget = auto ? 1 : 0, outT = 0, outTarget = 0, burst = 0, yaw = 0, pitch = 0, idle = 0;
  api.progress = v => { inTarget = clamp(v, 0, 1); };
  api.out = v => { outTarget = clamp(v, 0, 1); };
  api.burst = v => { burst = Math.max(burst, v); };
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    if (!M) return;
    inT = reduced ? inTarget : damp(inT, inTarget, auto ? 1.1 : 2.4, dt);
    outT = reduced ? outTarget : damp(outT, outTarget, 3, dt);
    burst = damp(burst, 0, 2.2, dt);
    touched = Math.max(0, touched - dt);
    for (const p of trail) p.s *= Math.exp(-dt * 1.5);
    while (trail.length && trail[0].s < .02) trail.shift();
    // Sin ratón, un soplo lento cruza la cara de vez en cuando
    if (auto && !touched && !reduced && !narrow) {
      idle += dt;
      if (Math.sin(idle * .5) > .96) { const ph = idle * 1.4; add(cx0 + Math.sin(ph) * scale * .35, cy0 + Math.cos(ph * .7) * scale * .25, .25); }
    }
    // Mira hacia el cursor; en el móvil, el giro del dedo con inercia
    if (!narrow && finePointer && touched) { yaw = damp(yaw, (mx - .5) * M.look * 2, 3, dt); pitch = damp(pitch, (my - .45) * -M.look * .8, 3, dt); }
    else { yaw = damp(yaw, Math.sin(t * .25) * M.look * .5, 1.2, dt); pitch = damp(pitch, Math.sin(t * .18) * .06, 1.2, dt); }
    if (dragX === null) { spin += spinV * dt; spinV *= Math.exp(-dt * 2.5); spin = damp(spin, 0, Math.abs(spinV) < .2 ? 2.2 : 0, dt); }
    spin = clamp(spin, -M.look * 1.6, M.look * 1.6);
    trail.forEach((p, i) => { tbuf[i * 4] = p.x; tbuf[i * 4 + 1] = p.y; tbuf[i * 4 + 2] = p.s; tbuf[i * 4 + 3] = scale * (narrow ? .16 : .12); });

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.p);
    gl.bindVertexArray(vao);
    gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uCenter, cx0, cy0);
    gl.uniform1f(U.uScale, scale); gl.uniform1f(U.uYaw, reduced ? 0 : yaw + spin); gl.uniform1f(U.uPitch, reduced ? 0 : pitch);
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uIn, inT); gl.uniform1f(U.uOut, outT); gl.uniform1f(U.uBurst, burst);
    gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uSize, scale * M.size * (narrow ? (model === 'boxhead' ? 1.05 : 1.25) : 1)); gl.uniform1f(U.uF, Math.max(W, H) * 1.8);
    gl.uniform1f(U.uBot0, M.bot[0]); gl.uniform1f(U.uBot1, M.bot[1]);
    gl.uniform1f(U.uNight, document.documentElement.classList.contains('is-night') ? 1 : 0);
    gl.uniform4fv(U['uTrail[0]'] || U.uTrail, tbuf); gl.uniform1i(U.uNT, trail.length);
    gl.drawArrays(gl.POINTS, 0, M.n);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
    haze.style.opacity = (Math.min(1, inT * 1.4) * (1 - outT)).toFixed(3);
  });

  api.destroy = () => {
    alive = false; stop();
    removeEventListener('resize', size);
    removeEventListener('pointermove', onPM); removeEventListener('pointerdown', onDown);
    removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
    document.removeEventListener('pointerleave', onLeave);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove(); haze.remove();
  };
  return api;
}
