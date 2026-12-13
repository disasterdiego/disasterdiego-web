// HOME · Objetivo desmontado. Un 50 mm f/1.4 despiezado sobre la página: anillos de metal
// negro, diafragma, bayoneta cromada y cuatro lentes de cristal. Cada lente es una
// sección: refracta lo que tiene detrás (la página, el nombre, las otras piezas) y, al
// señalarla, enseña el trabajo que guarda. El scroll lo monta y lo desmonta.
// Todo es geometría de revolución generada aquí y pintada en tiempo real: cristal con
// refracción en pantalla, reflejos de estudio y el color del tratamiento antirreflejos.
import { getGL, ticker, damp, clamp, lerp, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, pointer, target, prog, quad, VS, bindTex, SECTIONS, GL_COMMON, night, pad } from './kit.js';

const TAU = Math.PI * 2, SEG = 112;

// ---------- Geometría de revolución (eje X) ----------
// path: lista de tramos; cada tramo es una lista de puntos [x, r, nx, nr] con su normal
function lathe(path) {
  const pos = [], nor = [], uv = [], idx = [];
  let total = 0; const lens = [];
  for (const seg of path) { let l = 0; for (let i = 1; i < seg.length; i++) l += Math.hypot(seg[i][0] - seg[i - 1][0], seg[i][1] - seg[i - 1][1]); lens.push(l); total += l; }
  let run = 0; const bands = [];
  path.forEach((seg, s) => {
    const base = pos.length / 3, v0 = run / total;
    let l = 0;
    seg.forEach((p, i) => {
      if (i) l += Math.hypot(p[0] - seg[i - 1][0], p[1] - seg[i - 1][1]);
      const v = (run + l) / total;
      for (let k = 0; k <= SEG; k++) {
        const a = k / SEG * TAU, c = Math.cos(a), sn = Math.sin(a);
        pos.push(p[0], p[1] * c, p[1] * sn); nor.push(p[2], p[3] * c, p[3] * sn); uv.push(k / SEG, v);
      }
    });
    for (let i = 0; i < seg.length - 1; i++) for (let k = 0; k < SEG; k++) {
      const a = base + i * (SEG + 1) + k, b = a + SEG + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    run += lens[s]; bands.push([v0, run / total]);
  });
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), idx: new Uint16Array(idx), bands };
}
const line = (x0, r0, x1, r1) => { const dx = x1 - x0, dr = r1 - r0, l = Math.hypot(dx, dr) || 1; return [[x0, r0, -dr / l, dx / l], [x1, r1, -dr / l, dx / l]]; };
// Anillo macizo con bisel: cara delantera, exterior, cara trasera, interior
function ring(x0, x1, ri, ro, ch = .02) {
  return [
    line(x0, ri, x0, ro - ch).map(p => [p[0], p[1], -1, 0]),
    line(x0, ro - ch, x0 + ch, ro), line(x0 + ch, ro, x1 - ch, ro), line(x1 - ch, ro, x1, ro - ch),
    line(x1, ro - ch, x1, ri).map(p => [p[0], p[1], 1, 0]),
    line(x1, ri, x0, ri).map(p => [p[0], p[1], 0, -1]),
  ];
}
// Lente: R > 0 convexa hacia fuera, R < 0 cóncava. t: grosor en el eje
function glass(R1, R2, t, rad) {
  const n = 26, front = [], back = [];
  const sag = (r, R) => (R > 0 ? R - Math.sqrt(R * R - r * r) : -(-R - Math.sqrt(R * R - r * r)));
  for (let i = 0; i <= n; i++) {
    const r = rad * Math.sin(i / n * Math.PI / 2), xf = -t / 2 + sag(r, R1), cf = -t / 2 + R1;
    let nx = xf - cf, nr = r; const lf = Math.hypot(nx, nr) * Math.sign(R1); front.push([xf, r, nx / lf, nr / lf]);
    const xb = t / 2 - sag(r, R2), cb = t / 2 - R2;
    nx = xb - cb; nr = r; const lb = Math.hypot(nx, nr) * Math.sign(R2); back.push([xb, r, nx / lb, nr / lb]);
  }
  const xf = front[n][0], xb = back[n][0];
  return { path: [front, [[xf, rad, 0, 1], [xb, rad, 0, 1]], back.slice().reverse()], edge: [xf, xb] };
}

