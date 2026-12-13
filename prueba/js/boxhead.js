// PRUEBA v3 · BOXHEAD: tu cara impresa en un cubo de papel (el desarrollo de
// disasteridego/00_material/cubo/2.png, recortado en seis caras en assets/boxhead/atlas.webp).
// Las seis caras son láminas con bisagra: con fold = 0 el recortable está plano y con
// fold = 1 es un cubo cerrado. Sin sombras raras: papel mate con un poco de brillo y las
// aristas algo más oscuras, como una pieza impresa de verdad.
import { getGL, program, texture, loadImage, ticker, damp, clamp, reduced, isNarrow, finePointer, pointer } from './lib.js';

const VS = `attribute vec3 aPos, aNor; attribute vec2 aUv, aLoc;
uniform mat3 uRot; uniform vec2 uScale, uOff; uniform float uPersp;
varying vec2 vUv, vLoc; varying vec3 vN, vP;
void main(){
  vec3 p = uRot*aPos;
  vN = uRot*aNor; vP = p; vUv = aUv; vLoc = aLoc;
  float w = 1. - p.z*uPersp;
  gl_Position = vec4(p.xy*uScale + uOff*w, -p.z*.08*w, w);
}`;
const FS = `precision highp float;
uniform sampler2D uTex; uniform float uPersp, uAlpha, uGlow;
varying vec2 vUv, vLoc; varying vec3 vN, vP;
void main(){
  vec3 n = normalize(vN), v = normalize(vec3(-vP.xy*uPersp, 1.));
  bool printed = dot(n, v) > 0.;
  vec3 base = printed ? texture2D(uTex, vUv).rgb : vec3(.955, .952, .94);
  if(!printed) n = -n;
  vec3 L = normalize(vec3(-.42, .62, .78));
  float d = max(dot(n, L), 0.);
  float lit = .6 + .48*d;
  vec3 H = normalize(L + v);
  float spec = pow(max(dot(n, H), 0.), 36.)*.10;
  vec2 e = min(vLoc, 1. - vLoc);
  float ao = mix(.8, 1., smoothstep(0., .05, min(e.x, e.y)));
  vec3 c = base*lit*ao + spec + uGlow*.06;
  gl_FragColor = vec4(c*uAlpha, uAlpha);
}`;

// Celdas del atlas (3 × 2): frente, coronilla… tal y como salen del recortable
export const CELL = { front: [0, 0], top: [1, 0], lower: [2, 0], back: [0, 1], left: [1, 1], right: [2, 1] };
export const TILES = ['front', 'top', 'lower', 'back', 'left', 'right'];

// Punto (u, v) de cada lámina, con sus ángulos de pliegue (radianes)
export function place(tile, u, v, a) {
  const x = -1 + 2 * u, y = 1 - 2 * v;
  let p;
  switch (tile) {
    case 'front': p = [x, y, 1]; break;
    case 'top': { const d = 2 - 2 * v; p = [x, 1 + d * Math.cos(a.top), 1 - d * Math.sin(a.top)]; break; }
    case 'lower': { const d = 2 * v; p = [x, -1 - d * Math.cos(a.lower), 1 - d * Math.sin(a.lower)]; break; }
    case 'back': {
      const e = 2 * v, b = a.lower + a.back;
      p = [x, -1 - 2 * Math.cos(a.lower) - e * Math.cos(b), 1 - 2 * Math.sin(a.lower) - e * Math.sin(b)]; break;
    }
    case 'left': { const d = 2 - 2 * u; p = [-1 - d * Math.cos(a.left), y, 1 - d * Math.sin(a.left)]; break; }
    case 'right': { const d = 2 * u; p = [1 + d * Math.cos(a.right), y, 1 - d * Math.sin(a.right)]; break; }
  }
  // En el recortable la frente mira a la izquierda: un cuarto de vuelta y la cara queda de pie
  return [p[1], -p[0], p[2]];
}

