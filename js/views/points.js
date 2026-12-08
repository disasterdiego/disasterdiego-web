// LAB · Puntos: el retrato hecho de trama de fotocopia, en relieve.
// Cada punto es una gota de tóner: su tamaño es la oscuridad de la foto y su altura, el relieve.
// · El ratón inclina el retrato (3D) y su lente enseña la capa de debajo, separando el color.
// · La rueda o el arrastre giran el anillo de enfoque: de ∞ (retrato) a 0,7 m (la capa de debajo).
//   A medio camino los puntos se sueltan y vuelven a ordenarse en la otra imagen.
import { HOME_IMAGE, HOME_UNDER } from '../data.js';
import { createFlow } from '../flow.js';
import { getGL, program, loadImage, ticker, damp, clamp, dpr, isNarrow, reduced } from '../lib.js';

const VS = `precision highp float;
attribute vec2 aPos; attribute vec2 aDark; attribute vec2 aRnd;
uniform vec2 uRes, uMouse, uTilt, uShift; uniform float uStep, uDpr, uMix, uFocus, uLens, uT, uCa;
varying float vA; varying float vRing;
void main(){
  vec2 p = aPos;
  // Lente del cursor: dentro se ve la otra capa
  float dm = length(p - uMouse);
  float lens = smoothstep(uLens, uLens*.62, dm);
  float ring = smoothstep(uLens*1.08, uLens*.9, dm) * (1.-smoothstep(uLens*.9, uLens*.6, dm));
  float m = mix(uMix, 1.-uMix, lens);
  float d = mix(aDark.x, aDark.y, m);
  // Relieve: lo oscuro sale hacia la cámara; el ratón gira el retrato
  float z = (d - .35);
  p += uTilt * z * 34.;
  // Desenfoque: los puntos se sueltan (bokeh) y vuelven
  float loose = (1.-uFocus);
  vec2 dir = normalize(aRnd - .5 + .0001);
  float n = fract(aRnd.x*7.31 + aRnd.y*3.17);
  p += dir * loose * (60. + n*300.) + vec2(sin(uT*1.3 + aRnd.x*40.), cos(uT*1.1 + aRnd.y*40.)) * loose * 14.;
  // La lente empuja la trama: abombado hacia fuera en su filo
  p += normalize(p - uMouse + .0001) * ring * 9.;
  p += uShift * (1. + ring*3.5 + loose*2.);
  float size = uStep * (.16 + 1.22*d) * (1. + loose*(1.2 + n*2.4)) * (1. + lens*.12);
  vA = (d < .035 ? 0. : 1.) * mix(1., .34, loose) ;
  vRing = ring;
  gl_PointSize = size * uDpr;
  gl_Position = vec4(p.x/uRes.x*2.-1., 1.-p.y/uRes.y*2., 0., 1.);
}`;
const FS = `precision highp float;
uniform vec4 uCol; varying float vA; varying float vRing;
void main(){
  float r = length(gl_PointCoord - .5);
  float a = smoothstep(.5, .4, r) * vA * uCol.a;
  gl_FragColor = vec4(uCol.rgb * a, a);
}`;

