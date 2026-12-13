// ADVERTISING · Pila de copias. Un taco de copias sobre la mesa. El scroll las pasa una a
// una: la hoja gira sobre su lomo, se comba por el aire (el borde libre llega más tarde),
// enseña el dorso y cae en el montón de la izquierda. Debajo, la sombra la acompaña.
import { getGL, ticker, damp, clamp, reduced, isNarrow, texture, loadImage } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell, stage, prog, GL_COMMON, night } from './kit.js';
import { ADS, N, metaHTML, meta, open } from './adv.js';

const SW = 1.5, SD = 1, TH = .011, STEP = 380, NX = 36;
const VSS = `attribute vec2 aPos;
uniform mat4 uProj; uniform float uPhi, uLag, uH, uRot, uPitch, uDist, uTable, uCx; uniform vec2 uOff;
varying vec2 vUv; varying vec3 vN, vP, vW;
void main(){
  vec3 p; vec3 n;
  if(uTable > .5){ p = vec3((aPos.x*36.-.5)*40., 0., (aPos.y-.5)*40.); n = vec3(0.,1.,0.); }
  else {
    // La hoja se integra a lo largo de su ancho: cada tramo va algo más retrasado que el anterior
    float d = aPos.x*${SW}, ang = uPhi; vec2 q = vec2(.035*cos(uPhi), 0.);
    for(int j=0;j<10;j++){ float s = (float(j)+.5)/10.*d; ang = uPhi-uLag*pow(s/${SW}, 1.6); q += vec2(cos(ang), sin(ang))*d/10.; }
    ang = uPhi-uLag*pow(d/${SW}, 1.6);
    p = vec3(q.x, q.y+uH, (aPos.y-.5)*${SD}.);
    n = vec3(-sin(ang), cos(ang), 0.);
    float c = cos(uRot), s_ = sin(uRot);
    p.xz = vec2(p.x*c-p.z*s_, p.x*s_+p.z*c)+uOff;
  }
  vW = p; vUv = aPos; p.x -= uCx;
  float c = cos(uPitch), s = sin(uPitch);
  p = vec3(p.x, p.y*c-p.z*s, p.y*s+p.z*c); n = vec3(n.x, n.y*c-n.z*s, n.y*s+n.z*c);
  p.z -= uDist; vP = p; vN = n;
  gl_Position = uProj*vec4(p, 1.);
}`;
const FSS = `precision highp float; varying vec2 vUv; varying vec3 vN, vP, vW;
uniform sampler2D uTex; uniform float uTable, uNight, uNum; uniform vec4 uShade, uPiles;
${GL_COMMON}
float sdb(vec2 p, vec2 b){ vec2 d = abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
void main(){
  vec3 paper = mix(PAPER, vec3(.067,.067,.065), uNight);
  if(uTable > .5){
    // Mesa: papel, con la sombra de contacto de los dos montones y la de la hoja en el aire
    vec3 c = paper*(1.-.03*vn(vW.xz*90.));
    float r = sdb(vW.xz-vec2(${(SW / 2 + .035).toFixed(3)}, 0.), vec2(${(SW / 2).toFixed(3)}, ${(SD / 2).toFixed(2)}));
    float l = sdb(vW.xz-vec2(-${(SW / 2 + .035).toFixed(3)}, 0.), vec2(${(SW / 2).toFixed(3)}, ${(SD / 2).toFixed(2)}));
    c *= 1.-(1.-smoothstep(0., .1+uPiles.x*.5, r))*.3*step(.001, uPiles.x);
    c *= 1.-(1.-smoothstep(0., .1+uPiles.y*.5, l))*.3*step(.001, uPiles.y);
    float fl = sdb(vW.xz-vec2(uShade.x*.5+.06, .05), vec2(abs(uShade.x)*.5, ${(SD / 2).toFixed(2)}));
    c *= 1.-(1.-smoothstep(-.02, .22, fl))*uShade.y*.34;
    gl_FragColor = vec4(c, 1.); return;
  }
  vec3 n = normalize(vN), v = normalize(-vP);
  bool front = dot(n, v) > 0.; if(!front) n = -n;
  vec3 c;
  if(front == (uNum > -.5)) c = texture2D(uTex, vUv).rgb;                 // cara impresa
  else {                                                                   // dorso: papel con la tinta transparentándose
    float g = lum(texture2D(uTex, vec2(1.-vUv.x, vUv.y)).rgb);
    c = vec3(.955,.95,.93)*(.94+.06*g);
  }
  c *= .97+.05*vn(vUv*vec2(300.,200.));
  float l = dot(n, normalize(vec3(-.25,.85,.45)));
  c *= .62+.44*clamp(l, 0., 1.);
  // Sombra de la hoja que pasa sobre la que queda debajo
  float sx = uShade.x > 0. ? vUv.x*${SW} - uShade.x : -uShade.x - (1.-vUv.x)*${SW};
  c *= 1.-(1.-smoothstep(-.3, .12, sx))*uShade.y*uShade.z*.4;
  c = mix(c, vec3(.067), uNight*.0);
  gl_FragColor = vec4(c, 1.);
}`;