export async function createCube(canvas, { src = 'assets/boxhead/atlas.webp' } = {}) {
  const gl = getGL(canvas, { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
  if (!gl) return null;
  const img = await loadImage(src);
  const P = program(gl, VS, FS);
  gl.useProgram(P.p);
  const U = P.u;
  // Datos fijos: coordenadas del atlas y locales de cada esquina (TL, TR, BR, BL)
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const st = new Float32Array(TILES.length * 4 * 4);
  TILES.forEach((t, i) => corners.forEach(([u, v], k) => {
    const o = (i * 4 + k) * 4, [cx, cy] = CELL[t];
    st[o] = (cx + u) / 3; st[o + 1] = (cy + v) / 2; st[o + 2] = u; st[o + 3] = v;
  }));
  const idx = new Uint16Array(TILES.length * 6);
  TILES.forEach((_, i) => idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6));
  const bufS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufS); gl.bufferData(gl.ARRAY_BUFFER, st, gl.STATIC_DRAW);
  const lUv = gl.getAttribLocation(P.p, 'aUv'), lLoc = gl.getAttribLocation(P.p, 'aLoc');
  const bufD = gl.createBuffer(); const dyn = new Float32Array(TILES.length * 4 * 6);
  const lPos = gl.getAttribLocation(P.p, 'aPos'), lNor = gl.getAttribLocation(P.p, 'aNor');
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const tex = texture(gl, img, { mips: true });
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
  const rot = new Float32Array(9);
  let lastFold = -1;

  const geometry = a => {
    TILES.forEach((t, i) => {
      const q = corners.map(([u, v]) => place(t, u, v, a));
      // Normal del lado impreso: (TR − TL) × (TL − BL)
      const ax = q[1][0] - q[0][0], ay = q[1][1] - q[0][1], az = q[1][2] - q[0][2];
      const bx = q[0][0] - q[3][0], by = q[0][1] - q[3][1], bz = q[0][2] - q[3][2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      q.forEach((p, k) => { const o = (i * 4 + k) * 6; dyn[o] = p[0]; dyn[o + 1] = p[1]; dyn[o + 2] = p[2]; dyn[o + 3] = nx; dyn[o + 4] = ny; dyn[o + 5] = nz; });
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, bufD); gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW);
  };

  return {
    resize(w, h, dpr = Math.min(devicePixelRatio || 1, 2)) {
      const cw = Math.max(2, Math.round(w * dpr)), ch = Math.max(2, Math.round(h * dpr));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      gl.viewport(0, 0, cw, ch);
    },
    // fold: 0 plano … 1 cubo (o un objeto con el ángulo de cada lámina, 0…1)
    // size: medio lado del cubo en unidades de alto del lienzo (1 = medio alto)
    draw({ yaw = 0, pitch = 0, roll = 0, size = .4, x = 0, y = 0, fold = 1, alpha = 1, glow = 0, persp = .12 }) {
      const f = typeof fold === 'number' ? { top: fold, lower: fold, back: fold, left: fold, right: fold } : fold;
      const key = `${f.top}|${f.lower}|${f.back}|${f.left}|${f.right}`;
      if (key !== lastFold) {
        lastFold = key;
        const H = Math.PI / 2;
        geometry({ top: f.top * H, lower: f.lower * H, back: f.back * H, left: f.left * H, right: f.right * H });
      }
      // R = Rz(roll) · Rx(pitch) · Ry(yaw), por columnas
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
      const a = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]; // Rx·Ry
      for (let c = 0; c < 3; c++) {
        const m0 = a[c * 3], m1 = a[c * 3 + 1], m2 = a[c * 3 + 2];
        rot[c * 3] = cz * m0 - sz * m1; rot[c * 3 + 1] = sz * m0 + cz * m1; rot[c * 3 + 2] = m2;
      }
      gl.useProgram(P.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufD);
      gl.enableVertexAttribArray(lPos); gl.vertexAttribPointer(lPos, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(lNor); gl.vertexAttribPointer(lNor, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufS);
      gl.enableVertexAttribArray(lUv); gl.vertexAttribPointer(lUv, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(lLoc); gl.vertexAttribPointer(lLoc, 2, gl.FLOAT, false, 16, 8);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.uniformMatrix3fv(U.uRot, false, rot);
      const asp = canvas.width / canvas.height;
      gl.uniform2f(U.uScale, size / asp, size); gl.uniform2f(U.uOff, x, y);
      gl.uniform1f(U.uPersp, persp); gl.uniform1f(U.uAlpha, alpha); gl.uniform1f(U.uGlow, glow);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.uTex, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (alpha > .001) gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

// ---------- Home: el cubo flota y te mira ----------
// Tira de su cara hacia el cursor con un muelle (como el logo de cristal de josesentis.com),
// se acerca un poco al pasar por encima y al tocarlo da una vuelta entera. Se puede lanzar
// arrastrándolo. Devuelve su rectángulo para que la intro aterrice justo ahí.
export function mountFloatCube(host) {
  const el = document.createElement('div');
  el.className = 'bxf';
  el.innerHTML = '<i class="bxf__sh"></i><canvas></canvas><span class="bxf__tip">Hola</span>';
  el.setAttribute('data-cursor-ui', '');
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', 'Diego en un cubo de papel');
  host.append(el);
  const canvas = el.querySelector('canvas'), sh = el.querySelector('.bxf__sh');
  let cube = null, alive = true, W = 1, H = 1, t = 0;
  let yaw = 0, pitch = 0, spin = 0, spinV = 0, hover = 0, hv = 0, drag = null, extraYaw = 0, extraPitch = 0, vY = 0, vP = 0;
  const size = () => { W = el.clientWidth; H = el.clientHeight; cube?.resize(W, H); };
  createCube(canvas).then(c => { if (!alive) { c?.destroy(); return; } cube = c; size(); el.classList.add('is-ready'); });
  const ro = new ResizeObserver(size); ro.observe(el);

  const onEnter = () => { hv = 1; if (Math.abs(spinV) < 1 && !drag) spinV += 9; };
  const onLeave = () => { hv = 0; };
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') onEnter(); });
  el.addEventListener('pointerleave', onLeave);
  el.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false };
    el.setPointerCapture?.(e.pointerId); hv = 1;
  });
  el.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly, now = performance.now(), dt = Math.max(8, now - drag.t) / 1000;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
    extraYaw += dx * .012; extraPitch += dy * .012;
    vY = dx * .012 / dt; vP = dy * .012 / dt;
    drag.lx = e.clientX; drag.ly = e.clientY; drag.t = now;
  });
  const up = () => {
    if (!drag) return;
    if (!drag.moved) spinV += 14; // toque: una vuelta entera
    drag = null; if (!finePointer) hv = 0;
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);

  const stop = ticker.add(dt => {
    if (!cube) return;
    dt = Math.min(dt, .05); t += dt;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    // Mira al cursor (o al dedo mientras toca)
    let ty = 0, tp = 0;
    if (pointer.x >= 0 && performance.now() - pointer.t < 6000) {
      const dx = pointer.x - cx, dy = pointer.y - cy, D = Math.max(innerWidth, innerHeight) * .45;
      ty = clamp(Math.atan2(dx, D) * 1.25, -1.05, 1.05); tp = clamp(Math.atan2(dy, D) * 1.1, -.8, .8);
    } else { ty = Math.sin(t * .5) * .45; tp = Math.sin(t * .37) * .12; }
    yaw = damp(yaw, ty, 4.2, dt); pitch = damp(pitch, tp, 4.2, dt);
    // Inercia del arrastre y vuelta al reposo (la cara siempre acaba mirándote)
    if (!drag) {
      extraYaw += vY * dt; extraPitch += vP * dt; vY = damp(vY, 0, 3, dt); vP = damp(vP, 0, 3, dt);
      if (Math.abs(vY) < 1.2) extraYaw = damp(extraYaw, Math.round(extraYaw / (Math.PI * 2)) * Math.PI * 2, 3.2, dt);
      if (Math.abs(vP) < 1.2) extraPitch = damp(extraPitch, Math.round(extraPitch / (Math.PI * 2)) * Math.PI * 2, 3.2, dt);
    }
    // Vuelta entera al tocarlo: un muelle que lleva spin al siguiente múltiplo de 2π
    if (spinV) { spin += spinV * dt; spinV = damp(spinV, 0, 2.2, dt); if (Math.abs(spinV) < .6) spinV = 0; }
    else spin = damp(spin, Math.round(spin / (Math.PI * 2)) * Math.PI * 2, 5, dt);
    hover = damp(hover, hv, 8, dt);
    const bob = reduced ? 0 : Math.sin(t * 1.3) * .035;
    cube.draw({ yaw: yaw + spin + extraYaw, pitch: -pitch * .9 + extraPitch, roll: Math.sin(t * .7) * .03 - yaw * .06, size: .36 + hover * .03, y: bob, fold: 1, glow: hover });
    sh.style.transform = `translate(-50%, 0) scale(${(1 - bob * 3 + hover * .06).toFixed(3)})`;
    sh.style.opacity = (.55 - bob * 3).toFixed(3);
  });

  return {
    el,
    rect: () => el.getBoundingClientRect(),
    destroy() { alive = false; stop(); ro.disconnect(); cube?.destroy(); el.remove(); },
  };
}

