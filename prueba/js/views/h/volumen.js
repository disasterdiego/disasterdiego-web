// HOME · Retrato en volumen. La foto convertida en una nube de puntos con relieve real:
// cada punto lleva su color y su profundidad (cráneo, nariz, cuencas, cuello, hombros),
// gira con el cursor, tiene profundidad de campo y, con el scroll, se deshace en trama
// de fotocopia. Los puntos se suman con peso y se normalizan: no hay orden que romper.
// El relieve está modelado a mano sobre la foto; con un mapa de profundidad estimado
// por un modelo (habría que instalarlo) ganaría detalle en pelo y gafas.
import { getGL, ticker, damp, clamp, lerp, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, pointer, target, canFloat, prog, quad, VS, bindTex, secLinks, GL_COMMON, night } from './kit.js';

const SRC = '../assets/home/clean.webp';
const VSP = `attribute vec2 aUv;
uniform sampler2D uImg; uniform mat3 uRot; uniform vec2 uFit, uGrid; uniform float uIA, uT, uBreak, uZ, uFocus, uSize, uPersp, uNight;
varying vec3 vCol; varying float vA, vHard;
float g2(vec2 p, vec2 c, vec2 s){ vec2 q = (p-c)/s; return exp(-dot(q,q)); }
// Relieve del retrato (uv de la foto, 16:9). 0 = fondo, 1 = punta de la nariz
float relief(vec2 p){
  vec2 q = (p-vec2(.492,.44))/vec2(.112,.335);
  float head = sqrt(max(1.-dot(q,q), 0.));
  float d = head*.62*smoothstep(0.,.55,head);
  d = max(d, g2(p, vec2(.492,.80), vec2(.07,.14))*.3);                    // cuello
  d = max(d, .34*sqrt(max(1.-dot((p-vec2(.49,1.12))/vec2(.37,.36), (p-vec2(.49,1.12))/vec2(.37,.36)), 0.))); // hombros
  d += g2(p, vec2(.492,.545), vec2(.014,.05))*.2*step(.01,head);           // nariz
  d += g2(p, vec2(.492,.575), vec2(.022,.016))*.07;                        // aletas
  d += g2(p, vec2(.492,.425), vec2(.07,.02))*.05;                          // arco de las cejas
  d -= (g2(p, vec2(.452,.468), vec2(.02,.016))+g2(p, vec2(.533,.468), vec2(.02,.016)))*.055; // cuencas
  d += g2(p, vec2(.492,.69), vec2(.04,.035))*.06;                          // mentón
  d += g2(p, vec2(.492,.635), vec2(.03,.014))*.035;                        // labios
  d -= (g2(p, vec2(.398,.5), vec2(.012,.05))+g2(p, vec2(.588,.5), vec2(.012,.05)))*.1; // orejas atrás
  return d;
}
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec3 col = texture2D(uImg, aUv).rgb;
  float l = dot(col, vec3(.299,.587,.114));
  float d = relief(aUv), b = uBreak, mid = sin(3.14159*b);
  vec3 P = vec3((aUv.x-.5)*uIA, .5-aUv.y, d*uZ*(1.-b));
  // Al deshacerse, cada punto sale por su lado y vuelve a su celda ya como trama
  float r1 = h1(aUv*917.), r2 = h1(aUv*431.+7.), r3 = h1(aUv*173.+3.);
  P += (vec3(r1, r2, r3)-.5)*vec3(.5,.5,1.4)*mid*(.25+r3);
  P.z += sin(aUv.x*9.+uT*.8)*sin(aUv.y*7.-uT*.6)*.012*(1.-b);
  vec3 c = vec3(0., -.04, uZ*.3);
  P = uRot*(P-c)+c;
  float w = 1.-P.z*uPersp;
  gl_Position = vec4(P.xy*uFit*2., 0., w);
  // Profundidad de campo: lejos del plano de foco el punto se abre y pierde peso
  float blur = abs(P.z-uFocus)*14.*(1.-b);
  // Trama: de cada nueve puntos queda uno, que crece según lo oscuro que sea su trozo de foto
  vec2 ij = floor(aUv*uGrid);
  float keep = step(abs(mod(ij.x, 3.)-1.), .1)*step(abs(mod(ij.y, 3.)-1.), .1);
  float ht = sqrt(1.-smoothstep(.03, .72, l))*.9;
  float bb = smoothstep(.45, 1., b);
  float size = mix(uSize*(1.+blur), mix(uSize*(1.-bb), uSize*3.9*ht, keep), bb)/w;
  gl_PointSize = max(size, 1.);
  vA = mix(1./(1.+blur*blur*.6), 1., b)*exp(P.z*5.)*mix(1., keep, bb)*clamp(size, 0., 1.);
  vHard = b;
  vec3 ink = mix(vec3(.067), vec3(.9,.895,.875), uNight);
  vCol = mix(col, ink, smoothstep(.35,.9,b));
}`;
const FSP = `precision highp float; varying vec3 vCol; varying float vA, vHard;
void main(){
  vec2 q = gl_PointCoord*2.-1.; float r2 = dot(q,q);
  if(r2 > 1.) discard;
  float g = mix(exp(-r2*2.4), smoothstep(1., .72, r2)*3., vHard)*vA;
  gl_FragColor = vec4(vCol*g, g);
}`;
const FSC = `precision highp float; varying vec2 vUv; uniform sampler2D uAcc; uniform vec2 uRes; uniform float uNight, uBreak;
${GL_COMMON}
void main(){
  vec4 a = texture2D(uAcc, vUv);
  vec3 c = a.rgb/max(a.a, 1e-4);
  float cov = 1.-exp(-a.a*mix(1.5, 2.2, uBreak));
  vec3 paper = mix(vec3(.918,.918,.922), PAPER, uBreak);
  paper = mix(paper, vec3(.067,.067,.065), uNight);
  paper *= 1.-.03*vn(vec2(vUv.x, 1.-vUv.y)*uRes*.5);
  gl_FragColor = vec4(mix(paper, c, cov), 1.);
}`;

