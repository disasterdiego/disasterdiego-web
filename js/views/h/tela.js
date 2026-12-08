// ADVERTISING · Tela. Las campañas son carteles de tela colgados de un cable. El scroll es
// el viento: los recorre y los hincha, con el vaivén de un péndulo y ondas que bajan por
// la tela; el cursor da un golpe de aire donde pasa. Al parar, caen a plomo y quedan
// nítidos. La sombra en la pared es la silueta real de la tela, desenfocada.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, pointer, target, prog, quad, VS, bindTex, GL_COMMON, night } from './kit.js';
import { ADS, N, metaHTML, meta, covers, open } from './adv.js';

const GX = 30, GY = 38, PW = 1, PH = 1.3, GAP = 1.32, STEP = 460;
const VST = `attribute vec2 aPos;
uniform mat4 uProj; uniform float uX, uWind, uT, uPh, uGust, uCam, uShadow; uniform vec2 uG;
varying vec2 vUv; varying vec3 vN; varying float vZ;
vec3 cloth(vec2 a){
  float v = a.y, hang = pow(v, 1.35), w = uWind;
  // Entre las dos pinzas el borde de arriba hace algo de panza
  float sag = (1.-v)*sin(a.x*3.14159)*.012;
  float z = w*hang*.42;
  z += sin(a.x*4.2+v*3.4-uT*4.6*sign(w+.0001)+uPh)*.05*abs(w)*hang;
  z += sin(a.x*9.1-v*7.3+uT*6.8+uPh*2.)*.016*abs(w)*hang;
  z += sin(a.x*2.1+uT*1.1+uPh)*.006*hang;
  vec2 d = (a-uG)*vec2(1., 1.3); z += uGust*exp(-dot(d,d)/.07)*hang*.34;
  float x = (a.x-.5)*${PW}. + w*hang*.1 + sin(v*5.-uT*4.+uPh)*.012*abs(w)*hang;
  // La tela no se estira: lo que avanza en z lo pierde en altura
  float y = -v*${PH} - sag + z*z*.9*v;
  return vec3(x, y, z);
}
void main(){
  vec3 p = cloth(aPos), px = cloth(aPos+vec2(.02,0.)), py = cloth(aPos+vec2(0.,.02));
  vN = normalize(cross(px-p, p-py)); vUv = aPos; vZ = p.z;
  p.x += uX; p.y += ${(PH / 2).toFixed(3)};
  // Sombra: la misma tela proyectada en la pared, corrida según lo que se separa
  if(uShadow > .5){ p.x += .05+p.z*.5; p.y -= .07+p.z*.35; p.z = -.12; }
  p.z -= uCam;
  gl_Position = uProj*vec4(p, 1.);
}`;
const FST = `precision highp float; varying vec2 vUv; varying vec3 vN; varying float vZ;
uniform sampler2D uTex; uniform float uIA, uShadow, uNight, uDim;
${GL_COMMON}
void main(){
  if(uShadow > .5){ gl_FragColor = vec4(1.); return; }
  vec3 n = normalize(vN); if(gl_FrontFacing) n = -n;
  // Tela impresa: margen crudo y la imagen dentro
  vec2 m = vec2(.055, .042), iu = (vUv-m)/(1.-2.*m);
  float pa = ${PW}.*(1.-2.*.055)/(${PH}*(1.-2.*.042));
  vec2 s = pa > uIA ? vec2(1., uIA/pa) : vec2(pa/uIA, 1.);
  vec3 img = texture2D(uTex, (iu-.5)*s+.5).rgb;
  float in_ = step(0., iu.x)*step(iu.x, 1.)*step(0., iu.y)*step(iu.y, 1.);
  vec3 c = mix(vec3(.945,.935,.905), img, in_);
  // Trama del tejido y luz: los pliegues se leen por su sombra propia
  float weave = vn(vUv*vec2(260.,340.))*.5+vn(vUv*vec2(520.,90.))*.5;
  c *= .955+.07*weave;
  float l = dot(n, normalize(vec3(-.35,.5,.8)));
  c *= .58+.5*clamp(l, 0., 1.);
  c += pow(max(dot(n, normalize(vec3(-.3,.6,.74))), 0.), 24.)*.05;
  if(gl_FrontFacing) c = vec3(.86,.85,.82)*(.55+.45*clamp(l,0.,1.));
  c = mix(c, mix(PAPER, vec3(.067), uNight), uDim);
  gl_FragColor = vec4(c, 1.);
}`;
const FSW = `precision highp float; varying vec2 vUv; uniform sampler2D uSh; uniform vec2 uRes; uniform float uNight, uWire;
${GL_COMMON}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  vec3 c = mix(PAPER, vec3(.067,.067,.065), uNight)*(1.-.03*vn(uv*uRes*.5));
  c *= 1.-.06*smoothstep(.2,.9,length(uv-.5));
  c *= 1.-texture2D(uSh, vUv).r*mix(.3,.55,uNight);
  // Cable del que cuelgan
  float w = abs(uv.y-uWire)*uRes.y;
  c = mix(c, mix(vec3(.1), vec3(.75), uNight), (1.-smoothstep(.6,1.6,w))*.9);
  gl_FragColor = vec4(c, 1.);
}`;
const FSBL = `precision highp float; varying vec2 vUv; uniform sampler2D uSrc; uniform vec2 uDir;
void main(){ float s = texture2D(uSrc, vUv).r*.227;
  s += (texture2D(uSrc, vUv+uDir*1.385).r+texture2D(uSrc, vUv-uDir*1.385).r)*.316;
  s += (texture2D(uSrc, vUv+uDir*3.231).r+texture2D(uSrc, vUv-uDir*3.231).r)*.0703;
  gl_FragColor = vec4(s); }`;

