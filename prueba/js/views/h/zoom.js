// HOME · Zoom infinito. El retrato, al acercarte, es trama de fotocopia; uno de sus
// puntos crece hasta ser una ventana y dentro hay otra imagen, que también es trama, y
// así sin fin. Cada nivel es una sección: el scroll es el anillo del zoom.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, prog, quad, VS, bindTex, isGL2, SECTIONS, GL_COMMON, night, pad } from './kit.js';

const LEVELS = [
  { src: '../assets/home/top.webp', n: '00', label: 'disasterdiego', sub: 'Cada punto de la trama es una sección', hint: [.473, .458], reach: .03 },
  ...SECTIONS.map(s => ({ src: s.img, n: s.n, label: s.label, sec: s.id, sub: s.count ? `${pad(s.count)} piezas` : 'Quién hay detrás', hint: [.5, .5], reach: .22 })),
];
const K = 240, N = 180, SPAN = 1500; // aumento por nivel, celdas de trama por alto, px de rueda por nivel

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB; uniform vec2 uRes, uFA; uniform float uVA, uIA, uIB, uF, uVel, uNight;
${GL_COMMON}
const float K = ${K}.0, N = ${N}.0;
vec3 imgA(vec2 XY){ return texture2D(uA, vec2(XY.x/uIA, XY.y)).rgb; }
vec3 imgB(vec2 XY){ return texture2D(uB, vec2(XY.x/uIB, XY.y)).rgb; }
float softmin1(float x){ float x2 = x*x; return x/pow(1.+x2*x2, .25); }
vec3 scene(vec2 c, float f){
  // El zoom arranca y llega con suavidad: cada nivel es un punto de reposo
  float E = mix(f, f*f*(3.-2.*f), .7);
  float s = exp(E*log(K));
  float hA = max(1., uVA/uIA), hB = max(1., uVA/uIB);
  vec2 FA = vec2(uFA.x*uIA, uFA.y);
  vec2 C = (FA-vec2(uIA*.5,.5))*hA*(1.-smoothstep(0.,.5,f));
  vec2 XY = FA + (c-C)/(s*hA);
  vec3 photo = imgA(XY);
  vec3 paper = mix(PAPER, vec3(.075,.075,.072), uNight), ink = mix(INK, vec3(.9,.895,.875), uNight);
  // Trama a 45°, con un punto exactamente en el foco
  float g = 1./N, cellPx = g*s*hA*uRes.y, aa = 1.25/cellPx;
  vec2 u = mat2(.7071,-.7071,.7071,.7071)*(XY-FA)/g;
  vec2 b = floor(u);
  float cov = 0.;
  for(int j=0;j<2;j++) for(int i=0;i<2;i++){
    vec2 ci = b+vec2(float(i),float(j));
    vec2 ctr = FA + mat2(.7071,.7071,-.7071,.7071)*ci*g;
    float r = sqrt(clamp(1.-lum(imgA(ctr)), 0., 1.))*.74;
    cov = max(cov, 1.-smoothstep(r-aa, r+aa, length(u-ci)));
  }
  float dF = length(u), rf = .74;
  cov = max(cov, 1.-smoothstep(rf-aa, rf+aa, dF));
  vec3 col = mix(photo, mix(paper, ink, cov), smoothstep(4.5, 14., cellPx));
  // El punto del foco se abre como ventana a la imagen siguiente
  float rPx = rf*cellPx;
  float rim = rf*(1.-.07*(1.-smoothstep(.55,.92,f)));
  float win = (1.-smoothstep(rim-aa, rim+aa, dF))*smoothstep(22., 90., rPx);
  float x = (2.3/min(uVA,1.))*exp((E-1.)*log(K));
  float s2 = mix(softmin1(x), 1., smoothstep(.86,1.,f));
  vec2 XY2 = vec2(uIB*.5,.5) + (c-C)/(s2*hB);
  vec3 nxt = imgB(XY2);
  // La imagen de dentro llega algo quemada, como vista a contraluz
  nxt = mix(nxt, nxt*1.06+.02, 1.-smoothstep(.5,1.,f));
  return mix(col, nxt, win);
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  vec2 c = (uv-.5)*vec2(uVA,1.);
  vec3 col;
  float v = uVel;
  if(abs(v) > .015){
    // Con velocidad, el color se separa a lo largo del zoom
    float k = v*.035;
    col = vec3(scene(c*(1.+k), uF).r, scene(c, uF).g, scene(c*(1.-k), uF).b);
  } else col = scene(c, uF);
  col *= 1.-.16*smoothstep(.35,1.1,length(c))*min(1.,abs(v)*2.+.25);
  gl_FragColor = vec4(col, 1.);
}`;

// Punto más oscuro cerca de la pista: ahí cabe un punto de trama lleno
function darkest(img, hint, reach) {
  const w = 96, h = Math.max(8, Math.round(w * img.naturalHeight / img.naturalWidth));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  try { x.drawImage(img, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data;
    let best = 1e9, bx = hint[0], by = hint[1];
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const u = (i + .5) / w, v = (j + .5) / h, dd = Math.hypot(u - hint[0], (v - hint[1]) * h / w);
      if (dd > reach) continue;
      let l = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = ((j + b) * w + i + a) * 4; l += d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; }
      const s = l / 5 / 255 + dd / reach * .25;
      if (s < best) { best = s; bx = u; by = v; }
    }
    // Luz media abajo a la izquierda: decide si el rótulo va en tinta o en papel
    let sum = 0, cnt = 0;
    for (let j = Math.floor(h * .62); j < h; j++) for (let i = 0; i < w * .5; i++) { const k = (j * w + i) * 4; sum += d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11; cnt++; }
    return { focus: [bx, by], dark: sum / cnt / 255 < .56 };
  } catch { return { focus: hint, dark: false }; }
}

export function mountZoom(root) {
  const { el, canvas, $ } = shell(root, 'zoom', {
    gesture: 'y',
    hint: isNarrow() ? 'Desliza para hacer zoom · toca para entrar' : 'Rueda o arrastra para hacer zoom, en los dos sentidos · clic para entrar en la sección',
    html: `<div class="zm__meta" id="zm-meta">
        <p class="zm__n"><b id="zm-n">00</b><i>/ ${pad(LEVELS.length - 1)}</i></p>
        <h2 class="zm__t display" id="zm-t">disasterdiego</h2>
        <p class="zm__d"><span id="zm-sub"></span><a id="zm-go" href="#/" data-cursor-ui hidden>Entrar →</a></p>
      </div>
      <div class="zm__scale" aria-hidden="true"><b id="zm-x">×1</b><i><i id="zm-needle"></i></i><span>Trama · ${N} lpp</span></div>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat'); el.insertAdjacentHTML('afterbegin', `<img class="hx__flat" src="${LEVELS[0].src}" alt="Retrato de Diego">`); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  const st = stage(el, canvas, { maxDpr: 1.5 });
  let alive = true;
  const L = LEVELS.map(l => ({ ...l, tex: null, a: 1.78, focus: l.hint }));
  L.forEach((l, i) => loadImage(l.src).then(im => {
    if (!alive) return;
    l.tex = texture(gl, im, { mips: true }); l.a = im.naturalWidth / im.naturalHeight; { const r = darkest(im, l.hint, l.reach); l.focus = r.focus; l.dark = r.dark; if (i === shown) meta.classList.toggle('is-light', l.dark); }
    if (isGL2(gl)) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); }
    if (i === 0) el.classList.add('is-ready');
  }).catch(() => {}));

  const n = L.length;
  const go = () => { const i = mod(Math.round(flow.pos / SPAN), n); if (L[i].sec && Math.abs(flow.pos / SPAN - Math.round(flow.pos / SPAN)) < .2) location.hash = `#/${L[i].sec}`; };
  const flow = createFlow(el, { axis: 'y', wheel: 1, drag: 2.2, stiffness: 5.5, step: SPAN,
    snap: t => { const k = Math.round(t / SPAN); return Math.abs(t / SPAN - k) < .16 ? k * SPAN : t; },
    onTap: e => { if (!e.target.closest('a,button')) go(); } });
  const nEl = $('#zm-n'), tEl = $('#zm-t'), subEl = $('#zm-sub'), goEl = $('#zm-go'), meta = $('#zm-meta'), xEl = $('#zm-x'), needle = $('#zm-needle');
  let shown = -1, xShown = '';
  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt);
    const z = flow.pos / SPAN, i0 = Math.floor(z), f = z - i0, a = L[mod(i0, n)], b = L[mod(i0 + 1, n)];
    // Rótulo del nivel más cercano: aparece al llegar y se va al seguir
    const near = Math.round(z), d = Math.abs(z - near), li = mod(near, n);
    if (li !== shown) { shown = li; const l = L[li]; nEl.textContent = l.n; tEl.textContent = l.label; subEl.textContent = l.sub; goEl.hidden = !l.sec; if (l.sec) goEl.href = `#/${l.sec}`; meta.classList.toggle('is-light', !!l.dark); }
    const vis = 1 - clamp((d - .05) / .13, 0, 1);
    meta.style.opacity = vis.toFixed(3); meta.style.setProperty('--zb', `${((1 - vis) * 10).toFixed(1)}px`); meta.style.pointerEvents = vis > .6 ? 'auto' : 'none';
    const E = f + (f * f * (3 - 2 * f) - f) * .7, mag = Math.exp(E * Math.log(K));
    const xs = mag < 10 ? `×${mag.toFixed(1)}` : `×${Math.round(mag)}`;
    if (xs !== xShown) { xShown = xs; xEl.textContent = xs; }
    needle.style.transform = `translateY(${(E * 100).toFixed(2)}%)`;
    if (!a.tex) return;
    gl.viewport(0, 0, st.cw, st.ch);
    gl.useProgram(P.p);
    bindTex(gl, 0, a.tex, U.uA); bindTex(gl, 1, (b.tex || a.tex), U.uB);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uFA, a.focus[0], a.focus[1]);
    gl.uniform1f(U.uVA, st.W / st.H); gl.uniform1f(U.uIA, a.a); gl.uniform1f(U.uIB, b.tex ? b.a : a.a);
    gl.uniform1f(U.uF, f); gl.uniform1f(U.uVel, reduced ? 0 : vel); gl.uniform1f(U.uNight, night() ? 1 : 0);
    Q.draw();
  });
  return () => { alive = false; stop(); st.destroy(); flow.destroy(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