// ---------- Shaders ----------
const VS3 = `attribute vec3 aPos, aNor; attribute vec2 aUv;
uniform mat4 uProj; uniform mat3 uRot; uniform vec3 uShift; uniform float uDist, uRad;
varying vec3 vN, vP, vT; varying vec2 vUv, vL;
void main(){
  vec3 p = uRot*(aPos+uShift); p.z -= uDist;
  vP = p; vN = uRot*aNor; vUv = aUv; vL = aPos.zy/uRad;
  float r = max(length(aPos.yz), 1e-4);
  vT = uRot*vec3(0., -aPos.z/r, aPos.y/r);
  gl_Position = uProj*vec4(p, 1.);
}`;
// Estudio: papel luminoso alrededor, ventana de luz arriba a la izquierda, tira a la
// derecha y una franja negra en el horizonte que dibuja los cantos
const ENV = `
float band(float x, float a, float b, float s){ return smoothstep(a-s, a+s, x)*(1.-smoothstep(b-s, b+s, x)); }
vec3 env(vec3 d, float rough){
  float s = mix(.035, .5, rough);
  float az = atan(d.x, d.z), el = asin(clamp(d.y, -1., 1.));
  vec3 c = mix(vec3(.46,.455,.44), vec3(.9,.895,.875), smoothstep(-.7,.8,d.y));
  c *= 1.-.8*band(el, -.34, -.06, s*.6+.03);
  c += vec3(2.3,2.26,2.15)*band(az, -1.35, -.3, s)*band(el, .22, .95, s);
  c += vec3(1.5,1.5,1.55)*band(az, .95, 1.22, s*.7)*band(el, -.2, 1.0, s);
  c += vec3(.9)*smoothstep(1.05-s, 1.25+s, el);
  c *= 1.-.55*band(abs(az), 2.2, 3.2, s+.1)*band(el, -.2, .5, s);
  // Detrás de la cámara la sala está a oscuras: las caras de frente reflejan negro
  c *= mix(1., .16, smoothstep(.15, .92, d.z)*(1.-band(az, -1.35, -.3, s)*band(el, .22, .95, s)));
  return c*mix(1., .5, uNight);
}`;
const FS_METAL = `precision highp float;
uniform sampler2D uEngr; uniform vec4 uBand, uKn; uniform vec3 uBase; uniform float uF0, uRough, uNight, uMirror;
varying vec3 vN, vP, vT; varying vec2 vUv, vL;
${ENV}
void main(){
  vec3 n = normalize(vN), v = normalize(-vP);
  if(!gl_FrontFacing) n = -n;
  // Moleteado: estrías a lo largo del eje en la banda de agarre
  float kb = step(uKn.x, vUv.y)*step(vUv.y, uKn.y);
  float kn = sin(vUv.x*6.28318*uKn.z);
  n = normalize(n + normalize(vT)*kn*uKn.w*kb);
  vec3 r = reflect(-v, n);
  float gz = (1.-uRough)*(1.-uRough);
  float F = uF0 + (1.-uF0)*pow(1.-max(dot(n,v),0.), 5.)*gz*.7;
  vec3 col = uBase*(.6+.4*n.y) + env(r, uRough)*F + env(r, .95)*uBase*.8;
  col *= 1.-kb*(.5-.5*kn)*.5*uKn.w;
  // Grabados rellenos de pintura
  float tv = (vUv.y-uBand.x)/(uBand.y-uBand.x);
  if(tv > 0. && tv < 1. && uBand.z > .5){
    vec4 e = texture2D(uEngr, vec2(mix(1.-vUv.x, vUv.x, uMirror)*uBand.w, mix(tv, 1.-tv, uMirror)));
    col = mix(col, e.rgb*(.86+.2*n.y), e.a);
  }
  gl_FragColor = vec4(col, 1.);
}`;
const FS_IRIS = `precision highp float;
uniform float uAp, uNight; varying vec3 vN, vP, vT; varying vec2 vUv, vL;
${ENV}
void main(){
  float N = 8., a = atan(vL.y, vL.x), r = length(vL);
  float seg = 6.28318/N, la = mod(a+.35, seg)-seg*.5;
  if(r < uAp*cos(seg*.5)/cos(la)) discard;
  vec3 n = normalize(vN), v = normalize(-vP);
  if(!gl_FrontFacing) n = -n;
  // Cada lámina monta sobre la siguiente: un degradado por sector y un filo
  float k = fract((a+.35)/seg + r*.9);
  n = normalize(n + normalize(vT)*(k-.5)*.5);
  vec3 col = vec3(.035) + env(reflect(-v, n), .55)*(.07+.1*k);
  col *= .7+.3*smoothstep(0., .06, k)*smoothstep(1., .9, k);
  gl_FragColor = vec4(col, 1.);
}`;
const FS_GLASS = `precision highp float;
uniform sampler2D uScene, uImg; uniform vec2 uRes, uCtr; uniform vec3 uCoat;
uniform float uPow, uRadPx, uHover, uIA, uNight, uEdgeA, uEdgeB, uT;
varying vec3 vN, vP, vT; varying vec2 vUv, vL;
${ENV}
${GL_COMMON}
vec3 scene(vec2 uv){ return texture2D(uScene, clamp(uv, .002, .998)).rgb; }
vec3 lights(vec3 d){
  float az = atan(d.x, d.z), el = asin(clamp(d.y, -1., 1.));
  return vec3(2.4,2.36,2.25)*band(az, -1.02, -.6, .018)*band(el, .42, .82, .018)
       + vec3(1.5,1.5,1.6)*band(az, 1.0, 1.1, .015)*band(el, -.05, .8, .02)
       + vec3(.7)*smoothstep(1.2, 1.32, el);
}
void main(){
  vec3 n = normalize(vN), v = normalize(-vP);
  bool back = !gl_FrontFacing; if(back) n = -n;
  // Canto esmerilado y ennegrecido
  if(vUv.y > uEdgeA && vUv.y < uEdgeB){
    vec3 r = reflect(-v, n);
    gl_FragColor = vec4(vec3(.03)+env(r, .7)*.07, 1.); return;
  }
  vec2 fuv = gl_FragCoord.xy/uRes;
  float rr = dot(vL, vL);
  // Refracción en pantalla: la lente dobla lo que tiene detrás; el color se separa
  vec2 d = -n.xy*uPow*uRadPx/uRes;
  vec3 through = vec3(scene(fuv+d*1.018).r, scene(fuv+d).g, scene(fuv+d*.982).b);
  // Lo que guarda la lente: la imagen de su sección, abombada
  vec2 q = vL*(1.-.22*(1.-rr));
  vec2 iu = q*.5*vec2(min(1., 1./uIA), min(1., uIA))*.92+vec2(.5,.47);
  vec2 ca = vL*rr*.012;
  vec3 inside = vec3(texture2D(uImg, iu+ca).r, texture2D(uImg, iu).g, texture2D(uImg, iu-ca).b);
  vec3 col = mix(through, inside*1.06, uHover);
  col *= mix(vec3(.985,1.,.99), vec3(1.), uHover);
  // Reflejos del estudio en las dos caras, teñidos por el tratamiento
  float nv = max(dot(n,v),0.), F = min(.04+.96*pow(1.-nv, 5.), .3);
  vec3 r1 = reflect(-v, n), r2 = reflect(-v, normalize(vec3(-n.xy*.55, n.z)));
  vec3 coat = .5+.5*cos(6.28318*(uCoat + nv*1.35 + vec3(0.,.33,.67)));
  // Borde: el cristal oscurece donde la luz ya no sale
  col *= 1.-.66*smoothstep(.84, 1., sqrt(rr));
  // Las ventanas de luz, nítidas y pequeñas, en la cara de delante y (más tenues) en la de atrás
  col += env(r1, .0)*F*.28;
  col += lights(r1)*(F+.07)*mix(vec3(1.), coat, .6);
  col += lights(r2)*.05*mix(vec3(1.), coat.gbr, .8);
  gl_FragColor = vec4(col, 1.);
}`;
const FS_FLAT = `precision highp float; uniform float uA; void main(){ gl_FragColor = vec4(uA); }`;
const FS_BLUR = `precision highp float; varying vec2 vUv; uniform sampler2D uSrc; uniform vec2 uDir;
void main(){ float s = texture2D(uSrc, vUv).r*.227;
  s += (texture2D(uSrc, vUv+uDir*1.385).r+texture2D(uSrc, vUv-uDir*1.385).r)*.316;
  s += (texture2D(uSrc, vUv+uDir*3.231).r+texture2D(uSrc, vUv-uDir*3.231).r)*.0703;
  gl_FragColor = vec4(s); }`;
