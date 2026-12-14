// Doritos × F1 · Crunch & Launch — versión portfolio (Disasterdiego)
// Sin bolsa ni QR: el visitante entra directo. Puede crujir con el micrófono o pulsando
// (pantalla / barra espaciadora). Nada sale del navegador: ni audio ni datos.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const qs = new URLSearchParams(location.search);
const LANG = (qs.get('lang') || '').startsWith('en') ? 'en' : 'es';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D2R = Math.PI / 180;

const TXT = {
  es: {
    introTitle: 'Cruje tus Doritos®<br>hasta la meta', laps: 'vueltas', decibels: 'decibelios',
    introCopy: 'En la siguiente pantalla registras tu crujido. Muerde uno o varios Doritos® a la vez… o, si no tienes a mano, pulsa la pantalla: cada toque es un crujido.',
    modeGroup: 'Cómo crujes', modeTap: 'Pulsando', modeMic: 'Con micrófono', start: 'Arranca el crujido', skip: 'Ir directamente a la meta',
    grid: 'Doritos en parrilla de salida', go: '¡Vamos!', yourLaps: 'tus vueltas',
    hintTap: 'Pulsa la pantalla o la barra espaciadora · <em>cada toque es un crujido</em>', hintTapShort: 'Pulsa la pantalla · <em>cada toque es un crujido</em>',
    hintMic: '¡Haz crujir esos Doritos®! · <em>el micro te escucha</em>', hintLow: '¡Más fuerte!',
    micOff: 'Sin micrófono: crujes pulsando',
    podium: '¡Has llegado al podio!', finish: '¡Has llegado a la meta!', direct: 'Directo a la meta',
    subPodium: 'Tu crujido entra en la clasificación de la promo.', subFinish: 'Así queda la clasificación con tu crujido.', subDirect: 'Esta es la clasificación de la promo. Vuelve a la salida para registrar tu crujido.',
    sDate: 'Fecha del último crujido', sTotal: 'Decibelios de todos tus crujidos', sLast: 'Decibelios del último crujido', sPct: 'Contribución al total de decibelios',
    toPrizes: 'Ver los premios', prizesTitle: 'Premios de la promo', backStart: 'Volver a la línea de salida',
    prev: 'Anterior', next: 'Siguiente', sound: 'Sonido', you: 'Tú'
  },
  en: {
    introTitle: 'Crunch your Doritos®<br>to the finish line', laps: 'laps', decibels: 'decibels',
    introCopy: 'On the next screen you record your crunch. Bite one or several Doritos® at once… or, if you have none at hand, tap the screen: every tap is a crunch.',
    modeGroup: 'How you crunch', modeTap: 'Tapping', modeMic: 'Microphone', start: 'Start the crunch', skip: 'Go straight to the finish',
    grid: 'Doritos on the starting grid', go: 'Go!', yourLaps: 'your laps',
    hintTap: 'Tap the screen or press space · <em>every tap is a crunch</em>', hintTapShort: 'Tap the screen · <em>every tap is a crunch</em>',
    hintMic: 'Crunch those Doritos®! · <em>the mic is listening</em>', hintLow: 'Louder!',
    micOff: 'No microphone: tap to crunch',
    podium: 'You made the podium!', finish: 'You crossed the finish line!', direct: 'Straight to the finish',
    subPodium: 'Your crunch enters the promo leaderboard.', subFinish: 'This is the leaderboard with your crunch.', subDirect: 'This is the promo leaderboard. Go back to the start to record your crunch.',
    sDate: 'Date of last crunch', sTotal: 'Decibels from all your crunches', sLast: 'Decibels of last crunch', sPct: 'Share of total decibels',
    toPrizes: 'See the prizes', prizesTitle: 'Promo prizes', backStart: 'Back to the starting line',
    prev: 'Previous', next: 'Next', sound: 'Sound', you: 'You'
  }
}[LANG];
document.documentElement.lang = LANG;
$$('[data-i]').forEach(el => { const t = TXT[el.dataset.i]; if (t === undefined) return; if (t.includes('<br>')) el.innerHTML = t; else el.textContent = t; });
$$('[data-i-aria]').forEach(el => el.setAttribute('aria-label', TXT[el.dataset.iAria]));

// Clasificación real de la promo (doritosf1.com, 14/12/2026) y contador global
const LIVE = [['861', 2337], ['852', 2021], ['334', 1909], ['941', 1792], ['498', 1664]];
const GLOBAL_DB = 900000;
const PRIZES = [
  { id: 'sudadera', es: ['Sudadera', 'Formula 1'], en: ['Hoodie', 'Formula 1'] },
  { id: 'gorra', es: ['Gorra', 'Formula 1'], en: ['Cap', 'Formula 1'] },
  { id: 'entrada_mad', es: ['Entrada', 'GP de Madrid'], en: ['Ticket', 'Madrid GP'] },
  { id: 'camiseta', es: ['Camiseta', 'Formula 1'], en: ['T-shirt', 'Formula 1'] },
  { id: 'tarjetas', es: ['Tarjetas', '500 · 1.000 · 5.000 €'], en: ['Cards', '€500 · €1,000 · €5,000'] },
  { id: 'entrada_bcn', es: ['Entrada', 'GP de Barcelona'], en: ['Ticket', 'Barcelona GP'] },
  { id: 'polo', es: ['Polo', 'Formula 1'], en: ['Polo shirt', 'Formula 1'] },
  { id: 'lanyard2', es: ['Lanyard', 'Formula 1'], en: ['Lanyard', 'Formula 1'] },
  { id: 'lanyard1', es: ['Lanyard', 'Paddock'], en: ['Lanyard', 'Paddock'] }
];
const PRIZE_DIR = '../../assets/doritos/09_premios/';
const fmt = (n, d = 0) => { const [i, f] = Math.abs(n).toFixed(d).split('.'); const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, LANG === 'es' ? '.' : ','); return (n < 0 ? '-' : '') + g + (f ? (LANG === 'es' ? ',' : '.') + f : ''); };