export function mountVolumen(root) {
  const { el, canvas, $ } = shell(root, 'volumen', {
    gesture: 'y',
    kicker: 'Retrato en volumen · <b id="vl-n">0</b> puntos',
    hint: isNarrow() ? 'Arrastra para girar · desliza para deshacerlo en trama' : 'Mueve el cursor: gira de verdad · rueda: se deshace en trama',
    html: `${secLinks('vl__secs')}<p class="vl__read"><span>Relieve</span><b id="vl-z">100 %</b><span>Trama</span><b id="vl-b">0 %</b></p>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl || !canFloat(gl)) { el.classList.add('is-flat', 'is-ready'); el.insertAdjacentHTML('afterbegin', `<img class="hx__flat" src="${SRC}" alt="Retrato de Diego">`); return () => {}; }
  const Q = quad(gl), PP = prog(gl, VSP, FSP, ['aUv']), PC = prog(gl, VS, FSC);
  let acc = null, alive = true, img = null, count = 0, gw = 0, gh = 0;
  const grid = gl.createBuffer();
  const makeGrid = s => {
    // Densidad: un punto cada ~2,6 px de pantalla, con tope
    const w = Math.min(s.narrow ? 520 : 640, Math.round(Math.max(s.W, s.H * 1.78) / 2.5)), h = Math.round(w / 1.778);
    if (w === gw && h === gh) return;
    gw = w; gh = h; count = w * h;
    const a = new Float32Array(count * 2);
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++) { a[k++] = (i + .5 + (j % 2 ? .25 : -.25)) / w; a[k++] = (j + .5) / h; }
    gl.bindBuffer(gl.ARRAY_BUFFER, grid); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    $('#vl-n').textContent = count.toLocaleString('es-ES');
  };
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => { acc?.free(); acc = target(gl, s.cw, s.ch, { half: true }); makeGrid(s); } });
  const ptr = pointer(el);
  loadImage(SRC).then(im => { if (!alive) return; img = { tex: texture(gl, im, { mips: true }), a: im.naturalWidth / im.naturalHeight }; el.classList.add('is-ready'); }).catch(() => {});

  const SPAN = 900;
  const flow = createFlow(el, { axis: 'y', stiffness: 4.5, step: SPAN, min: 0, max: SPAN, snap: t => (t > SPAN * .5 ? SPAN : 0) });
  // Arrastrar gira más allá de lo que da el cursor (y en móvil es la única forma)
  let yaw = reduced ? 0 : .7, pit = 0, dragYaw = 0, dragV = 0, intro = reduced ? 1 : 0;
  const zEl = $('#vl-z'), bEl = $('#vl-b');
  const rot = new Float32Array(9);
  let shown = '';
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    if (!img || !acc) return;
    const vel = flow.update(dt), b = clamp(flow.pos / SPAN, 0, 1), be = b * b * (3 - 2 * b);
    const p = ptr.update(dt, 10), has = p.has && p.type === 'mouse' && p.seen > 0;
    const mx = has ? p.x / st.W - .5 : Math.sin(t * .55) * .32, my = has ? p.y / st.H - .5 : Math.cos(t * .4) * .2;
    intro = damp(intro, 1, 2.2, dt);
    if (p.down && p.type !== 'mouse') { dragV = p.vx / st.W * 2.2; dragYaw = clamp(dragYaw + dragV * dt, -.45, .45); } else { dragYaw = damp(dragYaw, 0, 2.2, dt); }
    yaw = damp(yaw, (mx * .78 + dragYaw) * (1 - be * .7), 6, dt); pit = damp(pit, my * .5 * (1 - be * .5), 6, dt);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pit), sx = Math.sin(pit);
    rot.set([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
    const s = `${Math.round((1 - be) * 100)}`;
    if (s !== shown) { shown = s; zEl.textContent = `${s} %`; bEl.textContent = `${100 - +s} %`; }

    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f); gl.viewport(0, 0, st.cw, st.ch);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    const U = PP.u; gl.useProgram(PP.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, grid); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    bindTex(gl, 0, img.tex, U.uImg);
    gl.uniformMatrix3fv(U.uRot, false, rot);
    // Encuadre: la foto cubre la pantalla, con algo de margen para que el giro no enseñe el borde
    const va = st.W / st.H, k = Math.max(1, va / img.a) * 1.1;
    gl.uniform2f(U.uFit, k / va, k); gl.uniform2f(U.uGrid, gw, gh); gl.uniform1f(U.uIA, img.a); gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uBreak, be); gl.uniform1f(U.uZ, .3 * intro); gl.uniform1f(U.uFocus, .3 * .62); gl.uniform1f(U.uPersp, .35);
    gl.uniform1f(U.uSize, st.ch * k / gh * 1.9); gl.uniform1f(U.uNight, night() ? 1 : 0);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.disable(gl.BLEND);
    Q.bind();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch);
    gl.useProgram(PC.p); bindTex(gl, 0, acc.t, PC.u.uAcc);
    gl.uniform2f(PC.u.uRes, st.cw, st.ch); gl.uniform1f(PC.u.uNight, night() ? 1 : 0); gl.uniform1f(PC.u.uBreak, be);
    Q.draw();
    pulse.v = vel;
  });
  return () => { alive = false; stop(); st.destroy(); ptr.destroy(); flow.destroy(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
