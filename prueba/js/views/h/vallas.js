// ADVERTISING · Vallas. Las campañas donde viven: en la calle. Una avenida de maqueta
// blanca, sin fin, con una valla por campaña. El scroll avanza por ella y se detiene
// delante de cada una; la cámara gira a mirarla. De noche, la ciudad se apaga y las
// vallas son la única luz.
import { getGL, ticker, damp, clamp, mod, lerp, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, prog, GL_COMMON, night } from './kit.js';
import { ADS, N, metaHTML, meta, covers, open } from './adv.js';

const SEG = 11, STEP = 520; // metros entre vallas; px de rueda por valla
const VSB = `attribute vec3 aPos, aNor;
uniform mat4 uProj; uniform vec3 uM, uS, uCam; uniform float uRy, uYaw, uPit;
varying vec3 vN, vW, vL; varying float vD;
void main(){
  vec3 p = aPos*uS; float c = cos(uRy), s = sin(uRy);
  p.xz = vec2(p.x*c+p.z*s, -p.x*s+p.z*c); vec3 n = vec3(aNor.x*c+aNor.z*s, aNor.y, -aNor.x*s+aNor.z*c);
  p += uM; vW = p; vN = n; vL = aPos;
  p -= uCam;
  c = cos(uYaw); s = sin(uYaw); p.xz = vec2(p.x*c-p.z*s, p.x*s+p.z*c);
  c = cos(uPit); s = sin(uPit); p.yz = vec2(p.y*c-p.z*s, p.y*s+p.z*c);
  vD = length(p);
  gl_Position = uProj*vec4(p, 1.);
}`;
const FSB = `precision highp float; varying vec3 vN, vW, vL; varying float vD;
uniform sampler2D uTex; uniform vec3 uCol; uniform float uKind, uIA, uNight, uLit, uT;
${GL_COMMON}
void main(){
  vec3 n = normalize(vN);
  vec3 sky = mix(vec3(.953,.949,.933), vec3(.045,.045,.05), uNight);
  vec3 c;
  if(uKind > 1.5){
    // Suelo: acera de papel, calzada algo más gris y la línea discontinua
    float road = 1.-smoothstep(3.3, 3.4, abs(vW.x));
    c = mix(vec3(.93,.925,.905), vec3(.83,.826,.81), road);
    float dash = step(abs(vW.x), .06)*step(.5, fract(vW.z/3.));
    float kerb = (1.-smoothstep(.0,.05,abs(abs(vW.x)-3.4)));
    c = mix(c, vec3(.98), dash); c *= 1.-kerb*.12;
    c *= 1.-.04*vn(vW.xz*6.);
    c *= mix(1., .14, uNight);
    // De noche cada valla derrama su luz en el suelo
    c += uCol*uLit*uNight;
  } else if(uKind > .5 && vL.z > .49){
    // Cartel
    vec2 uv = vec2(vL.x+.5, .5-vL.y);
    vec2 e = min(uv, 1.-uv);
    float pa = 1.5; vec2 s = pa > uIA ? vec2(1., uIA/pa) : vec2(pa/uIA, 1.);
    c = texture2D(uTex, (uv-.5)*s+.5).rgb;
    c = mix(vec3(.08), c, step(.018, min(e.x*1.5, e.y)));
    c *= mix(1., 1.25, uNight);
    gl_FragColor = vec4(mix(c, sky, (1.-exp(-vD*.016))*(1.-uNight*.6)), 1.); return;
  } else {
    // Maqueta: blanco mate, sol alto a la izquierda y algo de oclusión al llegar al suelo
    float l = clamp(dot(n, normalize(vec3(-.5,.75,.42))), 0., 1.);
    c = uCol*(.6+.42*l);
    c *= .86+.14*smoothstep(0., 1.6, vW.y);
    c *= mix(1., .16, uNight);
  }
  c = mix(c, sky, 1.-exp(-vD*.03));
  gl_FragColor = vec4(c, 1.);
}`;
const h = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