// ---------------------------------------------------------------- tween / reloj
const E = {
  lin: t => t, outCubic: t => 1 - (1 - t) ** 3, inCubic: t => t * t * t, inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  outExpo: t => t === 1 ? 1 : 1 - 2 ** (-10 * t), outQuint: t => 1 - (1 - t) ** 5, inOutQuart: t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2,
  outBack: t => { const c = 1.6; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }
};
let clock = 0;
const tweens = new Set();
// un tween nuevo sobre la misma propiedad sustituye al anterior (evita que dos animaciones se peleen)
function tween(o, to, dur, ease = E.outCubic, delay = 0) {
  for (const tw of tweens) if (tw.o === o) { for (const k in to) delete tw.to[k]; if (!Object.keys(tw.to).length) { tweens.delete(tw); tw.res(); } }
  return new Promise(res => tweens.add({ o, to: { ...to }, dur: Math.max(dur, 1e-4), delay, t0: clock, ease, res, from: null }));
}
const wait = s => tween({ v: 0 }, { v: 1 }, s, E.lin);
function stepTweens() {
  for (const tw of tweens) {
    const t = (clock - tw.t0 - tw.delay) / tw.dur; if (t < 0) continue;
    if (!tw.from) { tw.from = {}; for (const k in tw.to) tw.from[k] = tw.o[k]; }
    const k = Math.min(1, t), e = tw.ease(k);
    for (const p in tw.to) tw.o[p] = tw.from[p] + (tw.to[p] - tw.from[p]) * e;
    if (k >= 1) { tweens.delete(tw); tw.res(); }
  }
}
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- render
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#050302');
const FOV = 34, TAN = Math.tan(FOV / 2 * D2R);
const camera = new THREE.PerspectiveCamera(FOV, 1, .05, 80);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), .7, .32, .34);
composer.addPass(bloom); composer.addPass(new OutputPass());
scene.add(new THREE.AmbientLight('#ffffff', .25));
const key = new THREE.DirectionalLight('#ffb48a', 1.2); key.position.set(-2, 3, 3); scene.add(key);