export function mountTela(root) {
  const { el, canvas } = shell(root, 'tela', {
    gesture: 'x',
    kicker: 'Carteles de tela · el scroll es el viento',
    hint: isNarrow() ? 'Desliza: los carteles se mueven con el aire · toca el del centro' : 'Rueda o arrastra: el viento los recorre · pasa el cursor rápido por la tela · clic en el del centro',
    html: metaHTML(),
  });
  const gl = getGL(canvas, { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VST, FST), PW_ = prog(gl, VS, FSW), PB = prog(gl, VS, FSBL);
  const v = [];
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const a = i / GX, b = (i + 1) / GX, c = j / GY, d = (j + 1) / GY; v.push(a, c, b, c, a, d, a, d, b, c, b, d); }
  const grid = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, grid); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  let shA = null, shB = null;
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => { shA?.free(); shB?.free(); shA = target(gl, Math.round(s.cw / 4), Math.round(s.ch / 4)); shB = target(gl, Math.round(s.cw / 4), Math.round(s.ch / 4)); } });
  const C = covers(gl, { size: 'mid', onLoad: i => { if (i === 0) el.classList.add('is-ready'); } }), M = meta(el), ptr = pointer(el);
  let rectNow = null;
  const flow = createFlow(el, { axis: 'x', stiffness: 5, step: STEP, snap: t => Math.round(t / STEP) * STEP,
    onTap: e => { if (!e.target.closest('a,button')) open(ADS[mod(Math.round(flow.pos / STEP), N)], rectNow); } });
  const proj = new Float32Array(16);
  let wind = 0, wv = 0, shown = -1;
  const gust = new Map();
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    if (!shA) return;
    const vel = flow.update(dt), turn = flow.pos / STEP, near = Math.round(turn), idx = mod(near, N);
    if (idx !== shown) { shown = idx; M.set(idx); }
    // Viento: muelle con poco freno, para que al parar sigan meciéndose un momento
    wv += ((clamp(vel * 1.5, -1.3, 1.3) - wind) * 34 - wv * 3.6) * dt; wind += wv * dt;
    const va = st.W / st.H, fov = 30 * Math.PI / 180, f = 1 / Math.tan(fov / 2), cam = (st.narrow ? PW * 1.5 / va : PH * 1.72) * f / 2 * (st.narrow ? 1 : 1) + 0, nr = .1, far = 40;
    proj.fill(0); proj[0] = f / va; proj[5] = f; proj[10] = (far + nr) / (nr - far); proj[11] = -1; proj[14] = 2 * far * nr / (nr - far);
    const p = ptr.update(dt, 18), has = p.has && p.type === 'mouse' && p.seen > 0;
    // Cursor en el plano de la tela
    const wx = (p.x / st.W * 2 - 1) * va / f * cam, wy = (1 - p.y / st.H * 2) / f * cam;
    const list = [];
    for (let k = near - 4; k <= near + 4; k++) {
      const x = (k - turn) * GAP, i = mod(k, N);
      if (Math.abs(x) > va / f * cam + PW) continue;
      let g = gust.get(k) || { v: 0, a: 0, u: .5, w: .5 };
      const u = (wx - x) / PW + .5, w_ = (PH / 2 - wy) / PH;
      if (has && u > -.1 && u < 1.1 && w_ > -.1 && w_ < 1.1 && p.speed > 200) { g.u = u; g.w = w_; g.a += clamp(p.speed / 2600, 0, 1.2) * Math.sign(p.vx || 1) * dt * 30; }
      g.a += (-g.v * 22 - g.a * 4) * dt; g.v += g.a * dt; g.v = clamp(g.v, -1.4, 1.4);
      gust.set(k, g);
      list.push({ x, i, k, g, dim: clamp(Math.abs(x) / (va / f * cam) * .5 - .12, 0, .5) });
    }
    const drawAll = shadow => {
      gl.useProgram(P.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, grid); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(P.u.uProj, false, proj); gl.uniform1f(P.u.uCam, cam); gl.uniform1f(P.u.uT, t); gl.uniform1f(P.u.uShadow, shadow ? 1 : 0); gl.uniform1f(P.u.uNight, night() ? 1 : 0);
      for (const o of list) {
        gl.uniform1f(P.u.uX, o.x); gl.uniform1f(P.u.uPh, o.k * 2.4);
        gl.uniform1f(P.u.uWind, reduced ? 0 : wind * (.82 + .3 * Math.sin(o.k * 1.7)));
        gl.uniform1f(P.u.uGust, reduced ? 0 : o.g.v); gl.uniform2f(P.u.uG, o.g.u, o.g.w);
        gl.uniform1f(P.u.uDim, o.dim); gl.uniform1f(P.u.uIA, C.a(o.i));
        bindTex(gl, 0, C.get(o.i), P.u.uTex);
        gl.drawArrays(gl.TRIANGLES, 0, GX * GY * 6);
      }
    };
    // Sombras a baja resolución, desenfocadas
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, shA.f); gl.viewport(0, 0, shA.w, shA.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    drawAll(true);
    Q.bind(); gl.useProgram(PB.p);
    for (let i = 0; i < 2; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shB.f); bindTex(gl, 0, shA.t, PB.u.uSrc); gl.uniform2f(PB.u.uDir, 1.5 / shA.w, 0); Q.draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, shA.f); bindTex(gl, 0, shB.t, PB.u.uSrc); gl.uniform2f(PB.u.uDir, 0, 1.5 / shA.h); Q.draw();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PW_.p); bindTex(gl, 0, shA.t, PW_.u.uSh); gl.uniform2f(PW_.u.uRes, st.cw, st.ch); gl.uniform1f(PW_.u.uNight, night() ? 1 : 0);
    const topY = .5 - (PH / 2) * f / cam / 2;
    gl.uniform1f(PW_.u.uWire, topY + .004);
    Q.draw();
    gl.enable(gl.DEPTH_TEST);
    drawAll(false);
    gl.disable(gl.DEPTH_TEST); Q.bind();
    const hw = PW * f / va / cam / 2 * st.W, hh = PH * f / cam / 2 * st.H, b = el.getBoundingClientRect();
    rectNow = { left: b.left + st.W / 2 - hw / 2 + (near - turn) * GAP * f / va / cam / 2 * st.W, top: b.top + st.H / 2 - hh / 2, width: hw, height: hh };
    pulse.v = vel;
  });
  return () => { stop(); st.destroy(); C.stop(); ptr.destroy(); flow.destroy(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