export function mountVallas(root) {
  const { el, canvas } = shell(root, 'vallas', {
    gesture: 'y',
    kicker: 'Avenida · una valla por campaña',
    hint: isNarrow() ? 'Desliza para avanzar por la calle · toca para abrir' : 'Rueda o ↑ ↓: avanzas por la avenida · clic para abrir la campaña · prueba de noche (N)',
    html: metaHTML('mo__meta'),
  });
  const gl = getGL(canvas, { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const P = prog(gl, VSB, FSB, ['aPos', 'aNor']), U = P.u;
  // Cubo unidad con normales por cara
  const F = [[0, 0, 1, 1, 0, 0, 0, 1, 0], [0, 0, -1, -1, 0, 0, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, 1, 0], [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 0, 0, 0, -1], [0, -1, 0, 1, 0, 0, 0, 0, 1]], pos = [], nor = [];
  for (const [nx, ny, nz, ux, uy, uz, vx, vy, vz] of F) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) { pos.push((nx + ux * a + vx * b) / 2, (ny + uy * a + vy * b) / 2, (nz + uz * a + vz * b) / 2); nor.push(nx, ny, nz); }
  const bp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const bn = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bn); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nor), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  const st = stage(el, canvas, { maxDpr: 1.5 });
  const C = covers(gl, { size: 'mid', onLoad: i => { if (i === 0) el.classList.add('is-ready'); } }), M = meta(el);
  const flow = createFlow(el, { axis: 'y', stiffness: 3.6, step: STEP, snap: t => Math.round(t / STEP) * STEP,
    onTap: e => { if (!e.target.closest('a,button')) open(ADS[mod(Math.round(flow.pos / STEP), N)]); } });
  const proj = new Float32Array(16);
  let shown = -1, yaw = 0, sway = 0;
  const box = (x, y, z, sx, sy, sz, ry, col, kind = 0) => {
    gl.uniform3f(U.uM, x, y, z); gl.uniform3f(U.uS, sx, sy, sz); gl.uniform1f(U.uRy, ry); gl.uniform3f(U.uCol, col[0], col[1], col[2]); gl.uniform1f(U.uKind, kind);
    gl.drawArrays(gl.TRIANGLES, 0, 36);
  };
  const WHITE = [.95, .945, .925], GREY = [.8, .796, .78], DARK = [.2, .2, .2];
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), turn = flow.pos / STEP, near = Math.round(turn), idx = mod(near, N);
    if (idx !== shown) { shown = idx; M.set(idx); }
    // La cámara se para a unos metros de la valla y gira hacia su acera
    const side = s => (mod(s, 2) ? 1 : -1);
    const camZ = -turn * SEG + 7.4, rest = 1 - clamp(Math.abs(turn - near) * 2.4, 0, 1);
    yaw = damp(yaw, -side(near) * .36 * rest, 3.5, dt);
    sway = reduced ? 0 : Math.sin(t * 1.3) * .012 * (1 - rest) * clamp(Math.abs(vel) * 6, 0, 1);
    const va = st.W / st.H, fov = (st.narrow ? 64 : 46) * Math.PI / 180, f = 1 / Math.tan(fov / 2), nr = .3, far = 160, nt = night();
    proj.fill(0); proj[0] = f / va; proj[5] = f; proj[10] = (far + nr) / (nr - far); proj[11] = -1; proj[14] = 2 * far * nr / (nr - far);
    const sky = nt ? [.045, .045, .05] : [.953, .949, .933];
    gl.viewport(0, 0, st.cw, st.ch); gl.clearColor(sky[0], sky[1], sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.useProgram(P.p);
    gl.uniformMatrix4fv(U.uProj, false, proj); gl.uniform3f(U.uCam, 0, 1.75 + sway, camZ); gl.uniform1f(U.uYaw, yaw); gl.uniform1f(U.uPit, -.07 - rest * .05);
    gl.uniform1f(U.uNight, nt ? 1 : 0); gl.uniform1f(U.uT, t); gl.uniform1i(U.uTex, 0); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(U.uLit, 0);
    // Suelo
    gl.uniform1f(U.uLit, nt ? .05 * rest : 0);
    box(0, -.05, camZ - 60, 60, .1, 160, 0, nt ? [1, .9, .7] : WHITE, 2);
    gl.uniform1f(U.uLit, 0);
    const s0 = Math.floor(-camZ / SEG) - 1;
    for (let s = s0 + 9; s >= s0; s--) {
      const z = -s * SEG, sd = side(s);
      // Edificios a ambos lados: cajas con algún retranqueo
      for (const k of [-1, 1]) for (let b = 0; b < 2; b++) {
        const r1 = h(s * 2 + b, k), r2 = h(s + 7.3, k * 3 + b), r3 = h(s * 5 + b, k + 9);
        const w = 4 + r1 * 4, hgt = 4 + r2 * r2 * 15, dp = 3.6 + r3 * 2.2, x = k * (8.2 + w / 2 + r3 * 2.5), zz = z - b * 5.4 - 2.5;
        box(x, hgt / 2, zz, w, hgt, dp, 0, r1 > .7 ? GREY : WHITE);
        if (r2 > .45) box(x - k * w * .18, hgt + .6, zz, w * .5, 1.2, dp * .6, 0, WHITE);
      }
      // Valla: dos postes, bastidor y cartel, girada hacia la calzada
      const i = mod(s, N), bx = sd * 4.5, ry = sd * -.5, by = 3.5;
      box(bx - Math.cos(ry) * 1.5, by / 2 - .7, z + Math.sin(ry) * 1.5 - .12, .14, by - 1.4 + 1.4, .14, 0, DARK);
      box(bx + Math.cos(ry) * 1.5, by / 2 - .7, z - Math.sin(ry) * 1.5 - .12, .14, by - 1.4 + 1.4, .14, 0, DARK);
      gl.bindTexture(gl.TEXTURE_2D, C.get(i)); gl.uniform1f(U.uIA, C.a(i));
      box(bx, by, z, 4.8, 3.2, .16, ry, DARK, 1);
    }
    gl.disable(gl.DEPTH_TEST);
    pulse.v = vel;
  });
  return () => { stop(); st.destroy(); C.stop(); flow.destroy(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