const O = new THREE.Color(1, .17, .045);          // neón naranja de la promo (#FF703B) en lineal
const hdr = (k, c = O) => { const m = Math.min(k, 1.32); return new THREE.Color(c.r * m, c.g * m, c.b * m); };
const VS = `varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const U = { uTime: { value: 0 } };
const add = (o = {}) => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });

// ---------------------------------------------------------------- túnel de rejilla
let tunnel;
function buildTunnel() {
  const g = new THREE.CylinderGeometry(6, 6, 46, 120, 1, true);
  tunnel = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uOff: { value: 0 }, uAmt: { value: 1 }, uCol: { value: hdr(.42) } },
    vertexShader: VS, side: THREE.BackSide, depthWrite: false,
    fragmentShader: `uniform float uOff,uAmt,uTime; uniform vec3 uCol; varying vec2 vUv;
    float grid(float x){ float w=fwidth(x); return 1.-smoothstep(0.,w*1.4,abs(fract(x-.5)-.5)); }
    void main(){
      float u=vUv.x*44., v=vUv.y*30.+uOff;
      float g=max(grid(u),grid(v)*.8);
      float near=smoothstep(.45,.9,vUv.y)*(1.-smoothstep(.9,.975,vUv.y));
      float db=min(vUv.x,1.-vUv.x);
      float floorK=1.-smoothstep(.08,.4,db)*.7;
      float pulse=.85+.15*sin(v*.6-uTime*3.);
      vec3 c=uCol*g*near*floorK*uAmt*pulse;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` }));
  tunnel.rotation.x = Math.PI / 2; tunnel.position.set(0, 1.2, -15);
  scene.add(tunnel);
}

// ---------------------------------------------------------------- circuito holográfico
const circuit = new THREE.Group(); let curve, arrow, circuitTilt;
function beamMat(op = .3) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uOp: { value: op }, uCol: { value: hdr(1.6) } }, vertexShader: VS, ...add({ side: THREE.DoubleSide }),
    fragmentShader: `uniform float uTime,uOp; uniform vec3 uCol; varying vec2 vUv;
    void main(){ float a=pow(max(0.,1.-vUv.y),1.6); float s=.75+.25*sin(vUv.y*120.-uTime*6.); float e=.6+.4*sin(vUv.x*6.2831*14.);
      gl_FragColor=vec4(uCol*a*s*e*uOp,1.);
      #include <colorspace_fragment>
    }` });
}
function projector(r) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, .06, 64), new THREE.MeshStandardMaterial({ color: '#1a0c07', metalness: .8, roughness: .35 }));
  const top = new THREE.Mesh(new THREE.CircleGeometry(r * .82, 64), new THREE.MeshBasicMaterial(add({ color: hdr(.75) })));
  top.rotation.x = -Math.PI / 2; top.position.y = .032;
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, .006, 8, 96), new THREE.MeshBasicMaterial(add({ color: hdr(3) })));
  ring1.rotation.x = Math.PI / 2; ring1.position.y = .035;
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(r * 1.4, .003, 8, 96, Math.PI * 1.5), new THREE.MeshBasicMaterial(add({ color: hdr(1.6) })));
  ring2.rotation.x = Math.PI / 2; ring2.userData.spin = .4;
  const ring3 = ring2.clone(); ring3.scale.setScalar(1.25); ring3.userData.spin = -.25;
  g.add(base, top, ring1, ring2, ring3);
  return g;
}
async function buildCircuit() {
  const pts = await (await fetch('a/circuit.json')).json();
  const S = 2.1;
  curve = new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 2 === 0).map(([x, y]) => new THREE.Vector3(x * S, 0, y * S)), true, 'centripetal');
  circuitTilt = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 700, .013, 8, true), new THREE.MeshBasicMaterial(add({ color: hdr(2.1) })));
  circuitTilt.add(tube);
  // pista como cinta translúcida
  const N = 700, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPointAt(t % 1), d = curve.getTangentAt(t % 1), n = new THREE.Vector3(-d.z, 0, d.x).normalize().multiplyScalar(.045);
    pos.push(p.x + n.x, 0, p.z + n.z, p.x - n.x, 0, p.z - n.z);
    if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setIndex(idx);
  circuitTilt.add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial(add({ color: hdr(.5), side: THREE.DoubleSide }))));
  // capas apiladas: profundidad de holograma
  const lp = curve.getSpacedPoints(400);
  for (let i = 1; i <= 7; i++) {
    const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(lp), new THREE.LineBasicMaterial(add({ color: hdr(1.2), opacity: .55 - i * .065 })));
    l.position.y = -i * .045; circuitTilt.add(l);
  }
  arrow = new THREE.Mesh(new THREE.ConeGeometry(.042, .12, 3), new THREE.MeshBasicMaterial(add({ color: new THREE.Color(1.3, 1.1, 1) })));
  circuitTilt.add(arrow);
  const startLine = new THREE.Mesh(new THREE.BoxGeometry(.012, .01, .12), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const p0 = curve.getPointAt(0), t0 = curve.getTangentAt(0); startLine.position.copy(p0); startLine.rotation.y = Math.atan2(t0.x, t0.z); circuitTilt.add(startLine);
  circuitTilt.rotation.x = .62;
  circuitTilt.position.y = .38;
  const proj = projector(.32); proj.position.y = -.62;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, .26, .95, 64, 1, true), beamMat(.2)); beam.position.y = -.14;
  circuit.add(circuitTilt, beam, proj);
  circuit.userData = { vis: 0, rot: 0 };
  scene.add(circuit);
}

// ---------------------------------------------------------------- semáforo
const gantry = new THREE.Group(); const lamps = [];
const LAMP_OFF = new THREE.Color(.09, .006, .004), LAMP_ON = new THREE.Color(1.35, .0, .0);
function buildGantry(tex) {
  const dark = new THREE.MeshStandardMaterial({ color: '#050101', metalness: .3, roughness: .7, envMapIntensity: 0 });
  const edge = new THREE.LineBasicMaterial(add({ color: hdr(1.3) }));
  const withEdges = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edge)); return m; };
  const panel = withEdges(new RoundedBoxGeometry(1.9, .5, .1, 3, .03), dark); panel.position.y = .55;
  const pbez = new THREE.Mesh(bezel(1.9, .5, .012), new THREE.MeshBasicMaterial(add({ color: hdr(1.25) }))); pbez.position.set(0, .55, .053);
  const grill = new THREE.Mesh(new THREE.PlaneGeometry(1.84, .44), new THREE.MeshBasicMaterial(add({ map: gridTex(), color: hdr(.6) }))); grill.position.set(0, .55, .051);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2 / 3.02), new THREE.MeshBasicMaterial({ map: tex, transparent: true, color: new THREE.Color(.55, .55, .55) }));
  logo.position.set(0, .55, .052);
  const beam = withEdges(new THREE.BoxGeometry(2.3, .07, .08), dark); beam.position.y = .24;
  gantry.add(panel, pbez, grill, logo, beam);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * .36;
    const box = withEdges(new RoundedBoxGeometry(.28, .6, .22, 3, .025), dark); box.position.set(x, -.12, 0); gantry.add(box);
    const bez = new THREE.Mesh(bezel(.28, .6, .012), new THREE.MeshBasicMaterial(add({ color: hdr(1.25) }))); bez.position.set(x, -.12, .112); gantry.add(bez);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(.03, .1, .03), dark); strut.position.set(x, .17, 0); gantry.add(strut);
    for (const y of [.11, -.11]) {
      const lens = new THREE.Mesh(new THREE.CircleGeometry(.08, 40), new THREE.MeshBasicMaterial({ map: lensTex(), color: LAMP_OFF.clone() }));
      lens.position.set(x, -.12 + y, .111); gantry.add(lens);
      const rim = new THREE.Mesh(new THREE.RingGeometry(.084, .096, 40), new THREE.MeshBasicMaterial(add({ color: hdr(1.2) })));
      rim.position.set(x, -.12 + y, .112); gantry.add(rim);
      lamps.push({ lens, i });
    }
  }
  gantry.userData = { vis: 0 };
  scene.add(gantry);
}
function bezel(w, h, t) {
  const r = .02, sh = new THREE.Shape(), hole = new THREE.Path();
  const rr = (p, x, y, w, h, r) => { p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.quadraticCurveTo(x + w, y, x + w, y + r); p.lineTo(x + w, y + h - r); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h); p.lineTo(x + r, y + h); p.quadraticCurveTo(x, y + h, x, y + h - r); p.lineTo(x, y + r); p.quadraticCurveTo(x, y, x + r, y); };
  rr(sh, -w / 2, -h / 2, w, h, r); rr(hole, -w / 2 + t, -h / 2 + t, w - 2 * t, h - 2 * t, r * .6); sh.holes.push(hole);
  return new THREE.ShapeGeometry(sh, 6);
}
function gridTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1;
  for (let x = 0; x <= 512; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
  for (let y = 0; y <= 128; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  return new THREE.CanvasTexture(c);
}
let _lens;
function lensTex() {
  if (_lens) return _lens;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 58, 4, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#e6e6e6'); r.addColorStop(.8, '#9a9a9a'); r.addColorStop(1, '#5a5a5a');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(0,0,0,.28)'; for (let i = 1; i < 6; i++) { g.lineWidth = 2; g.beginPath(); g.arc(64, 64, i * 11, 0, Math.PI * 2); g.stroke(); }
  for (let x = 0; x < 128; x += 9) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, 0, 2, 128); }
  return (_lens = new THREE.CanvasTexture(c));
}
function setLights(n) { lamps.forEach(l => l.lens.material.color.copy(l.i < n ? LAMP_ON : LAMP_OFF)); }

// ---------------------------------------------------------------- tacómetro, espectro y Dorito
const gauge = new THREE.Group(); let dial, needle, gaugeR = .82;
const spectrum = { mesh: null, n: 40, v: new Float32Array(40), t: new Float32Array(40) };
function textTex(txt, size = 96, font = 'DWB') {
  const c = document.createElement('canvas'); const g = c.getContext('2d'); g.font = `400 ${size}px ${font}`;
  const w = Math.ceil(g.measureText(txt).width) + 16; c.width = w; c.height = size * 1.3;
  g.font = `400 ${size}px ${font}`; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(txt, 8, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData = { w, h: c.height }; return t;
}
function buildGauge() {
  const R = gaugeR;
  dial = new THREE.Mesh(new THREE.RingGeometry(R * .78, R, 200, 1), new THREE.ShaderMaterial({
    uniforms: { uVal: { value: 0 }, uTime: U.uTime, uCol: { value: hdr(1.3) }, uRed: { value: new THREE.Color(1.3, .0, .0) }, uOp: { value: 1 } }, vertexShader: VS, ...add(),
    fragmentShader: `uniform float uVal,uTime,uOp; uniform vec3 uCol,uRed; varying vec3 vP;
    void main(){
      float a=atan(vP.y,vP.x); float t=radians(225.)-a; if(t<0.) t+=6.28318;
      float v=t/radians(270.)*16.; if(v>16.) discard; // 16 tramos de 10 dB
      float r=length(vP.xy)/${R.toFixed(3)};
      float maj=1.-smoothstep(.0,.045,abs(fract(v+.5)-.5));
      float mnr=(1.-smoothstep(.0,.06,abs(fract(v*2.+.5)-.5)))*step(r,.86);
      float tick=max(maj*step(r,.93),mnr*.6)*step(.8,r);
      float fill=step(v,uVal)*smoothstep(.88,.9,r);
      vec3 col=mix(uCol,uRed,smoothstep(10.,15.,v));
      float track=smoothstep(.88,.9,r)*.12;
      vec3 c=col*(tick*1.1+fill*(.9+.3*sin(v*3.-uTime*8.))+track);
      gl_FragColor=vec4(c*uOp,1.);
      #include <colorspace_fragment>
    }` }));
  gauge.add(dial);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(R * 1.04, .006, 8, 160, Math.PI * 1.5), new THREE.MeshBasicMaterial(add({ color: hdr(2) })));
  arc.rotation.z = -Math.PI / 4; gauge.add(arc);
  const arc2 = new THREE.Mesh(new THREE.TorusGeometry(R * 1.12, .003, 8, 160, Math.PI * 1.5), new THREE.MeshBasicMaterial(add({ color: hdr(.8) })));
  arc2.rotation.z = -Math.PI / 4; gauge.add(arc2);
  for (let v = 0; v <= 16; v += 2) {
    const t = textTex(String(v * 10), 120, 'DWB'), h = .075, w = h * t.userData.w / t.userData.h;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(add({ map: t, color: new THREE.Color(.62, .58, .55) })));
    const a = (225 - v / 16 * 270) * D2R; m.position.set(Math.cos(a) * R * .6, Math.sin(a) * R * .6, .01); gauge.add(m);
  }
  const shape = new THREE.Shape(); shape.moveTo(-.022, 0); shape.lineTo(-.006, R * .9); shape.lineTo(.006, R * .9); shape.lineTo(.022, 0); shape.lineTo(0, -.08); shape.closePath();
  needle = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, .22, .06), transparent: true }));
  needle.position.z = .02; gauge.add(needle);
  const hub = new THREE.Mesh(new THREE.CircleGeometry(.07, 40), new THREE.MeshStandardMaterial({ color: '#1c0d07', metalness: .9, roughness: .3 })); hub.position.z = .03; gauge.add(hub);
  const hubRing = new THREE.Mesh(new THREE.RingGeometry(.07, .082, 40), new THREE.MeshBasicMaterial(add({ color: hdr(3) }))); hubRing.position.z = .031; gauge.add(hubRing);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(R * 1.3, 64), new THREE.ShaderMaterial({ uniforms: { uOp: { value: 1 } }, vertexShader: VS, ...add(), fragmentShader: `uniform float uOp; varying vec2 vUv; void main(){ float r=length(vUv-.5)*2.; float q=max(0.,1.-r); gl_FragColor=vec4(vec3(.07,.008,.002)*q*q*uOp,1.);
    #include <colorspace_fragment>
  }` }));
  glow.position.z = -.05; gauge.add(glow);
  // espectro
  const sm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(add({ color: hdr(1.3) })), spectrum.n);
  spectrum.mesh = sm; gauge.add(sm);
  gauge.userData = { vis: 0, val: 0, target: 0 };
  scene.add(gauge);
}
const dmat = new THREE.Matrix4(), dq = new THREE.Quaternion(), dv = new THREE.Vector3(), ds = new THREE.Vector3();
function updateSpectrum(dt, audio) {
  const n = spectrum.n, R = gaugeR;
  for (let i = 0; i < n; i++) {
    const c = Math.abs(i - (n - 1) / 2) / (n / 2);
    let target = audio ? audio[i] : spectrum.t[i];
    spectrum.v[i] = lerp(spectrum.v[i], target, 1 - Math.exp(-dt * 18));
    spectrum.t[i] *= Math.exp(-dt * 5);
    const h = .02 + spectrum.v[i] * .36 * (1 - c * .6) + .008 * (1 + Math.sin(clock * 4 + i * .7));
    dv.set((i - (n - 1) / 2) * (R * 2.3 / n), -R * 1.3, 0); ds.set(R * 2.3 / n * .62, h, .01);
    dmat.compose(dv, dq, ds); spectrum.mesh.setMatrixAt(i, dmat);
  }
  spectrum.mesh.instanceMatrix.needsUpdate = true;
}

const dorito = new THREE.Group(); let chip, chipOutline, shards;
function buildDorito() {
  // triángulo de puntas redondeadas, ligeramente curvado: rejilla de puntos + malla + contorno
  const S = .9, rr = .12, N = 22;
  const A = [0, S * .577], B = [-S / 2, -S * .289], C = [S / 2, -S * .289];
  const pts = [], cols = [];
  const inside = (x, y) => {
    // distancia al triángulo redondeado (inset rr y radio rr)
    const k = 1 - rr * 3.46 / S, ax = A[0] * k, ay = A[1] * k, bx = B[0] * k, by = B[1] * k, cx = C[0] * k, cy = C[1] * k;
    const ed = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l; return (x - x1) * nx + (y - y1) * ny; };
    const d = Math.max(ed(ax, ay, bx, by), ed(bx, by, cx, cy), ed(cx, cy, ax, ay));
    return d < rr;
  };
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N - i; j++) {
    const a = i / N, b = j / N, c = 1 - a - b;
    const x = A[0] * a + B[0] * b + C[0] * c, y = A[1] * a + B[1] * b + C[1] * c;
    if (!inside(x, y)) continue;
    const r2 = (x * x + y * y) / (S * S * .33);
    pts.push(x, y, .07 * (1 - r2) + (Math.random() - .5) * .012);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 32; const dc = dot.getContext('2d'); const gr = dc.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); dc.fillStyle = gr; dc.fillRect(0, 0, 32, 32);
  chip = new THREE.Points(g, new THREE.PointsMaterial(add({ map: new THREE.CanvasTexture(dot), size: .03, color: hdr(2.4) })));
  // malla: vecinos cercanos
  const P = pts, seg = [];
  for (let i = 0; i < P.length; i += 3) for (let j = i + 3; j < P.length; j += 3) {
    const d = Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1]); if (d < S / N * 1.15) seg.push(P[i], P[i + 1], P[i + 2], P[j], P[j + 1], P[j + 2]);
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  const mesh = new THREE.LineSegments(mg, new THREE.LineBasicMaterial(add({ color: hdr(.55) })));
  // contorno redondeado
  const k = 1 - rr * 3.46 / S, V = [A, B, C].map(([x, y]) => [x * k, y * k]), out = [];
  for (let v = 0; v < 3; v++) {
    const [x, y] = V[v], [px, py] = V[(v + 2) % 3], [nx, ny] = V[(v + 1) % 3];
    const a0 = Math.atan2(y - py, x - px) - Math.PI / 2, a1 = Math.atan2(ny - y, nx - x) - Math.PI / 2;
    let da = a1 - a0; while (da < 0) da += Math.PI * 2;
    for (let s = 0; s <= 10; s++) { const a = a0 + da * s / 10; out.push(new THREE.Vector3(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 0)); }
  }
  chipOutline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(out), new THREE.LineBasicMaterial(add({ color: hdr(3.4) })));
  dorito.add(chip, mesh, chipOutline);
  // migas
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([0, .03, 0, -.026, -.015, 0, .026, -.015, 0], 3));
  shards = new THREE.InstancedMesh(tri, new THREE.MeshBasicMaterial(add({ color: hdr(2.6), side: THREE.DoubleSide })), 160);
  shards.userData.p = Array.from({ length: 160 }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 1 }));
  shards.userData.next = 0;
  dorito.add(shards);
  dorito.userData = { vis: 0, pulse: 0 };
  scene.add(dorito);
}
function burst(k) {
  const list = shards.userData.p, n = Math.round(6 + k * 18);
  for (let i = 0; i < n; i++) {
    const s = list[shards.userData.next++ % list.length];
    const a = Math.random() * Math.PI * 2, r = Math.random() * .3;
    s.life = 1; s.p.set(Math.cos(a) * r, Math.sin(a) * r * .8, .05);
    s.v.set(Math.cos(a) * (.6 + Math.random() * 1.6 * k), Math.sin(a) * (.4 + Math.random() * 1.4 * k) + .4, (Math.random() - .2) * 1.4);
    s.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); s.w.set((Math.random() - .5) * 12, (Math.random() - .5) * 12, (Math.random() - .5) * 12);
    s.s = .5 + Math.random() * 1.1;
  }
}
function updateShards(dt) {
  const list = shards.userData.p;
  list.forEach((s, i) => {
    if (s.life > 0) { s.life -= dt * .9; s.v.y -= dt * 1.6; s.v.multiplyScalar(1 - dt * .8); s.p.addScaledVector(s.v, dt); s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; s.r.z += s.w.z * dt; }
    const sc = Math.max(0, s.life) * s.s;
    dq.setFromEuler(s.r); ds.setScalar(sc + 1e-5); dmat.compose(s.p, dq, ds); shards.setMatrixAt(i, dmat);
  });
  shards.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- pedestal del premio
const podium = new THREE.Group(); let prizePlane, prizeVideo;
function buildPodium() {
  const proj = projector(.36); proj.position.y = -.78;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9, .28, 1.05, 64, 1, true), beamMat(.22)); beam.position.y = -.24;
  prizeVideo = document.createElement('video'); prizeVideo.muted = true; prizeVideo.loop = true; prizeVideo.playsInline = true; prizeVideo.crossOrigin = 'anonymous'; prizeVideo.preload = 'none';
  const vt = new THREE.VideoTexture(prizeVideo); vt.colorSpace = THREE.SRGBColorSpace;
  prizePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial(add({ map: vt, color: new THREE.Color(.6, .6, .6) })));
  prizePlane.position.y = .3;
  podium.add(proj, beam, prizePlane);
  podium.userData = { vis: 0 };
  scene.add(podium);
}

// ---------------------------------------------------------------- disposición
let D = 5, VW = 1, VH = 1, portrait = false;
const POS = {};
function layout() {
  VW = innerWidth; VH = innerHeight; const a = VW / VH; portrait = a < .8;
  const bw = portrait ? 2.3 : 5.3, bh = portrait ? 4.3 : 2.95;
  D = Math.max(bh / (2 * TAN), bw / (2 * TAN * a));
  camera.aspect = a; camera.position.set(0, 0, D); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  renderer.setSize(VW, VH, false); composer.setSize(VW, VH);
  Object.assign(POS, portrait ? {
    circuit: [0, -.1, 0, .66], gantry: [0, .25, 0, .78], gauge: [0, .08, 0, .8], dorito: [0, 1.0, -.2, .34], doritoRes: [0, .02, -2, 1], podium: [0, .22, 0, .92]
  } : {
    circuit: [0, -.16, 0, .9], gantry: [0, .08, 0, .78], gauge: [0, .16, 0, .92], dorito: [-1.75, .05, -.25, 1], doritoRes: [0, .1, -2.4, 1.4], podium: [-.95, -.2, 0, .9]
  });
}
const proj = new THREE.Vector3();
function toScreen(x, y, z) { proj.set(x, y, z).project(camera); return [(proj.x * .5 + .5) * VW, (-proj.y * .5 + .5) * VH]; }

// ---------------------------------------------------------------- estado y pantallas
const st = { v: 'boot', mode: 'tap', total: 0, last: 0, max: 0, count: 0, lapsDb: 0, laps: 0, busy: false, racing: false, prize: 0, streak: 0, lastTap: 0, shake: 0, speed: .4 };
const views = Object.fromEntries($$('.v').map(s => [s.dataset.v, s]));
function show(v) { st.v = v; app.dataset.v = v; for (const k in views) views[k].classList.toggle('on', k === v); }
const say = t => { $('#sr').textContent = t; };
function flash(a = .8, d = .6) { const f = $('#flash'); f.style.transition = 'none'; f.style.opacity = a; requestAnimationFrame(() => { f.style.transition = `opacity ${d}s cubic-bezier(.2,.7,.3,1)`; f.style.opacity = 0; }); }
function vis(g, v, d = .7, e = E.outCubic, delay = 0) { return tween(g.userData, { vis: v }, d, e, delay); }

// ---------------------------------------------------------------- sonido (archivos de la promo + crujido sintetizado)
const audio = (() => {
  let on = false, ctx = null, els = {};
  const files = { motor: 'a/sfx/motor.mp3', semaforo: 'a/sfx/semaforo.mp3', f1: 'a/sfx/f1.mp3', radio: 'a/sfx/radio.mp3' };
  const el = k => { if (!els[k]) { const a = new Audio(files[k]); a.preload = 'auto'; els[k] = a; } return els[k]; };
  return {
    get on() { return on; },
    toggle() { on = !on; if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); if (!on) Object.values(els).forEach(a => a.pause()); else if (st.v === 'intro') this.play('motor', .25, true); return on; },
    play(k, vol = .6, loop = false) { if (!on) return; const a = el(k); a.loop = loop; a.volume = vol; a.currentTime = 0; a.play().catch(() => { }); },
    stop(k) { if (els[k]) els[k].pause(); },
    crunch(k) {
      if (!on || !ctx) return; const t = ctx.currentTime, d = .09 + k * .06, len = Math.ceil(ctx.sampleRate * d), b = ctx.createBuffer(1, len, ctx.sampleRate), c = b.getChannelData(0);
      for (let i = 0; i < len; i++) c[i] = (Math.random() * 2 - 1) * (Math.random() < .35 ? 1 : .25) * (1 - i / len) ** 2;
      const s = ctx.createBufferSource(); s.buffer = b; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1400 + Math.random() * 1200;
      const g = ctx.createGain(); g.gain.value = .25 + k * .3; s.connect(f).connect(g).connect(ctx.destination); s.start(t);
    }
  };
})();
$('#sound').addEventListener('click', e => e.currentTarget.setAttribute('aria-pressed', audio.toggle()));

// ---------------------------------------------------------------- micrófono (solo en este navegador)
let mic = null;
async function startMic() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
    const an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0;
    ctx.createMediaStreamSource(stream).connect(an);
    return { ctx, an, stream, td: new Float32Array(an.fftSize), fq: new Uint8Array(an.frequencyBinCount), avg: .02, last: 0, bands: new Float32Array(64) };
  } catch (e) { return null; }
}
function stopMic() { if (!mic) return; mic.stream.getTracks().forEach(t => t.stop()); mic.ctx.close(); mic = null; }
function micStep() {
  const m = mic; m.an.getFloatTimeDomainData(m.td); m.an.getByteFrequencyData(m.fq);
  let e = 0; for (let i = 0; i < m.td.length; i++) e += m.td[i] * m.td[i];
  const rms = Math.sqrt(e / m.td.length);
  const hz = m.ctx.sampleRate / m.an.fftSize, lo = Math.round(1800 / hz), hi = Math.round(9000 / hz);
  let hf = 0; for (let i = lo; i < hi; i++) hf += m.fq[i]; hf /= (hi - lo) * 255;
  for (let i = 0; i < spectrum.n; i++) { const b = Math.round(3 + Math.abs(i - spectrum.n / 2) * 9); m.bands[i] = m.fq[b] / 255; }
  const now = clock;
  if (hf > m.avg * 1.9 && hf > .1 && now - m.last > .09) { m.last = now; crunch(clamp(52 + (hf - m.avg) * 190 + rms * 140, 40, 140)); }
  m.avg = m.avg * .96 + hf * .04;
  return m.bands;
}

// ---------------------------------------------------------------- crujido
function crunch(db) {
  if (!st.racing) return;
  st.last = db; st.max = Math.max(st.max, db); st.total += db; st.count++;
  const k = clamp((db - 50) / 90, 0, 1);
  gauge.userData.target = db / 10;
  for (let i = 0; i < spectrum.n; i++) spectrum.t[i] = Math.max(spectrum.t[i], (.35 + k * .65) * (.4 + Math.random() * .6) * (1 - Math.abs(i - (spectrum.n - 1) / 2) / (spectrum.n * .62)));
  burst(k);
  dorito.userData.pulse = 1;
  st.shake = Math.max(st.shake, .4 + k * .6);
  st.speed = Math.min(4.5, st.speed + .5 + k);
  st.lapsDb += db;
  while (st.lapsDb >= 180) { st.lapsDb -= 180; st.laps++; const l = $('#laps'); l.textContent = st.laps; l.classList.remove('bump'); void l.offsetWidth; l.classList.add('bump'); }
  $('#db').textContent = db.toFixed(1);
  $('#hint').innerHTML = st.mode === 'mic' && db < 70 ? TXT.hintLow : (st.mode === 'mic' ? TXT.hintMic : tapHint());
  audio.crunch(k);
  renderBoard($('#liveBoard'), true);
}
const tapHint = () => (portrait || matchMedia('(pointer: coarse)').matches) ? TXT.hintTapShort : TXT.hintTap;
function tapCrunch() {
  if (!st.racing || st.mode !== 'tap') return;
  const now = clock, dt = now - st.lastTap; st.lastTap = now;
  st.streak = dt < .22 ? Math.min(st.streak + 1, 12) : Math.max(0, st.streak - 2);
  crunch(clamp(68 + Math.random() * 16 + st.streak * 4.2, 40, 138));
}
$('#tap').addEventListener('pointerdown', e => { e.preventDefault(); tapCrunch(); });
addEventListener('keydown', e => {
  if (st.v === 'race' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); if (!e.repeat) tapCrunch(); }
  if (st.v === 'prizes') { if (e.key === 'ArrowLeft') prizeStep(-1); if (e.key === 'ArrowRight') prizeStep(1); }
});

// ---------------------------------------------------------------- clasificación
function ranking() {
  const rows = LIVE.map(([n, db]) => ({ n, db, me: false }));
  if (st.total > 0) rows.push({ n: TXT.you, db: Math.round(st.total), me: true }); // mismo entero que el bloque de datos
  rows.sort((a, b) => b.db - a.db);
  return rows;
}
function renderBoard(ol, live = false) {
  const rows = ranking(), meIdx = rows.findIndex(r => r.me);
  const n = portrait && !live ? 4 : 5;
  let list = rows.slice(0, n);
  if (meIdx >= n) list = [...rows.slice(0, n - 1), rows[meIdx]];
  ol.innerHTML = list.map((r, k) => { const pos = rows.indexOf(r) + 1; const gap = k && pos - (rows.indexOf(list[k - 1]) + 1) > 1 ? '<li class="gap" aria-hidden="true">···</li>' : ''; return `${gap}<li class="${r.me ? 'me' : ''}"><span>${pos}º</span><span>${r.me ? r.n : 'Nº ' + r.n}</span><i>${fmt(r.db)}</i><small>DB</small></li>`; }).join('');
  return meIdx;
}

// ---------------------------------------------------------------- flujo
let miniLen = 1;
async function toIntro() {
  st.busy = true;
  show('intro');
  vis(circuit, 1, 1.2, E.outQuint); vis(gauge, 0, .4); vis(dorito, 0, .4); vis(podium, 0, .4); vis(gantry, 0, .4);
  stopPrize();
  tween(st, { speed: .4 }, 1);
  audio.play('motor', .25, true);
  await wait(.6); st.busy = false;
}
async function start() {
  if (st.busy || st.v !== 'intro') return; st.busy = true;
  Object.assign(st, { total: 0, last: 0, max: 0, count: 0, lapsDb: 0, laps: 0, streak: 0 });
  $('#laps').textContent = '0'; $('#db').textContent = '0.0';
  if (st.mode === 'mic') {
    mic = await startMic();
    if (!mic) { st.mode = 'tap'; setModeUI(); say(TXT.micOff); }
  }
  audio.stop('motor');
  // semáforo
  show('lights'); delete app.dataset.go;
  vis(circuit, 0, .6, E.inCubic);
  setLights(0);
  gantry.userData.drop = 1.6; tween(gantry.userData, { drop: 0 }, 1, E.outBack);
  await vis(gantry, 1, .6);
  audio.play('semaforo', .7);
  const num = $('#num');
  for (let i = 1; i <= 5; i++) {
    setLights(i); num.textContent = 6 - i; num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
    st.shake = .15; await wait(i === 5 ? 1.3 : 1);
  }
  setLights(0); app.dataset.go = ''; num.textContent = TXT.go; num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
  flash(.85, .7); st.shake = 1; st.speed = 4;
  audio.play('f1', .6);
  await race();
}
async function race() {
  show('race');
  $('#hint').innerHTML = st.mode === 'mic' ? TXT.hintMic : tapHint();
  renderBoard($('#liveBoard'), true);
  tween(gantry.userData, { drop: 2.2 }, .6, E.inCubic); vis(gantry, 0, .5);
  vis(gauge, 1, .9, E.outBack); vis(dorito, 1, 1, E.outQuint, .1);
  st.racing = true; st.busy = false;
  const T = { t: 1 }; const bar = $('#timer');
  const tick = () => { bar.style.setProperty('--t', T.t); if (st.racing) requestAnimationFrame(tick); };
  tick();
  await tween(T, { t: 0 }, 10, E.lin);
  st.racing = false; bar.style.setProperty('--t', 0);
  stopMic();
  flash(.7, .8);
  audio.play('radio', .7);
  await results();
}
async function results(direct = false) {
  st.busy = true;
  const meIdx = renderBoard($('#board'));
  const me = $('#board li.me'); if (me) me.classList.add('in');
  const pos = meIdx + 1;
  $('#resTitle').textContent = direct || !st.total ? TXT.direct : pos <= 3 ? TXT.podium : TXT.finish;
  $('#resSub').textContent = direct || !st.total ? TXT.subDirect : pos <= 3 ? TXT.subPodium : TXT.subFinish;
  const d = new Date(); $('#sDate').textContent = st.total ? `${d.getDate()}/${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}` : '—';
  $('#sLast').textContent = st.total ? `${st.last.toFixed(1)} DB` : '—';
  show('results');
  vis(gauge, 0, .5, E.inCubic);
  vis(dorito, 0, .5);
  vis(podium, 0, .3);
  const cnt = { v: 0 };
  const pct = st.total / (GLOBAL_DB + st.total) * 100;
  const upd = () => { $('#sTotal').textContent = fmt(Math.round(cnt.v)); const meI = $('#board li.me i'); if (meI) meI.textContent = fmt(Math.round(cnt.v)); $('#sPct').innerHTML = `${fmt(pct * cnt.v / Math.max(st.total, 1), 3)}<small>%</small>`; if (cnt.v < Math.round(st.total)) requestAnimationFrame(upd); };
  if (!st.total) { $('#sTotal').textContent = '0'; $('#sPct').innerHTML = '0<small>%</small>'; }
  else { const T0 = Math.round(st.total); tween(cnt, { v: T0 }, 1.6, E.outExpo, .3).then(() => { $('#sTotal').textContent = fmt(T0); const meI = $('#board li.me i'); if (meI) meI.textContent = fmt(T0); $('#sPct').innerHTML = `${fmt(pct, 3)}<small>%</small>`; }); upd(); }
  say($('#resTitle').textContent);
  await wait(.6); st.busy = false;
}
function setPrize() {
  const p = PRIZES[st.prize], [a, b] = p[LANG];
  $('#pName').textContent = a; $('#pSub').textContent = b; $('#pIdx').textContent = `${st.prize + 1} / ${PRIZES.length}`;
  prizeVideo.src = PRIZE_DIR + p.id + '.mp4'; prizeVideo.currentTime = .4; prizeVideo.play().catch(() => { });
  say(`${a} · ${b}`);
}
function stopPrize() { prizeVideo.pause(); }
async function toPrizes() {
  if (st.busy) return; st.busy = true;
  show('prizes');
  dorito.userData.res = 0; vis(dorito, 0, .5);
  st.prize = Math.floor(Math.random() * 4);
  setPrize();
  podium.userData.spin = 0; vis(podium, 1, 1, E.outQuint);
  flash(.35, .6);
  await wait(.6); st.busy = false;
}
let switching = false;
async function prizeStep(d) {
  if (switching || st.v !== 'prizes') return; switching = true;
  await tween(prizePlane.scale, { x: .01 }, .18, E.inCubic);
  st.prize = (st.prize + d + PRIZES.length) % PRIZES.length; setPrize();
  await tween(prizePlane.scale, { x: 1 }, .35, E.outBack);
  switching = false;
}
async function backToStart() {
  if (st.busy) return;
  dorito.userData.res = 0;
  await toIntro();
}
function setModeUI() { $$('.mode button').forEach(b => b.setAttribute('aria-checked', b.dataset.mode === st.mode)); }
$$('.mode button').forEach(b => b.addEventListener('click', () => { st.mode = b.dataset.mode; setModeUI(); }));
if (!navigator.mediaDevices?.getUserMedia) $('[data-mode=mic]').remove();
$('#bStart').addEventListener('click', start);
$('#bSkip').addEventListener('click', async () => { if (st.busy || st.v !== 'intro') return; Object.assign(st, { total: 0, last: 0, count: 0 }); vis(circuit, 0, .5); await results(true); });
$('#bPrizes').addEventListener('click', toPrizes);
$('#pPrev').addEventListener('click', () => prizeStep(-1));
$('#pNext').addEventListener('click', () => prizeStep(1));
$('#bBack').addEventListener('click', backToStart);

// puntero
const ptr = { x: 0, y: 0, tx: 0, ty: 0, in: false };
addEventListener('pointermove', e => { ptr.tx = e.clientX / VW * 2 - 1; ptr.ty = -(e.clientY / VH) * 2 + 1; ptr.in = true; });
addEventListener('mouseout', e => { if (!e.relatedTarget) ptr.in = false; });
let drag = null;
canvas.addEventListener('pointerdown', e => { if (st.v === 'intro') drag = { x: e.clientX, r: circuit.userData.rot }; });
addEventListener('pointerup', () => { drag = null; });
addEventListener('pointermove', e => { if (drag) circuit.userData.rot = drag.r + (e.clientX - drag.x) / VW * 4; });

// ---------------------------------------------------------------- bucle
function place(g, key, extraY = 0) { const [x, y, z, s] = POS[key]; g.position.set(x, y + extraY, z); return s; }
function fade(g, k) {
  g.visible = k > .004;
  g.traverse(o => {
    const m = o.material; if (!m) return;
    if (m.userData.op === undefined) m.userData.op = m.uniforms?.uOp ? m.uniforms.uOp.value : m.opacity;
    if (m.uniforms?.uOp) m.uniforms.uOp.value = m.userData.op * k; else { m.transparent = true; m.opacity = m.userData.op * k; }
  });
}
function frame(dt, draw = true) {
  clock += dt; U.uTime.value = clock; stepTweens();
  if (!ptr.in || REDUCED) { ptr.tx = REDUCED ? 0 : Math.sin(clock * .4) * .3; ptr.ty = REDUCED ? 0 : Math.sin(clock * .3) * .2; }
  ptr.x = lerp(ptr.x, ptr.tx, 1 - Math.exp(-dt * 4)); ptr.y = lerp(ptr.y, ptr.ty, 1 - Math.exp(-dt * 4));
  // cámara: temblor y deriva
  st.shake = Math.max(0, st.shake - dt * 2.4);
  const sh = REDUCED ? 0 : st.shake * .02;
  camera.position.set(ptr.x * .12 + (Math.random() - .5) * sh, ptr.y * .08 + (Math.random() - .5) * sh, D);
  camera.lookAt(0, 0, 0);
  // túnel
  st.speed = lerp(st.speed, st.racing ? 1.2 : .4, 1 - Math.exp(-dt * 1.2));
  tunnel.material.uniforms.uOff.value += dt * st.speed * 2.2;
  // circuito
  { const u = circuit.userData, k = u.vis, s = place(circuit, 'circuit', (1 - k) * -.3);
    circuit.scale.setScalar(s * (.85 + .15 * k)); fade(circuit, k);
    if (!drag) u.rot += dt * .12; circuitTilt.rotation.y = u.rot + ptr.x * .25; circuitTilt.rotation.x = .62 - ptr.y * .12;
    const t = (clock * .06) % 1, p = curve.getPointAt(t), tg = curve.getTangentAt(t);
    arrow.position.copy(p).y += .02; arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg);
    circuit.children[2].children.forEach(c => { if (c.userData.spin) c.rotation.z += dt * c.userData.spin; });
  }
  // semáforo
  { const u = gantry.userData, s = place(gantry, 'gantry', u.drop || 0); gantry.scale.setScalar(s); fade(gantry, u.vis); gantry.rotation.y = ptr.x * .18; gantry.rotation.x = -ptr.y * .08; }
  // tacómetro
  { const u = gauge.userData, s = place(gauge, 'gauge'); gauge.scale.setScalar(s * (.9 + .1 * u.vis)); fade(gauge, u.vis);
    u.target = Math.max(0, u.target - dt * 4.5);
    u.val = lerp(u.val, u.target, 1 - Math.exp(-dt * (u.target > u.val ? 22 : 6)));
    dial.material.uniforms.uVal.value = u.val;
    needle.rotation.z = (225 - u.val / 16 * 270 - 90) * D2R;
    gauge.rotation.y = ptr.x * .22; gauge.rotation.x = -ptr.y * .14;
    updateSpectrum(dt, mic && st.racing ? micStep() : null);
    if (u.vis > .01 && st.v === 'race') {
      const [x, y] = toScreen(gauge.position.x, gauge.position.y - gaugeR * .86 * s, 0);
      app.style.setProperty('--rx', x.toFixed(1) + 'px'); app.style.setProperty('--ry', y.toFixed(1) + 'px');
    }
  }
  // Dorito
  { const u = dorito.userData, key = u.res ? 'doritoRes' : 'dorito', [x, y, z, s] = POS[key];
    dorito.position.lerp(dv.set(x, y, z), 1 - Math.exp(-dt * 3));
    u.pulse = Math.max(0, u.pulse - dt * 3);
    dorito.scale.setScalar(s * (.8 + .2 * u.vis) * (1 + u.pulse * .12));
    fade(dorito, u.vis);
    dorito.rotation.y = Math.sin(clock * .5) * .5 + ptr.x * .4; dorito.rotation.x = -.15 - ptr.y * .2; dorito.rotation.z = Math.sin(clock * .3) * .05;
    chipOutline.material.color.copy(hdr(1)).multiplyScalar(1 + u.pulse * .9);
    updateShards(dt);
  }
  // premio
  { const u = podium.userData, s = place(podium, 'podium', (1 - u.vis) * -.4); podium.scale.setScalar(s); fade(podium, u.vis);
    prizePlane.lookAt(camera.position); podium.children[0].children.forEach(c => { if (c.userData.spin) c.rotation.z += dt * c.userData.spin; });
    prizePlane.position.y = .3 + Math.sin(clock * 1.2) * .02; }
  // mini circuito
  if (st.v === 'race') {
    const car = $('#miniCar'), path = $('#miniPath'), p = path.getPointAtLength(((st.laps + st.lapsDb / 180) % 1) * miniLen);
    car.setAttribute('cx', p.x); car.setAttribute('cy', p.y);
  }
  if (draw) composer.render();
}

let running = !qs.has('test'), last = performance.now(), visible = true;
if (qs.has('test')) window.__adv = async (sec, fps = 30) => { const n = Math.max(1, Math.round(sec * fps)); for (let i = 0; i < n; i++) { frame(1 / fps, i === n - 1); await new Promise(r => setTimeout(r, 0)); } };
if (qs.has('test')) { window.__st = st; window.__crunch = db => crunch(db); }
new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!running || !visible || document.hidden) return; frame(dt); }

async function boot() {
  const tl = new THREE.TextureLoader();
  const [logoTex] = await Promise.all([
    new Promise(r => tl.load('a/logos_f1_doritos.webp', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; r(t); })),
    document.fonts.load('400 40px DWB'), document.fonts.load('400 40px DWBI'), document.fonts.load('400 40px DB'), document.fonts.load('400 40px DT')
  ]);
  $('#bootBar').style.setProperty('--p', .6);
  layout();
  buildTunnel(); await buildCircuit(); buildGantry(logoTex); buildGauge(); buildDorito(); buildPodium();
  // mini circuito en SVG con los mismos puntos
  const pts = curve.getSpacedPoints(240).map(p => [p.x / 2.1, p.z / 2.1]);
  const d = 'M' + pts.map(p => p.map(v => v.toFixed(4)).join(' ')).join('L') + 'Z';
  $('#miniPath').setAttribute('d', d); miniLen = $('#miniPath').getTotalLength();
  addEventListener('resize', layout);
  frame(.016);
  requestAnimationFrame(loop);
  app.dataset.v = 'intro';
  await toIntro();
  const j = qs.get('s');
  if (j === 'race') { st.mode = 'tap'; start(); }
  if (j === 'results') { st.racing = true; [96, 104, 112, 88, 120, 131, 99].forEach(v => crunch(v)); st.total = 2100; st.racing = false; results(); }
  if (j === 'prizes') { await results(true); toPrizes(); }
}
boot().catch(err => { console.error(err); $('#boot span').textContent = 'WEBGL NO DISPONIBLE'; });