// ---------- Intro: el recortable se pliega, el cubo da vueltas y aterriza en la home ----------
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const inOut = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const outQ = t => 1 - (1 - t) ** 4;
const seg = (t, a, b) => clamp01((t - a) / (b - a));

export function runBoxIntro({ quick = false, mount = () => {}, open = () => {}, target = () => null, ready = () => true } = {}) {
  const loader = document.getElementById('loader');
  loader.innerHTML = `<i class="ld__bg"></i><canvas class="bxi__gl"></canvas>
    <p class="bxi__name" aria-hidden="true"></p>
    <p class="bxi__pc" aria-hidden="true"><b>000</b><span>Boxhead · disasterdiego</span></p>`;
  loader.classList.add('bxi');
  const canvas = loader.querySelector('.bxi__gl'), nameEl = loader.querySelector('.bxi__name'), pcEl = loader.querySelector('.bxi__pc b');
  const NAME = 'disasterdiego';
  nameEl.innerHTML = [...NAME].map(c => `<span>${c}</span>`).join('');
  const letters = [...nameEl.children];
  const narrow = isNarrow();
  // Tiempos (s)
  const T = quick || reduced
    ? { a: 0, fold0: 0, fold1: 0, spin0: 0, spin1: 1.1, turns: 1, hold: 1.1, fly: .9 }
    : { a: 0, fold0: .45, fold1: 2.5, spin0: 2.2, spin1: 4.4, turns: 2, hold: 4.4, fly: 1.1 };
  const loaded = Promise.all([
    document.fonts?.ready,
    loadImage('assets/boxhead/atlas.webp').catch(() => {}),
    ...['sculpt', 'color'].map(n => loadImage(`../assets/home/${n}.webp`).catch(() => {})),
  ]);
  let isLoaded = false; loaded.then(() => { isLoaded = true; });

  return new Promise(done => {
    createCube(canvas).then(cube => {
      if (!cube) { mount(); open(); loader.remove(); done(); return; }
      let W = 1, H = 1;
      const size = () => { W = innerWidth; H = innerHeight; cube.resize(W, H, Math.min(devicePixelRatio || 1, narrow ? 2 : 1.75)); };
      size(); addEventListener('resize', size);
      let t = 0, mounted = false, flyAt = 0, from = null, opened = false;
      const S0 = narrow ? .2 : .25; // medio lado del cubo (en medios altos de pantalla)
      const stop = ticker.add(dt => {
        dt = Math.min(dt, .05); t += dt;
        // 1 · el recortable aparece plano y de lado (en el móvil, de pie)
        const fa = seg(t, 0, .45);
        // 2 · las láminas se pliegan, unas detrás de otras, como al montarlo a mano
        const fk = k0 => inOut(seg(t, T.fold0 + k0 * (T.fold1 - T.fold0), T.fold0 + (k0 + .5) * (T.fold1 - T.fold0)));
        const fold = quick || reduced ? 1 : { left: fk(0), right: fk(.08), top: fk(.22), lower: fk(.3), back: fk(.5) };
        // 3 · da vueltas y acaba mirándote
        const sp = outQ(seg(t, T.spin0, T.spin1));
        const turns = Math.PI * 2 * T.turns;
        let yaw = -.6 + (turns + .6) * sp - (quick ? 0 : .0);
        let pitch = (1 - sp) * .32 + Math.sin(t * 1.6) * .04 * (1 - sp);
        let roll = (narrow && !quick ? Math.PI / 2 : .25) * (1 - inOut(seg(t, T.fold0, T.fold1 + .3)));
        const fp = quick || reduced ? 1 : inOut(seg(t, T.fold0, T.fold1));
        let s = S0 * (quick ? .9 + .1 * outQ(seg(t, 0, .6)) : (narrow ? .62 : .85) + (narrow ? .38 : .15) * fp), x = 0, y = .05, alpha = quick ? outQ(seg(t, 0, .35)) : fa;
        // El nombre y el porcentaje
        const nk = seg(t, quick ? .1 : 1.2, quick ? .8 : 3.2);
        letters.forEach((l, i) => l.classList.toggle('is-on', i < Math.round(nk * letters.length)));
        const shown = Math.min(isLoaded ? 1 : .92, seg(t, 0, T.hold));
        pcEl.textContent = String(Math.round(shown * 100)).padStart(3, '0');
        // La web se monta tapada y, cuando está lista, el cubo vuela a su sitio en la home
        if (!mounted && t > T.hold - .5) { mounted = true; mount(); }
        if (!flyAt && mounted && t >= T.hold && isLoaded && ready()) { flyAt = t; from = { s, x, y }; loader.classList.add('is-flying'); }
        if (flyAt) {
          const k = inOut(seg(t, flyAt, flyAt + T.fly));
          const r = target();
          let tx = 0, ty = 0, ts = s * .3;
          if (r && r.width) {
            tx = ((r.left + r.width / 2) / W) * 2 - 1; ty = 1 - ((r.top + r.height / 2) / H) * 2;
            ts = .36 * 1.6 * (r.height / H); // el lienzo del cubo de la home es un 160 % de su caja
          }
          s = from.s + (ts - from.s) * k; x = from.x + (tx - from.x) * k; y = from.y + (ty - from.y) * k;
          yaw = turns + Math.sin(k * Math.PI) * .5; pitch = 0; roll = 0;
          loader.style.setProperty('--open', k.toFixed(3));
          if (k > .15 && !opened) { opened = true; open(); }
          if (k >= 1) {
            stop(); removeEventListener('resize', size);
            cube.destroy(); loader.remove(); done(); return;
          }
        }
        cube.draw({ yaw, pitch, roll, size: s, x, y, fold, alpha, persp: .1 });
      }, { always: true });
    }).catch(() => { mount(); open(); loader.remove(); done(); });
  });
}
