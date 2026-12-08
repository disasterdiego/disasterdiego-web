// ADVERTISING · Cilindro. Estás dentro de un tambor forrado de campañas: tres anillos que
// giran con inercia, cada uno a su paso. La pieza que queda delante se despega de la
// pared, se aplana y viene hacia ti.
import { getGL, ticker, damp, clamp, mod, lerp, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, prog, GL_COMMON, night } from './kit.js';
import { ADS, N, metaHTML, meta, covers, open } from './adv.js';

const RING = 14, R = 3.3, ALPHA = Math.PI * 2 / RING, STEP = 420;
const VSC = `attribute vec2 aPos;
uniform mat4 uProj; uniform float uAng, uFlat, uPop, uY, uH, uCam, uShear, uW;
varying vec2 vUv; varying float vFog;
void main(){
  float arc = ${R.toFixed(2)}*uW;
  float th = uAng + aPos.x*uW*(1.-uFlat) + aPos.y*uShear;
  vec3 cyl = vec3(${R.toFixed(2)}*sin(th), uY+aPos.y*uH, -${R.toFixed(2)}*cos(th));
  vec3 flt = vec3(${R.toFixed(2)}*sin(uAng)+aPos.x*arc*cos(uAng), uY+aPos.y*uH, -${R.toFixed(2)}*cos(uAng)+aPos.x*arc*sin(uAng));
  vec3 p = mix(cyl, flt, uFlat);
  p.x -= sin(uAng)*uPop; p.z += cos(uAng)*uPop;
  p.y *= 1.+uPop*.08;
  p.z -= uCam;
  vUv = aPos+.5; vFog = clamp((-p.z-1.6)/4.4, 0., 1.);
  gl_Position = uProj*vec4(p, 1.);
}`;
const FSC = `precision highp float; varying vec2 vUv; varying float vFog;
uniform sampler2D uTex; uniform float uIA, uPA, uDim, uNight, uCA; uniform vec2 uPx;
${GL_COMMON}
vec3 t(vec2 uv){ vec2 s = uPA > uIA ? vec2(1., uIA/uPA) : vec2(uPA/uIA, 1.); return texture2D(uTex, (uv-.5)*s+.5).rgb; }
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  vec3 c = vec3(t(uv+vec2(uCA,0.)).r, t(uv).g, t(uv-vec2(uCA,0.)).b);
  vec3 paper = mix(PAPER, vec3(.067,.067,.065), uNight);
  // Hacia los lados la pared se pierde en el papel
  c = mix(c, paper, clamp(1.-vFog, 0., 1.)*0. + uDim);
  vec2 e = min(vUv, 1.-vUv)/uPx;
  float a = smoothstep(0., 1.5, min(e.x, e.y));
  gl_FragColor = vec4(c*a, a);
}`;