export function mountPoints(root) {
  root.innerHTML = `<canvas class="stage pt__c" aria-hidden="true"></canvas>
    <div class="pt" data-gesture="y">
      <p class="pt__k">Lab · Home alternativa</p>
      <h1 class="pt__t display">Puntos</h1>
      <p class="pt__d">Mueve el ratón: el retrato gira y la lente enseña lo de debajo. Rueda o arrastra para girar el enfoque.</p>
      <div class="pt__focus" aria-hidden="true"><span>∞</span><i><b></b></i><span>0,7 m</span></div>
      <a class="pt__back" href="#/lab" data-cursor-ui>← Lab</a>
    </div>`;
  const canvas = root.querySelector('canvas'), needle = root.querySelector('.pt__focus b');
  const gl = getGL(canvas, { antialias: false });
  if (!gl) { root.querySelector('.pt__d').textContent = 'Este navegador no tiene WebGL: aquí se vería el retrato en trama.'; return () => {}; }
  const prog = program(gl, VS, FS), U = prog.u;
  gl.useProgram(prog.p);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let W = 0, H = 0, step = 6, count = 0, alive = true, imgs = null;
  const buf = gl.createBuffer();
  const sample = (img, cols, rows) => {
    const c = document.createElement('canvas');
    c.width = cols; c.height = rows;
    const x = c.getContext('2d', { willReadFrequently: true });
    // Igual que la home: la foto cubre la pantalla
    const s = Math.max(cols / img.naturalWidth, rows / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
    x.fillStyle = '#eeeeeb'; x.fillRect(0, 0, cols, rows);
    x.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
    return x.getImageData(0, 0, cols, rows).data;
  };
  const build = () => {
    if (!imgs) return;
    const r = root.getBoundingClientRect(), d = dpr();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    gl.viewport(0, 0, canvas.width, canvas.height);
    step = Math.max(4.5, Math.round(W / (isNarrow() ? 110 : 250) * 2) / 2);
    const cols = Math.ceil(W / step), rows = Math.ceil(H / step);
    const A = sample(imgs[0], cols, rows), B = sample(imgs[1], cols, rows);
    const data = new Float32Array(cols * rows * 6);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const dark = (px, i) => clamp((1 - (px[i] * .299 + px[i + 1] * .587 + px[i + 2] * .114) / 255 - .1) / .78, 0, 1);
    let k = 0;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      // Trama al tresbolillo, como el semitono de imprenta
      data[k++] = (x + (y % 2 ? .5 : 0)) * step; data[k++] = (y + .5) * step;
      data[k++] = dark(A, i); data[k++] = dark(B, i);
      data[k++] = rnd(); data[k++] = rnd();
    }
    count = cols * rows;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const bind = (name, n, off) => { const l = gl.getAttribLocation(prog.p, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 24, off); };
    bind('aPos', 2, 0); bind('aDark', 2, 8); bind('aRnd', 2, 16);
  };
  Promise.all([loadImage(HOME_IMAGE), loadImage(HOME_UNDER)]).then(r => { if (alive) { imgs = r; build(); } }).catch(() => {});
  let rz = 0;
  const onResize = () => { clearTimeout(rz); rz = setTimeout(build, 120); };
  addEventListener('resize', onResize);

  // Enfoque: 0 = retrato (∞) · 1 = capa de debajo (0,7 m)
  const SPAN = 900;
  const flow = createFlow(root, { axis: 'y', stiffness: 5, min: 0, max: SPAN, step: SPAN, snap: t => (t > SPAN / 2 ? SPAN : 0) });
  let mx = -9999, my = -9999, tx = 0, ty = 0, tiltX = 0, tiltY = 0, lx = 0, ly = 0, inside = false, lens = 0, focusIn = reduced ? 1 : 0, vx = 0, vy = 0;
  const onMove = e => {
    const r = root.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top; inside = true;
    tx = (mx / r.width - .5) * 2; ty = (my / r.height - .5) * 2;
  };
  const onLeave = () => { inside = false; tx = ty = 0; };
  root.addEventListener('pointermove', onMove, { passive: true });
  root.addEventListener('pointerleave', onLeave);
  lx = root.clientWidth / 2; ly = root.clientHeight / 2;

  const stop = ticker.add((dt, t) => {
    const v = flow.update(dt);
    if (!count) return;
    focusIn = damp(focusIn, 1, 1.6, dt);
    const px = lx, py = ly;
    if (mx > -9000) { lx = damp(lx, mx, 9, dt); ly = damp(ly, my, 9, dt); }
    vx = damp(vx, (lx - px) / Math.max(dt, .001), 8, dt); vy = damp(vy, (ly - py) / Math.max(dt, .001), 8, dt);
    tiltX = damp(tiltX, tx, 3.5, dt); tiltY = damp(tiltY, ty, 3.5, dt);
    lens = damp(lens, inside ? 1 : 0, 5, dt);
    const mix = clamp(flow.pos / SPAN, 0, 1);
    // A medio camino entre las dos imágenes, la trama se suelta
    const between = 1 - Math.abs(mix * 2 - 1);
    const focus = clamp(focusIn * (1 - between * .92) - Math.abs(v) * .25, 0, 1);
    const night = document.documentElement.classList.contains('is-night');
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes, W, H);
    gl.uniform2f(U.uMouse, lx, ly);
    gl.uniform2f(U.uTilt, tiltX, tiltY);
    gl.uniform1f(U.uStep, step);
    gl.uniform1f(U.uDpr, canvas.width / W);
    gl.uniform1f(U.uMix, mix);
    gl.uniform1f(U.uFocus, focus);
    gl.uniform1f(U.uLens, (isNarrow() ? 90 : 150) * lens + .001);
    gl.uniform1f(U.uT, t);
    // Tres pasadas: azul y rojo desplazados (aberración) y la tinta encima
    const sp = Math.min(1, Math.hypot(vx, vy) / 1800), ca = .7 + sp * 2.2 + (1 - focus) * 1.6 + Math.abs(v) * 3;
    const dx = Math.abs(vx) + Math.abs(vy) > 30 ? vx / (Math.hypot(vx, vy) + .001) : 1, dy = Math.abs(vx) + Math.abs(vy) > 30 ? vy / (Math.hypot(vx, vy) + .001) : 0;
    const pass = (ox, oy, c) => { gl.uniform2f(U.uShift, ox, oy); gl.uniform4fv(U.uCol, c); gl.drawArrays(gl.POINTS, 0, count); };
    pass(-dx * ca, -dy * ca, [0, .43, 1, .55]);
    pass(dx * ca, dy * ca, [1, .16, .16, .55]);
    pass(0, 0, night ? [.91, .89, .86, 1] : [.067, .067, .067, 1]);
    needle.style.transform = `translateX(${(mix * 100).toFixed(2)}cqw)`;
    root.style.setProperty('--ptf', focus.toFixed(3));
  });

  return () => {
    alive = false;
    stop();
    flow.destroy();
    clearTimeout(rz);
    removeEventListener('resize', onResize);
    root.removeEventListener('pointermove', onMove);
    root.removeEventListener('pointerleave', onLeave);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