function sheetCanvas(a, img) {
  const c = document.createElement('canvas'); c.width = 900; c.height = 600;
  const x = c.getContext('2d');
  x.fillStyle = '#fbfaf5'; x.fillRect(0, 0, 900, 600);
  const m = 30, iw = 840, ih = 466;
  if (img) { const s = Math.max(iw / img.naturalWidth, ih / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s; x.save(); x.beginPath(); x.rect(m, m, iw, ih); x.clip(); x.drawImage(img, m + (iw - w) / 2, m + (ih - h) / 2, w, h); x.restore(); }
  else { x.fillStyle = '#dcdad3'; x.fillRect(m, m, iw, ih); }
  x.fillStyle = '#111'; x.textBaseline = 'alphabetic'; x.font = "400 46px 'Syne Mono', monospace";
  x.fillText(a.n, m, 566); let t = a.title; while (x.measureText(t).width > 470 && t.length > 4) t = t.slice(0, -2) + '…'; x.fillText(t, m + 78, 566);
  x.font = "400 17px 'Syne Mono', monospace"; x.fillStyle = 'rgba(17,17,17,.6)'; x.textAlign = 'right';
  x.fillText(a.cat.toUpperCase(), 870, 546); x.fillText(a.date, 870, 568);
  return c;
}

export function mountPila(root) {
  const { el, canvas } = shell(root, 'pila', {
    gesture: 'y',
    kicker: 'Taco de copias · 07 hojas',
    hint: isNarrow() ? 'Desliza para pasar hoja · toca la de arriba para abrirla' : 'Rueda o ↑ ↓ para pasar hoja · clic en la copia de arriba para abrirla',
    html: metaHTML(),
  });
  const gl = getGL(canvas, { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const P = prog(gl, VSS, FSS), U = P.u;
  const v = [];
  for (let i = 0; i < NX; i++) { const a = i / NX, b = (i + 1) / NX; v.push(a, 0, b, 0, a, 1, a, 1, b, 0, b, 1); }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const st = stage(el, canvas, { maxDpr: 1.75 });
  let alive = true;
  const tex = ADS.map(a => texture(gl, sheetCanvas(a, null)));
  const fonts = document.fonts?.load("400 46px 'Syne Mono'").catch(() => {}) || Promise.resolve();
  ADS.forEach((a, i) => Promise.all([loadImage(a.mid).catch(() => null), fonts]).then(([im]) => { if (!alive) return; gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheetCanvas(a, im)); if (i === 0) el.classList.add('is-ready'); }));
  // Cada hoja está un poco descolocada, como en un taco de verdad
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
  const jit = ADS.map(() => ({ r: rnd() * .05, x: rnd() * .03, z: rnd() * .03 }));
  const M = meta(el);
  const flow = createFlow(el, { axis: 'y', stiffness: 6.5, step: STEP, min: 0, max: (N - 1) * STEP, snap: t => Math.round(t / STEP) * STEP,
    onTap: e => { if (e.target.closest('a,button')) return; const b = el.getBoundingClientRect(); if (e.clientX - b.left < st.W * .42 && flow.pos > 10) flow.by(-STEP); else open(ADS[clamp(Math.round(flow.pos / STEP), 0, N - 1)]); } });
  const proj = new Float32Array(16);
  let shown = -1, lastN = 0;
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), turn = clamp(flow.pos / STEP, 0, N - 1), cur = clamp(Math.round(turn), 0, N - 1);
    if (cur !== shown) { shown = cur; M.set(cur); }
    const fl = Math.floor(turn + 1e-4); if (fl !== lastN) { lastN = fl; sound.tick?.(); }
    const va = st.W / st.H, fov = 30 * Math.PI / 180, tf = Math.tan(fov / 2), f = 1 / tf, pitch = st.narrow ? 1.02 : .9;
    const dist = (st.narrow ? 2.0 / (2 * tf * va) : Math.max(3.5 / (2 * tf * va), 2.1 / (2 * tf))) * 1.06, nr = .2, far = 40;
    proj.fill(0); proj[0] = f / va; proj[5] = f; proj[10] = (far + nr) / (nr - far); proj[11] = -1; proj[14] = 2 * far * nr / (nr - far);
    const nt = night();
    gl.viewport(0, 0, st.cw, st.ch); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.useProgram(P.p);
    gl.uniformMatrix4fv(U.uProj, false, proj); gl.uniform1f(U.uPitch, pitch); gl.uniform1f(U.uDist, dist); gl.uniform1f(U.uCx, st.narrow ? .78 : 0); gl.uniform1f(U.uNight, nt ? 1 : 0);
    // Hoja en el aire: su ángulo y hasta dónde llega su sombra
    const k = Math.min(N - 1, Math.floor(turn)), t = turn - k, e = t * t * (3 - 2 * t), phi = Math.PI * e, air = Math.sin(Math.PI * e);
    const reach = Math.cos(phi) * SW;
    // Mesa
    gl.uniform1f(U.uTable, 1); gl.uniform4f(U.uPiles, (N - k - (t > 0 ? 1 : 0)) * TH + .02, (k + (t >= 1 ? 1 : 0)) * TH + (k > 0 ? .02 : 0), 0, 0);
    gl.uniform4f(U.uShade, reach, t > 0 && t < 1 ? air : 0, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.uniform1f(U.uTable, 0); gl.uniform1i(U.uTex, 0); gl.activeTexture(gl.TEXTURE0);
    for (let i = N - 1; i >= 0; i--) {
      const ti = clamp(turn - i, 0, 1), ei = ti * ti * (3 - 2 * ti), ph = Math.PI * ei, j = jit[i];
      const hr = (N - 1 - i) * TH, hl = i * TH;
      gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.uniform1f(U.uPhi, ph); gl.uniform1f(U.uLag, reduced ? 0 : Math.sin(Math.PI * ei) * 1.15 * (1 + clamp(Math.abs(vel), 0, 1) * .4));
      gl.uniform1f(U.uH, hr + (hl - hr) * ei + .002); gl.uniform1f(U.uRot, j.r * (1 - 2 * ei)); gl.uniform2f(U.uOff, j.x, j.z); gl.uniform1f(U.uNum, i);
      // La que queda justo debajo (a la derecha) o la última caída (a la izquierda) reciben la sombra
      const under = i === k + 1 && reach > 0, landed = i === k - 1 && reach < 0;
      gl.uniform4f(U.uShade, reach, under || landed ? air : 0, 1, 0);
      gl.drawArrays(gl.TRIANGLES, 0, NX * 6);
    }
    gl.disable(gl.DEPTH_TEST);
    pulse.v = vel;
  });
  return () => { alive = false; stop(); st.destroy(); flow.destroy(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