export function mountCilindro(root) {
  const { el, canvas } = shell(root, 'cilindro', {
    gesture: 'x',
    kicker: 'Dentro del tambor · 360°',
    hint: isNarrow() ? 'Desliza para girar · toca la pieza de delante' : 'Rueda o arrastra: el tambor gira con inercia · clic en la pieza de delante para abrirla',
    html: metaHTML('mo__meta'),
  });
  const gl = getGL(canvas, { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const P = prog(gl, VSC, FSC), U = P.u;
  // Malla de un panel: 28 × 2 celdas
  const NX = 28, verts = [];
  for (let i = 0; i < NX; i++) { const a = i / NX - .5, b = (i + 1) / NX - .5; verts.push(a, -.5, b, -.5, a, .5, a, .5, b, -.5, b, .5); }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const st = stage(el, canvas, { maxDpr: 1.75 });
  const C = covers(gl, { size: 'mid', onLoad: i => { if (i === 0) el.classList.add('is-ready'); } }), M = meta(el);
  let rectNow = null;
  const flow = createFlow(el, { axis: 'x', stiffness: 5.5, step: STEP, snap: t => Math.round(t / STEP) * STEP,
    onTap: e => { if (!e.target.closest('a,button')) open(ADS[mod(Math.round(flow.pos / STEP), N)], rectNow); } });
  const proj = new Float32Array(16);
  let shown = -1, pop = 0;
  const RINGS = [{ y: 1.05, k: .82, off: .5 }, { y: 0, k: 1, off: 0 }, { y: -1.05, k: 1.18, off: .5 }];
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), turn = flow.pos / STEP, near = Math.round(turn), idx = mod(near, N);
    if (idx !== shown) { shown = idx; M.set(idx); }
    const rest = 1 - clamp(Math.abs(turn - near) * 3.2 + Math.abs(vel) * 2.5, 0, 1);
    pop = damp(pop, rest, rest > pop ? 5 : 14, dt);
    const va = st.W / st.H, fov = (st.narrow ? 62 : 44) * Math.PI / 180, f = 1 / Math.tan(fov / 2), near_ = .1, far = 30, cam = st.narrow ? .2 : 1.25;
    proj.fill(0); proj[0] = f / va; proj[5] = f; proj[10] = (far + near_) / (near_ - far); proj[11] = -1; proj[14] = 2 * far * near_ / (near_ - far);
    const nt = night();
    const paper = nt ? [.067, .067, .065] : [.953, .949, .933];
    gl.viewport(0, 0, st.cw, st.ch); gl.clearColor(paper[0], paper[1], paper[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.p); gl.uniformMatrix4fv(U.uProj, false, proj);
    gl.uniform1f(U.uCam, cam); gl.uniform1f(U.uNight, nt ? 1 : 0); gl.uniform1i(U.uTex, 0); gl.activeTexture(gl.TEXTURE0);
    const W = ALPHA * .9, H = R * W / 1.5;
    let front = null;
    for (const ring of RINGS) {
      const rt = turn * ring.k + ring.off;
      for (let k = 0; k < RING; k++) {
        let ang = (k - rt) * ALPHA; ang = mod(ang + Math.PI, Math.PI * 2) - Math.PI;
        if (Math.abs(ang) > 1.75) continue;
        const main = ring.y === 0, isFront = main && mod(k, RING) === mod(near, RING);
        const i = mod(k + (main ? 0 : ring.y > 0 ? 3 : 5), N);
        const d = { ang, y: ring.y, i, pop: isFront ? pop : 0, dim: main ? (isFront ? 0 : .12 + .18 * pop) : .3 + .12 * pop };
        if (isFront) { front = d; continue; }
        draw(d);
      }
    }
    if (front) draw(front);
    function draw(d) {
      gl.bindTexture(gl.TEXTURE_2D, C.get(d.i));
      gl.uniform1f(U.uAng, d.ang); gl.uniform1f(U.uFlat, d.pop); gl.uniform1f(U.uPop, d.pop * (st.narrow ? .5 : .95)); gl.uniform1f(U.uY, d.y * (1 - d.pop * 0));
      gl.uniform1f(U.uH, H); gl.uniform1f(U.uW, W); gl.uniform1f(U.uShear, reduced ? 0 : clamp(vel, -1, 1) * .12);
      gl.uniform1f(U.uIA, C.a(d.i)); gl.uniform1f(U.uPA, 1.5); gl.uniform1f(U.uDim, clamp(d.dim + Math.abs(d.ang) * .22, 0, .92));
      gl.uniform1f(U.uCA, reduced ? 0 : clamp(vel, -1, 1) * .012); gl.uniform2f(U.uPx, 1 / (R * W * 260), 1 / (H * 260));
      gl.drawArrays(gl.TRIANGLES, 0, NX * 6);
    }
    gl.disable(gl.BLEND);
    // Rectángulo en pantalla de la pieza de delante (para que viaje al abrirla)
    if (front) {
      const pz = (R - front.pop * (st.narrow ? .5 : .95)) + cam, k = f / pz, hw = R * W / 2 * k / va, hh = H / 2 * (1 + front.pop * .08) * k, b = el.getBoundingClientRect();
      rectNow = { left: b.left + (.5 - hw / 2) * st.W, top: b.top + (.5 - hh / 2) * st.H, width: hw * st.W, height: hh * st.H };
    }
  });
  return () => { stop(); st.destroy(); C.stop(); flow.destroy(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