const FS_BG = `precision highp float; varying vec2 vUv; uniform sampler2D uPage, uShadow; uniform vec2 uOff; uniform float uNight;
void main(){
  vec3 c = texture2D(uPage, vec2(vUv.x, 1.-vUv.y)).rgb;
  float sh = texture2D(uShadow, vUv-uOff).r;
  c *= 1.-sh*mix(.3, .5, uNight);
  gl_FragColor = vec4(c, 1.);
}`;

// ---------- Grabados ----------
function engrave(draw, w = 2048, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.clearRect(0, 0, w, h); x.textBaseline = 'middle'; x.textAlign = 'center';
  draw(x, w, h); return c;
}
const FONT = (px) => `400 ${px}px 'Syne Mono', monospace`;

export function mountObjetivo(root) {
  const narrow0 = isNarrow();
  const GL = [
    { sec: SECTIONS[0], spec: 'L1 · menisco convergente' }, { sec: SECTIONS[1], spec: 'L2 · menisco' },
    { sec: SECTIONS[2], spec: 'L3 · bicóncava' }, { sec: SECTIONS[3], spec: 'L4 · biconvexa' },
  ];
  const { el, canvas, $, $$ } = shell(root, 'objetivo', {
    gesture: 'y',
    kicker: 'Disasterdiego 50 mm 1:1.4 · despiece',
    hint: narrow0 ? 'Desliza para montar y desmontar · toca una lente' : 'Rueda para montar y desmontar · señala una lente para ver lo que guarda · clic para entrar',
    html: `<div class="ob__labs" id="ob-labs">
      ${GL.map((g, i) => `<a class="ob__lab is-sec" data-g="${i}" href="#/${g.sec.id}" data-cursor-ui><i>${g.sec.n}</i><b>${g.sec.label}</b><small>${g.spec}${g.sec.count ? ` · ${pad(g.sec.count)}` : ''}</small></a>`).join('')}
      ${['Anillo frontal · Ø52', 'Anillo de enfoque', 'Diafragma · 8 láminas', 'Bayoneta'].map((t, i) => `<p class="ob__lab is-part" data-p="${i}">${t}</p>`).join('')}
    </div>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat'); return () => {}; }
  gl.getExtension('OES_element_index_uint');
  const Q = quad(gl);
  const PM = prog(gl, VS3, FS_METAL, ['aPos', 'aNor', 'aUv']), PI = prog(gl, VS3, FS_IRIS, ['aPos', 'aNor', 'aUv']), PG = prog(gl, VS3, FS_GLASS, ['aPos', 'aNor', 'aUv']),
    PF = prog(gl, VS3, FS_FLAT, ['aPos', 'aNor', 'aUv']), PB = prog(gl, VS, FS_BG), PBL = prog(gl, VS, FS_BLUR);

  const mesh = g => {
    const b = k => { const o = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, o); gl.bufferData(gl.ARRAY_BUFFER, g[k], gl.STATIC_DRAW); return o; };
    const m = { p: b('pos'), n: b('nor'), u: b('uv'), i: gl.createBuffer(), count: g.idx.length, bands: g.bands };
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.idx, gl.STATIC_DRAW);
    return m;
  };
  const bind = m => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.p); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.n); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.u); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
  };
  const unbind = () => { gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); Q.bind(); };

  // Piezas, de delante (x negativa) a atrás. a: posición montada · b: desmontada
  const g1 = glass(1.55, -5, .3, .76), g2 = glass(.98, -1.45, .3, .6), g3 = glass(-1.15, -1.5, .1, .52), g4 = glass(1.5, 1.05, .36, .58);
  const iris = lathe([[[0, 0, -1, 0], [0, .64, -1, 0]]]);
  const BLACK = [.028, .028, .03], parts = [
    { kind: 'metal', m: mesh(lathe(ring(-.09, .09, .78, 1, .025))), a: -.83, b: -3.25, rad: 1, base: BLACK, f0: .06, rough: .32, engr: 0, band: 0, lab: 0 },
    { kind: 'glass', m: mesh(lathe(g1.path)), a: -.6, b: -2.4, rad: .76, pow: 1.5, coat: .78, g: 0 },
    { kind: 'metal', m: mesh(lathe(ring(-.36, .36, .92, 1.085, .03))), a: -.36, b: -1.42, rad: 1.085, base: BLACK, f0: .05, rough: .42, engr: 1, band: 2, knurl: [2, 2, 120, .6], lab: 1, split: true },
    { kind: 'glass', m: mesh(lathe(g2.path)), a: -.24, b: -.3, rad: .6, pow: 1.9, coat: .3, g: 1 },
    { kind: 'metal', m: mesh(lathe(ring(-.27, .27, .9, 1.0, .025))), a: .31, b: .72, rad: 1, base: BLACK, f0: .06, rough: .3, engr: 2, band: 2 },
    { kind: 'iris', m: mesh(iris), a: .06, b: .72, rad: .64, lab: 2 },
    { kind: 'metal', m: mesh(lathe(ring(-.02, .02, .62, .9, .008))), a: .06, b: .72, rad: .9, base: BLACK, f0: .04, rough: .6 },
    { kind: 'glass', m: mesh(lathe(g3.path)), a: .22, b: 1.66, rad: .52, pow: -.75, coat: .55, g: 2 },
    { kind: 'glass', m: mesh(lathe(g4.path)), a: .5, b: 2.5, rad: .58, pow: 2.1, coat: .05, g: 3 },
    { kind: 'metal', m: mesh(lathe(ring(-.13, .13, .6, .86, .03))), a: .73, b: 3.35, rad: .86, base: [.3, .3, .31], f0: .86, rough: .06, lab: 3 },
  ];
  [g1, g2, g3, g4].forEach((g, i) => { const p = parts.filter(x => x.kind === 'glass')[i]; p.edge = p.m.bands[1]; });

  // Grabados: nombre en el anillo frontal, escala de distancias y de diafragmas
  const engr = [texture(gl, null), texture(gl, null), texture(gl, null)];
  const paint = () => {
    const put = (t, c) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); };
    put(engr[0], engrave((x, w, h) => { x.fillStyle = '#f1f0ea'; x.font = FONT(58); const t = 'DISASTERDIEGO   ·   50mm  1:1.4   ·   Ø52   ·   MADRID   ·   '; const tw = x.measureText(t).width, n = Math.max(1, Math.round(w / tw)); x.save(); x.scale(w / (tw * n), 1); for (let i = 0; i < n; i++) { x.textAlign = 'left'; x.fillText(t, i * tw, h * .52); } x.restore(); }));
    put(engr[1], engrave((x, w, h) => {
      const m = ['∞', '10', '5', '3', '2', '1.5', '1.2', '1', '0.8', '0.7', '0.6', '0.5'], ft = ['∞', '30', '15', '10', '7', '5', '4', '3.3', '2.6', '2.3', '2', '1.7'];
      m.forEach((s, i) => { const px = (i + .5) / m.length * w * .5; x.font = FONT(46); x.fillStyle = '#f1f0ea'; x.fillText(s, px, h * .3); x.fillStyle = 'rgb(255,205,0)'; x.font = FONT(38); x.fillText(ft[i], px, h * .74); });
      x.fillStyle = '#f1f0ea'; x.font = FONT(40); x.fillText('m', w * .53, h * .3); x.fillStyle = 'rgb(255,205,0)'; x.fillText('ft', w * .53, h * .74);
    }, 2048, 160));
    put(engr[2], engrave((x, w, h) => {
      ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16'].forEach((s, i) => { const px = (i + .5) / 8 * w * .36; x.font = FONT(54); x.fillStyle = i ? '#f1f0ea' : 'rgb(255,60,50)'; x.fillText(s, px, h * .5); x.fillRect(px - 1.5, h * .9, 3, h * .1); });
    }));
  };
  paint();
  document.fonts?.load("400 58px 'Syne Mono'").then(() => { if (alive) paint(); }).catch(() => {});

  // Imágenes de las secciones dentro de las lentes
  const imgs = GL.map(() => ({ tex: texture(gl, null), a: 1 }));
  imgs.forEach(t => { gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([210, 208, 200, 255])); });
  let alive = true;
  GL.forEach((g, i) => loadImage(i === 3 ? '../assets/home/top.webp' : g.sec.img).then(im => { if (!alive) return; imgs[i].tex = texture(gl, im, { mips: true }); imgs[i].a = im.naturalWidth / im.naturalHeight; }).catch(() => {}));

  // La página de detrás: papel y el nombre a toda pantalla
  const pageTex = texture(gl, null);
  let sceneT = null, shA = null, shB = null;
  const drawPage = s => {
    const c = document.createElement('canvas'); c.width = s.cw; c.height = s.ch;
    const x = c.getContext('2d'), nt = night();
    x.fillStyle = nt ? '#111110' : '#f3f2ee'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = nt ? '#2c2c2a' : '#d3d1ca';
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    if (s.narrow) { const fs = c.width * .3; x.font = FONT(fs); ['DISAS', 'TERDI', 'EGO'].forEach((t, i) => x.fillText(t, c.width / 2, c.height * .36 + i * fs * .86)); }
    else { const fs = c.width * .163; x.font = FONT(fs); x.fillText('DISASTERDIEGO', c.width / 2, c.height * .5 + fs * .33); }
    gl.bindTexture(gl.TEXTURE_2D, pageTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  };
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => {
    sceneT?.free(); shA?.free(); shB?.free();
    sceneT = target(gl, Math.round(s.cw * .75), Math.round(s.ch * .75), { depth: true });
    shA = target(gl, Math.round(s.cw / 5), Math.round(s.ch / 5)); shB = target(gl, Math.round(s.cw / 5), Math.round(s.ch / 5));
    drawPage(s);
  } });
  document.fonts?.load("400 100px 'Syne Mono'").then(() => { if (alive) { drawPage(st); el.classList.add('is-ready'); } }).catch(() => el.classList.add('is-ready'));
  let wasNight = night();
  const ptr = pointer(el);

  // Scroll: 0 montado, 1 desmontado. Al entrar se desmonta solo
  const SPAN = 900;
  let hov = -1;
  const flow = createFlow(el, { axis: 'y', stiffness: 4.2, step: SPAN, min: 0, max: SPAN, snap: t => (t > SPAN * .5 ? SPAN : 0),
    onTap: e => { if (e.target.closest('a,button')) return; if (hov >= 0) location.hash = `#/${GL[hov].sec.id}`; } });
  const auto = setTimeout(() => { if (flow.target === 0) flow.to(SPAN); }, reduced ? 0 : 700);
  const labs = $$('.ob__lab.is-sec'), plabs = $$('.ob__lab.is-part');
  const hovK = GL.map(() => 0);
  const onOver = e => { const a = e.target.closest?.('.ob__lab.is-sec'); labHov = a ? +a.dataset.g : -1; };
  let labHov = -1;
  el.addEventListener('pointerover', onOver);

  const proj = new Float32Array(16), rot = new Float32Array(9);
  let yaw = 1, pit = .2, ap = .9, cyc = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    if (!sceneT) return;
    if (night() !== wasNight) { wasNight = night(); drawPage(st); }
    const vel = flow.update(dt), ex = clamp(flow.pos / SPAN, 0, 1), e = ex * ex * (3 - 2 * ex);
    const p = ptr.update(dt, 8), has = p.has && p.type === 'mouse' && p.seen > 0;
    const mx = has ? p.x / st.W - .5 : Math.sin(t * .4) * .25, my = has ? p.y / st.H - .5 : Math.cos(t * .33) * .2;
    const narrow = st.narrow, va = st.W / st.H;
    // Cámara: de tres cuartos al estar montado; casi de perfil al desmontar
    yaw = damp(yaw, lerp(.98, .56, e) + mx * .3, 5, dt); pit = damp(pit, lerp(.2, .17, e) + my * .18, 5, dt);
    const fov = 26 * Math.PI / 180, tf = Math.tan(fov / 2);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pit), sx = Math.sin(pit);
    // R = Rx(pit)·Ry(yaw) (y, en móvil, el eje de la lente en vertical)
    let R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
    if (narrow) { const [a0, a1, a2, b0, b1, b2, c0, c1, c2] = R; R = [-b0, -b1, -b2, a0, a1, a2, c0, c1, c2]; }
    rot.set(R);
    const span = lerp(2.5, 7.9, e) * (narrow ? 1 : Math.abs(cy)) + (narrow ? 0 : 2.2 * sy), fitH = narrow ? span * 1.02 : 2.9;
    const dist = Math.max(span / (2 * tf * (narrow ? 1 : va)) * 1.08, fitH / (2 * tf)) / (narrow ? .66 : 1);
    const near = .5, far = 60, f = 1 / tf;
    proj.fill(0); proj[0] = f / va; proj[5] = f; proj[10] = (far + near) / (near - far); proj[11] = -1; proj[14] = 2 * far * near / (near - far);
    ap = damp(ap, lerp(.92, .34, e), 4, dt);
    const shiftOf = q => lerp(q.a, q.b, e) + (narrow ? 0 : lerp(0, .08, e));
    const toScreen = (x, y, z) => { const X = R[0] * x + R[3] * y + R[6] * z, Y = R[1] * x + R[4] * y + R[7] * z, Z = R[2] * x + R[5] * y + R[8] * z - dist; const w = -Z; return [(X * f / va / w * .5 + .5) * st.W, (.5 - Y * f / w * .5) * st.H, f / w * .5 * st.H]; };

    // Señalar una lente (con el ratón, o desde su rótulo)
    let pick = labHov;
    if (pick < 0 && has && e > .4) parts.forEach(q => { if (q.kind !== 'glass') return; const [sx_, sy_, k] = toScreen(shiftOf(q), 0, 0); const rx = q.rad * k * (narrow ? 1 : Math.max(.25, Math.abs(sy))), ry = q.rad * k * (narrow ? Math.max(.25, Math.abs(sx)) + .2 : 1); if (((p.x - sx_) / rx) ** 2 + ((p.y - sy_) / ry) ** 2 < 1) pick = q.g; });
    // Sin ratón, las lentes enseñan su sección por turnos
    if (!has && labHov < 0 && e > .9) { cyc += dt; pick = Math.floor(cyc / 2.4) % 4; }
    if (pick !== hov) { hov = pick; labs.forEach((a, i) => a.classList.toggle('is-on', i === hov)); el.classList.toggle('is-pick', hov >= 0 && has); }
    hovK.forEach((k, i) => { hovK[i] = damp(k, i === hov ? 1 : 0, i === hov ? 7 : 4, dt); });

    const common = (P, q) => {
      const U = P.u;
      gl.uniformMatrix4fv(U.uProj, false, proj); gl.uniformMatrix3fv(U.uRot, false, rot);
      gl.uniform3f(U.uShift, shiftOf(q), 0, 0); gl.uniform1f(U.uDist, dist); gl.uniform1f(U.uRad, q.rad);
      if (U.uNight) gl.uniform1f(U.uNight, wasNight ? 1 : 0);
    };
    const kpx = f / dist * .5 * st.H;
    const drawPart = (q, flat) => {
      bind(q.m);
      if (flat) { gl.useProgram(PF.p); common(PF, q); gl.uniform1f(PF.u.uA, q.kind === 'glass' ? .45 : 1); if (q.kind === 'iris') { gl.drawElements(gl.TRIANGLES, q.m.count, gl.UNSIGNED_SHORT, 0); return; } }
      else if (q.kind === 'metal') {
        const U = PM.u; gl.useProgram(PM.p); common(PM, q);
        gl.uniform3f(U.uBase, ...q.base); gl.uniform1f(U.uF0, q.f0); gl.uniform1f(U.uRough, q.rough);
        const b = q.engr != null ? q.m.bands[q.band] : [0, 0];
        // El anillo de enfoque reparte su exterior: mitad moleteado, mitad escala
        let bx = b[0], by = b[1], kn = [0, 0, 0, 0];
        if (q.split) { const mid = lerp(b[0], b[1], .56); kn = [b[0], mid, q.knurl[2], q.knurl[3] * clamp((TAU * q.rad * kpx * st.dpr / q.knurl[2] - 2.2) / 3, 0, 1)]; bx = lerp(b[0], b[1], .64); by = lerp(b[0], b[1], .96); }
        gl.uniform4f(U.uBand, bx, by, q.engr != null ? 1 : 0, q.engr === 0 ? 1 : q.engr === 1 ? 2 : 2.78);
        gl.uniform4f(U.uKn, ...kn); gl.uniform1f(U.uMirror, q.engr === 0 ? 1 : 0);
        if (q.engr != null) bindTex(gl, 0, engr[q.engr], U.uEngr);
      } else if (q.kind === 'iris') { gl.useProgram(PI.p); common(PI, q); gl.uniform1f(PI.u.uAp, ap); }
      gl.drawElements(gl.TRIANGLES, q.m.count, gl.UNSIGNED_SHORT, 0);
    };
    const opaque = () => parts.forEach(q => { if (q.kind !== 'glass') drawPart(q); });
    const bg = (w, h) => {
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      unbind(); gl.useProgram(PB.p);
      bindTex(gl, 0, pageTex, PB.u.uPage); bindTex(gl, 1, shB.t, PB.u.uShadow);
      gl.uniform2f(PB.u.uOff, .012, -.03); gl.uniform1f(PB.u.uNight, wasNight ? 1 : 0);
      Q.draw();
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    };
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // 1 · Sombra de las piezas sobre la página: siluetas a baja resolución, desenfocadas
    gl.bindFramebuffer(gl.FRAMEBUFFER, shA.f); gl.viewport(0, 0, shA.w, shA.h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    parts.forEach(q => drawPart(q, true));
    gl.disable(gl.BLEND);
    unbind(); gl.useProgram(PBL.p);
    for (let i = 0; i < 2; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shB.f); bindTex(gl, 0, shA.t, PBL.u.uSrc); gl.uniform2f(PBL.u.uDir, 1.6 / shA.w, 0); Q.draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, shA.f); bindTex(gl, 0, shB.t, PBL.u.uSrc); gl.uniform2f(PBL.u.uDir, 0, 1.6 / shA.h); Q.draw();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, shB.f); bindTex(gl, 0, shA.t, PBL.u.uSrc); gl.uniform2f(PBL.u.uDir, 0, 0); Q.draw();
    // 2 · Escena opaca a textura: es lo que refractan las lentes
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneT.f); gl.viewport(0, 0, sceneT.w, sceneT.h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bg(); opaque();
    // 3 · Pantalla: página, piezas y, encima, el cristal de atrás hacia delante
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    bg(); opaque();
    const gs = parts.filter(q => q.kind === 'glass').map(q => ({ q, z: R[2] * shiftOf(q) })).sort((a, b) => a.z - b.z);
    gl.useProgram(PG.p);
    for (const { q } of gs) {
      bind(q.m); common(PG, q);
      const U = PG.u, [sx_, sy_, k] = toScreen(shiftOf(q), 0, 0);
      bindTex(gl, 0, sceneT.t, U.uScene); bindTex(gl, 1, imgs[q.g].tex, U.uImg);
      gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uCtr, sx_ / st.W, 1 - sy_ / st.H);
      gl.uniform1f(U.uPow, lerp(q.pow > 0 ? .28 : -.2, q.pow, e)); gl.uniform1f(U.uRadPx, q.rad * k * st.dpr); gl.uniform1f(U.uHover, hovK[q.g]); gl.uniform1f(U.uIA, imgs[q.g].a);
      gl.uniform3f(U.uCoat, q.coat, q.coat, q.coat); gl.uniform1f(U.uEdgeA, q.edge[0]); gl.uniform1f(U.uEdgeB, q.edge[1]); gl.uniform1f(U.uT, t);
      gl.drawElements(gl.TRIANGLES, q.m.count, gl.UNSIGNED_SHORT, 0);
    }
    unbind();

    // Rótulos del despiece: siguen a su pieza
    const show = clamp((e - .55) / .35, 0, 1);
    parts.forEach(q => {
      const node = q.kind === 'glass' ? labs[q.g] : q.lab != null ? plabs[q.lab] : null;
      if (!node) return;
      const up = q.kind === 'glass';
      const [x, y, k] = toScreen(shiftOf(q), 0, 0), off = (narrow ? 1.12 : 1.16) * k;
      if (narrow) node.style.transform = `translate3d(${(up ? x - off * 1.02 : x + off * 1.02).toFixed(1)}px,${y.toFixed(1)}px,0) translate(${up ? '-100%' : '0'},-50%)`;
      else node.style.transform = `translate3d(${x.toFixed(1)}px,${(up ? y - off : y + off).toFixed(1)}px,0) translate(-50%,${up ? '-100%' : '0'})`;
      node.style.opacity = show.toFixed(3);
      node.style.pointerEvents = show > .6 ? '' : 'none';
    });
    pulse.v = vel; 
  });
  return () => { alive = false; clearTimeout(auto); stop(); st.destroy(); ptr.destroy(); flow.destroy(); el.removeEventListener('pointerover', onOver); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
