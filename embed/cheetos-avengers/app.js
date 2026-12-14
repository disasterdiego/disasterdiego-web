// Cheetos × Avengers: Doomsday · ¿Héroe o villano? — versión portfolio (Disasterdiego)
// La pantalla del iFrame es un objeto 3D hecho con sus propias capas (fondo, arco, holograma,
// cabecera). La interfaz HTML vive en el mismo espacio 3D y se inclina con ellas.
// Sin bolsa: el visitante elige una de las bolsas reales en un carrusel 3D. La cámara es opcional.
// No se guarda ni se envía nada: el wallpaper se compone en el navegador.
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
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const qs = new URLSearchParams(location.search);
const LANG = (qs.get('lang') || '').startsWith('en') ? 'en' : 'es';
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- textos
const TXT = {
  es: {
    welcomeLead: 'Elige tu bolsa, póntela en la cara y descubre si eres héroe o villano',
    welcomeCta: '¿Héroe o villano?', welcomeDirect: 'Descubrir premio directamente',
    pickTitle: 'Elige tu bolsa', pickCta: 'Escanear', faceDemo: 'Cara de ejemplo', faceCam: 'Usar mi cámara', faceGroup: 'Cara para el escáner',
    download: 'Descargar wallpaper', toPrize: 'Descubre tu premio', again: 'Probar con otra bolsa',
    prizeKicker: 'Premio de la promo', home: 'Volver al inicio', prev: 'Anterior', next: 'Siguiente', sound: 'Sonido',
    hudSub: 'Escáner de bando', scanning: 'Escaneando', fit: 'Encaja tu cara en la abertura', hold: 'No te muevas',
    bag: 'Coloca la bolsa', camOff: 'Sin cámara: escaneamos la cara de ejemplo', villano: 'Villano', heroe: 'Héroe',
    villanoA: 'Villana', pack: 'BOLSA', s1: '01 · Encuadre', s2: '02 · Bolsa', s3: '03 · Barrido', s4: '04 · Láser', s5: '05 · Bando', steps: ['Inicio', 'Bolsa', 'Escáner', 'Bando', 'Wallpaper', 'Premio'],
    yourSide: 'Tu bando', of: 'de', downloaded: 'Wallpaper descargado', date: '18 de diciembre en cines'
  },
  en: {
    welcomeLead: 'Pick your pack, hold it to your face and find out: hero or villain?',
    welcomeCta: 'Hero or villain?', welcomeDirect: 'Discover your prize directly',
    pickTitle: 'Pick your pack', pickCta: 'Scan', faceDemo: 'Sample face', faceCam: 'Use my camera', faceGroup: 'Face for the scanner',
    download: 'Download wallpaper', toPrize: 'Discover your prize', again: 'Try another pack',
    prizeKicker: 'Promo prize', home: 'Back to start', prev: 'Previous', next: 'Next', sound: 'Sound',
    hudSub: 'Side scanner', scanning: 'Scanning', fit: 'Fit your face inside the opening', hold: 'Hold still',
    bag: 'Place the pack', camOff: 'No camera: scanning the sample face', villano: 'Villain', heroe: 'Hero',
    villanoA: 'Villain', pack: 'PACK', s1: '01 · Frame', s2: '02 · Pack', s3: '03 · Sweep', s4: '04 · Laser', s5: '05 · Side', steps: ['Start', 'Pack', 'Scanner', 'Side', 'Wallpaper', 'Prize'],
    yourSide: 'Your side', of: 'of', downloaded: 'Wallpaper downloaded', date: 'December 18 in cinemas'
  }
}[LANG];
document.documentElement.lang = LANG;
$$('[data-i]').forEach(el => { el.textContent = TXT[el.dataset.i] ?? el.textContent; });
$$('[data-i-aria]').forEach(el => el.setAttribute('aria-label', TXT[el.dataset.iAria]));

// Bolsas reales del mercado español. "cara" = franja de la media cara impresa (catálogo de la promo).
const BAGS = [
  { id: 'doom-toffee', name: 'Doctor Muerte', en: 'Doctor Doom', side: 'villano', flavor: 'Salted Toffee', bg: 'green', cara: [.25, .68] },
  { id: 'antman', name: 'Ant-Man', side: 'heroe', flavor: 'Sticks', bg: 'red', cara: [.14, .76] },
  { id: 'mistica', name: 'Mística', en: 'Mystique', side: 'villano', fem: true, flavor: 'Rizos', bg: 'deepblue', cara: [.29, .72] },
  { id: 'antorcha', name: 'Antorcha Humana', en: 'Human Torch', side: 'heroe', flavor: 'Pelotazos', bg: 'orange', cara: [.30, .68] },
  { id: 'doom-pink', name: 'Doctor Muerte', en: 'Doctor Doom', side: 'villano', flavor: 'Pink Lemonade', bg: 'green', cara: [.25, .68] },
  { id: 'lacosa', name: 'La Cosa', en: 'The Thing', side: 'heroe', flavor: 'Pandilla Fantasmas', bg: 'beige', cara: [.20, .77] }
];
const PRIZES = [
  { id: 'disney', es: ['Estancia en Disneyland® Paris', 'Experiencia en el Marvel Avengers Campus'], en: ['Stay at Disneyland® Paris', 'Experience at Marvel Avengers Campus'] },
  { id: 'hammer', es: ['Martillo de Thor', 'Coleccionable de Hasbro'], en: ["Thor's Hammer", 'Hasbro collectible'] },
  { id: 'mask', es: ['Máscara del Doctor Muerte', 'Coleccionable de Hasbro'], en: ['Doctor Doom Mask', 'Hasbro collectible'] }
];
const SIDES = {
  neutral: { hue: 84 * D2R, col: new THREE.Color('#2b9bff') },
  villano: { hue: 0, col: new THREE.Color('#20d352') },
  heroe: { hue: -123 * D2R, col: new THREE.Color('#ff3b36') }
};
const bagName = b => (LANG === 'en' && b.en) || b.name;
const sideWord = b => b.side === 'heroe' ? TXT.heroe : (b.fem ? TXT.villanoA : TXT.villano);

// ---------------------------------------------------------------- tiempo y tweens (se pausan con el render)
const E = {
  lin: t => t, outCubic: t => 1 - (1 - t) ** 3, inCubic: t => t * t * t,
  inOutCubic: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  outExpo: t => t === 1 ? 1 : 1 - 2 ** (-10 * t), outQuint: t => 1 - (1 - t) ** 5,
  inOutQuart: t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2,
  outBack: t => { const c = 1.45; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; }
};
let clock = 0; // segundos de escena
const tweens = new Set();
// un tween nuevo sobre la misma propiedad sustituye al anterior (evita que dos animaciones se peleen)
function tween(o, to, dur, ease = E.outCubic, delay = 0) {
  for (const tw of tweens) if (tw.o === o) { for (const k in to) delete tw.to[k]; if (!Object.keys(tw.to).length) { tweens.delete(tw); tw.res(); } }
  return new Promise(res => tweens.add({ o, to: { ...to }, dur: Math.max(dur, 1e-4), delay, t0: clock, ease, res, from: null }));
}
const wait = s => tween({ v: 0 }, { v: 1 }, s, E.lin);
function stepTweens() {
  for (const tw of tweens) {
    const t = (clock - tw.t0 - tw.delay) / tw.dur;
    if (t < 0) continue;
    if (!tw.from) { tw.from = {}; for (const k in tw.to) tw.from[k] = tw.o[k]; }
    const k = Math.min(1, t), e = tw.ease(k);
    for (const p in tw.to) tw.o[p] = tw.from[p] + (tw.to[p] - tw.from[p]) * e;
    if (k >= 1) { tweens.delete(tw); tw.res(); }
  }
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- render
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#030504');
const FOV = 30, TAN = Math.tan(FOV / 2 * D2R);
const camera = new THREE.PerspectiveCamera(FOV, 1, .05, 60);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;

const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, stencilBuffer: true, depthBuffer: true, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), .65, .55, 1.25);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const key = new THREE.DirectionalLight('#ffffff', .5); key.position.set(-3.6, 1.6, 1.4); scene.add(key);
const rim = new THREE.DirectionalLight('#2b9bff', 1.5); rim.position.set(2, .5, -2); scene.add(rim);
scene.add(new THREE.AmbientLight('#ffffff', .34));
// luz de la fase desde abajo: tiñe la bolsa cuando está sobre la cara
const fill = new THREE.DirectionalLight('#2b9bff', .55); fill.position.set(0, -2, 2.5); scene.add(fill);

// ---------------------------------------------------------------- shaders
const U = { uHue: { value: SIDES.neutral.hue }, uTime: { value: 0 }, uDim: { value: 1 } };
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const HUE = `vec3 hueRot(vec3 c,float a){ const vec3 k=vec3(.57735); float ca=cos(a); return c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.-ca); }`;
const FS_NEON = `
uniform sampler2D map; uniform float uHue,uOpacity,uGlow,uTime,uFlick,uHueMix,uBright,uDim,uRadial; uniform vec4 uKeep; varying vec2 vUv;
${HUE}
void main(){
  vec4 t=texture2D(map,vUv);
  float mx=max(t.r,max(t.g,t.b)), mn=min(t.r,min(t.g,t.b));
  float sat=(mx-mn)/(mx+1e-4);
  // solo el verde del sistema cambia de bando: los logos (naranja, blanco) se quedan como son
  vec3 q=t.rgb; float hh;
  if(mx==q.r) hh=mod((q.g-q.b)/(mx-mn+1e-4),6.); else if(mx==q.g) hh=(q.b-q.r)/(mx-mn+1e-4)+2.; else hh=(q.r-q.g)/(mx-mn+1e-4)+4.;
  hh/=6.;
  float gw=1.-smoothstep(.10,.17,abs(hh-.38));
  float keep=1.-step(uKeep.x,vUv.x)*step(vUv.x,uKeep.z)*step(uKeep.y,vUv.y)*step(vUv.y,uKeep.w)*smoothstep(.08,.2,mx);
  keep*=mix(1.,smoothstep(.5,.66,length(vUv-.5)*2.),uRadial);
  float act=step(.01,abs(uHue));
  float nw=smoothstep(.40,.62,sat)*smoothstep(.05,.22,mx)*gw*uHueMix*keep;
  float mw=smoothstep(.04,.16,sat)*gw*uHueMix*keep*act*(1.-nw);
  float lu=dot(t.rgb,vec3(.299,.587,.114));
  vec3 c=mix(t.rgb,max(hueRot(t.rgb,uHue),0.),nw);
  c=mix(c,vec3(lu),mw);
  float neon=smoothstep(.45,.95,sat)*smoothstep(.18,.7,mx)*mix(.25,1.,gw);
  float fl=1.+uFlick*(.07*sin(uTime*23.)+.05*sin(uTime*7.3+1.7)+.04*sin(uTime*51.));
  c*=uBright*uDim*(1.+uGlow*neon*fl);
  gl_FragColor=vec4(c,t.a*uOpacity);
  #include <colorspace_fragment>
}`;
// foto: recorte/espejo de UV, grade hacia el color del bando
const FS_PHOTO = `
uniform sampler2D map; uniform float uOpacity,uDim,uGrade,uBright,uMirror,uScan,uTime; uniform vec2 uRep,uOff; uniform vec3 uTint; varying vec2 vUv;
void main(){
  vec2 uv=vUv; if(uMirror>.5) uv.x=1.-uv.x; uv=uv*uRep+uOff;
  vec4 t=texture2D(map,uv);
  float l=dot(t.rgb,vec3(.299,.587,.114));
  vec3 g=mix(t.rgb, mix(vec3(l)*.55, uTint*l*1.4+vec3(l*l)*.4, .75), uGrade);
  float sl=1.-uScan*.18*step(.5,fract(gl_FragCoord.y*.5));
  gl_FragColor=vec4(g*uBright*uDim*sl,t.a*uOpacity);
  #include <colorspace_fragment>
}`;
const FS_HOLO = `
uniform sampler2D map; uniform float uOpacity,uTime,uHue,uDim,uSweep; varying vec2 vUv;
${HUE}
void main(){
  vec4 t=texture2D(map,vUv);
  vec3 c=max(hueRot(t.rgb,uHue),0.);
  float bd=(vUv.y-uSweep)*14.; float band=exp(-bd*bd);
  float lines=.82+.18*sin(vUv.y*620.+uTime*8.);
  float fl=.9+.1*sin(uTime*31.)*sin(uTime*13.);
  gl_FragColor=vec4(c*(lines*fl*1.25+band*2.2)*uDim,t.a*uOpacity*(.75+band*.25));
  #include <colorspace_fragment>
}`;
const FS_LASER = `
uniform float uOpacity,uTime; uniform vec3 uCol; varying vec2 vUv;
void main(){
  float y=(vUv.y-.5)*2.;
  float x=abs(vUv.x-.5)*2.;
  float core=exp(-y*y*1400.), glow=exp(-y*y*28.)*.55, wide=exp(-y*y*4.)*.12;
  float ends=smoothstep(1.,.55,x);
  float flick=.92+.08*sin(uTime*60.+vUv.x*40.);
  vec3 c=uCol*(glow+wide)*2.6+mix(uCol,vec3(1.),.55)*core*2.2;
  gl_FragColor=vec4(c*ends*flick*uOpacity,1.);
  #include <colorspace_fragment>
}`;
const FS_CARD = `
uniform sampler2D map; uniform float uOpacity,uTime,uTilt; uniform vec3 uCol; uniform vec2 uSize; varying vec2 vUv;
float rbox(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){
  vec4 t=texture2D(map,vUv);
  vec2 p=(vUv-.5)*uSize;
  float d=rbox(p,uSize*.5,.022);
  float a=1.-smoothstep(-.002,.002,d);
  float rimL=smoothstep(-.012,0.,d)*a;
  float s=dot(vUv,normalize(vec2(1.,1.6)));
  float bd=(fract(s*.9-uTilt*.35-uTime*.05)-.5)*7.; float band=exp(-bd*bd);
  vec3 iri=.5+.5*cos(6.2831*(s*1.3+uTilt*.5+vec3(0.,.33,.67)));
  vec3 c=t.rgb+band*.035*iri+rimL*uCol*1.6;
  gl_FragColor=vec4(c,a*uOpacity);
  #include <colorspace_fragment>
}`;
const FS_TINT = `
uniform sampler2D map; uniform float uOpacity,uTime,uFlip; uniform vec3 uCol; varying vec2 vUv;
void main(){
  vec2 uv=vUv; if(uFlip>.5) uv.x=1.-uv.x;
  vec4 t=texture2D(map,uv); float l=max(t.r,max(t.g,t.b));
  float fl=step(.35,fract(sin(floor(uTime*14.+uFlip*7.)*43.1)*917.3));
  vec3 c=uCol*l*2.2+vec3(1.)*pow(l,4.)*1.4;
  gl_FragColor=vec4(c*uOpacity*(.45+.55*fl),1.);
  #include <colorspace_fragment>
}`;
const FS_BACK = `
uniform vec3 uCol; uniform float uTime,uAmt; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 p=vUv-.5; p.x*=1.6;
  float r=length(p);
  float g=exp(-r*r*7.)*uAmt + exp(-r*r*1.6)*uAmt*.25;
  float n=(h(vUv*900.+fract(uTime))-.5)*.006;
  gl_FragColor=vec4(uCol*g+n,1.);
  #include <colorspace_fragment>
}`;

function neonMat(map, o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uHue: U.uHue, uTime: U.uTime, uDim: U.uDim, uOpacity: { value: o.opacity ?? 1 }, uGlow: { value: o.glow ?? .7 }, uFlick: { value: o.flick ?? 1 }, uHueMix: { value: o.hueMix ?? 1 }, uBright: { value: o.bright ?? 1 }, uRadial: { value: o.radial ?? 0 }, uKeep: { value: new THREE.Vector4(...(o.keep || [-1, -1, -1, -1])) } },
    vertexShader: VS, fragmentShader: FS_NEON, transparent: true, depthWrite: false, depthTest: o.depthTest ?? true, blending: o.blending ?? THREE.NormalBlending
  });
  if (o.mask) maskify(m);
  return m;
}
function tintMat(map, mask = false, flip = 0) {
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, uOpacity: { value: 0 }, uTime: U.uTime, uFlip: { value: flip }, uCol: { value: SIDES.neutral.col.clone() } }, vertexShader: VS, fragmentShader: FS_TINT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  if (mask) maskify(m);
  tinted.push(m);
  return m;
}
const tinted = [];
function photoMat(map, o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uTime: U.uTime, uDim: U.uDim, uOpacity: { value: o.opacity ?? 1 }, uGrade: { value: 0 }, uBright: { value: o.bright ?? 1 }, uMirror: { value: 0 }, uScan: { value: 0 }, uRep: { value: new THREE.Vector2(1, 1) }, uOff: { value: new THREE.Vector2(0, 0) }, uTint: { value: SIDES.neutral.col.clone() } },
    vertexShader: VS, fragmentShader: FS_PHOTO, transparent: true, depthWrite: false, blending: o.blending ?? THREE.NormalBlending
  });
  if (o.mask) maskify(m);
  return m;
}
function maskify(m) {
  m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.EqualStencilFunc;
  m.stencilFail = m.stencilZFail = m.stencilZPass = THREE.KeepStencilOp;
}

// ---------------------------------------------------------------- carga
const manager = new THREE.LoadingManager();
manager.onProgress = (_, n, total) => $('#bootBar').style.setProperty('--p', n / total);
const tl = new THREE.TextureLoader(manager);
const T = {};
const load = (k, url, srgb = true) => new Promise((res, rej) => tl.load(url, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; T[k] = t; res(t); }, undefined, rej));
const imgs = {};
const loadImg = (k, url) => new Promise(res => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(imgs[k] = i); i.onerror = () => res(null); i.src = url; });

// ---------------------------------------------------------------- estado
const st = {
  state: 'boot', side: 'neutral', bag: 0, face: 'demo', prize: 0,
  explode: 1.6, spin: -.55, devZ: 0, devY: 0, shakeX: 0, shakeY: 0, tiltX: 0, tiltY: 0,
  carouselOn: 0, carRot: 0, carTarget: 0, drag: null, busy: false, capture: null, wallpaper: null
};
const ptr = { x: 0, y: 0, tx: 0, ty: 0, inside: false };

// ---------------------------------------------------------------- dispositivo (capas)
const DW = 1.08, DH = 1.752;
const px = (u, v) => [(u - 540) / 1000, (876 - v) / 1000];
const device = new THREE.Group(); scene.add(device);
const layers = [];
function layer(mesh, x, y, z, order) {
  mesh.userData = { x, y, z, s: 1 }; mesh.renderOrder = order; device.add(mesh); layers.push(mesh); return mesh;
}
const L = {};
let D = 4, ppu = 100, VW = 1, VH = 1, portrait = false;

function buildDevice() {
  // canto del dispositivo: le da grosor al inclinarlo
  const slab = new THREE.Mesh(new RoundedBoxGeometry(DW * .985, DH * .99, .03, 4, .03), new THREE.MeshStandardMaterial({ color: '#0b0f0d', metalness: .8, roughness: .45, envMapIntensity: .6 }));
  layer(slab, 0, 0, -.085, -20);
  // máscara del arco (stencil)
  const arch = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), new THREE.MeshBasicMaterial({ alphaMap: T.arch, alphaTest: .5, colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
  L.arch = layer(arch, 0, 0, 0, -10);
  L.fondo = layer(new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), neonMat(T.fondo, { glow: .3, flick: .3 })), 0, 0, -.06, 0);
  // dentro del arco
  L.charBg = layer(new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.92), photoMat(T['bg-green'], { mask: true, opacity: 0, bright: .55 })), 0, -.05, -.054, 1);
  L.rayos = layer(new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), tintMat(T.rayos, true)), 0, 0, -.052, 2);
  const [fx, fy] = px(524, 795.5);
  L.face = layer(new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.755), photoMat(T.face, { mask: true, opacity: 0 })), fx, fy, -.05, 3);
  L.cut = layer(new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.755), photoMat(T.cut, { mask: true, opacity: 0 })), fx, fy, -.049, 4);
  const [cx, cy] = px(554, 1065.5);
  L.cam = layer(new THREE.Mesh(new THREE.PlaneGeometry(.81, 1.371), photoMat(T.face, { mask: true, opacity: 0 })), cx, cy, -.05, 3);
  const [hx, hy] = px(554, 420 + 612.5);
  L.holo = layer(new THREE.Mesh(new THREE.PlaneGeometry(.789, 1.225), new THREE.ShaderMaterial({ uniforms: { map: { value: T.holo }, uOpacity: { value: 0 }, uTime: U.uTime, uHue: U.uHue, uDim: U.uDim, uSweep: { value: -1 } }, vertexShader: VS, fragmentShader: FS_HOLO, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), hx, hy, -.042, 5);
  maskify(L.holo.material);
  // velo para leer los textos sobre el arco
  L.veil = layer(new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), new THREE.MeshBasicMaterial({ map: T.veil, transparent: true, depthWrite: false, opacity: 1 })), 0, 0, -.036, 6);
  maskify(L.veil.material);
  // sombra de contacto de la bolsa sobre mejillas y labio
  const [sx, sy] = px(554, 1012);
  L.shadow = layer(new THREE.Mesh(new THREE.PlaneGeometry(.66, .12), new THREE.MeshBasicMaterial({ map: T.shadow, transparent: true, depthWrite: false, opacity: 0 })), sx, sy, -.046, 5);
  maskify(L.shadow.material);
  // rostro fantasma en rejilla: la portada no queda vacía
  const [gx, gy] = px(524, 795.5);
  L.ghost = layer(new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.755), photoMat(T.cut, { mask: true, opacity: 0, blending: THREE.AdditiveBlending })), gx, gy, -.047, 4);
  L.ghost.material.uniforms.uGrade.value = 1; L.ghost.material.uniforms.uScan.value = 1;
  L.foot = layer(new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), new THREE.MeshBasicMaterial({ map: T.foot, transparent: true, depthWrite: false, depthTest: false })), 0, 0, -.012, 9);
  maskify(L.foot.material);
  L.laser = layer(new THREE.Mesh(new THREE.PlaneGeometry(.9, .12), new THREE.ShaderMaterial({ uniforms: { uOpacity: { value: 0 }, uTime: U.uTime, uCol: { value: SIDES.neutral.col.clone() } }, vertexShader: VS, fragmentShader: FS_LASER, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })), .014, 0, -.02, 8);
  maskify(L.laser.material);
  L.marco = layer(new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), neonMat(T.marco, { glow: 1.1, depthTest: false })), 0, 0, 0, 20);
  const [kx, ky] = px(540, 134.5);
  L.cab = layer(new THREE.Mesh(new THREE.PlaneGeometry(.744, .269), neonMat(T.cab, { glow: .9, depthTest: false, keep: [.52, .3, .9, .82] })), kx, ky, .03, 21);
}
// velo: degradado oscuro en la parte baja del arco
function shadowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.55, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,.92)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 64);
  const m = g.createLinearGradient(0, 0, 256, 0); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(.15, 'rgba(0,0,0,0)'); m.addColorStop(.85, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = m; g.fillRect(0, 0, 256, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function footTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.86, 'rgba(0,0,0,0)'); gr.addColorStop(.97, 'rgba(0,0,0,.92)'); gr.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function veilTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.58, 'rgba(0,0,0,0)'); gr.addColorStop(.74, 'rgba(0,0,0,.72)'); gr.addColorStop(1, 'rgba(0,0,0,.92)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- bolsas 3D
let crinkle;
function crinkleNormal() {
  const N = 256, h = new Float32Array(N * N);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let f = 0; f < 34; f++) {
    const a = rnd() * Math.PI, c = Math.cos(a), s = Math.sin(a), o = rnd() * N * 1.4 - N * .2, w = 1.5 + rnd() * 6, amp = (rnd() * 2 - 1) * 1.4;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = x * c + y * s - o; h[y * N + x] += amp * Math.exp(-(d * d) / (w * w)); }
  }
  for (let i = 0; i < N * N; i++) h[i] += (rnd() - .5) * .12;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x - 1 + N) % N], dy = h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x];
    const l = Math.hypot(dx, dy, 1);
    data[i * 4] = (-dx / l * .5 + .5) * 255; data[i * 4 + 1] = (-dy / l * .5 + .5) * 255; data[i * 4 + 2] = (1 / l * .5 + .5) * 255; data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 2.4); t.needsUpdate = true; return t;
}
const BW = .61, BH = .914;
function pouchGeometry(sign) {
  const g = new THREE.PlaneGeometry(BW, BH, 44, 66), p = g.attributes.position;
  const depth = .052;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), nx = x / (BW / 2), ny = y / (BH / 2);
    const seal = THREE.MathUtils.smoothstep(Math.abs(ny), .86, .935);
    let inf = Math.pow(Math.max(0, 1 - Math.abs(nx) ** 3.2), .55) * Math.pow(Math.max(0, 1 - (Math.abs(ny) / .935) ** 5), .6) * (1 - seal);
    let z = depth * inf;
    z += depth * .07 * Math.sin(nx * 8.5 + ny * 3.1) * Math.sin(ny * 6.7 - nx * 2.2) * inf;
    z += seal * .0012 * Math.sin(nx * 150);
    p.setZ(i, z * sign);
  }
  g.computeVertexNormals();
  return g;
}
let pouchFront, pouchBack;
function makeBag(b) {
  const tex = T['bag-' + b.id];
  const front = new THREE.Mesh(pouchFront, new THREE.MeshPhysicalMaterial({ map: tex, color: '#dadada', alphaTest: .5, roughness: .5, metalness: .05, clearcoat: .0, clearcoatRoughness: .3, specularIntensity: .22, normalMap: crinkle, normalScale: new THREE.Vector2(.2, .2), envMapIntensity: .16 }));
  const backTex = tex.clone(); backTex.wrapS = THREE.RepeatWrapping; backTex.repeat.x = -1; backTex.offset.x = 1; backTex.needsUpdate = true;
  const back = new THREE.Mesh(pouchBack, new THREE.MeshPhysicalMaterial({ map: backTex, color: '#6a6a6a', alphaTest: .5, roughness: .45, metalness: .1, clearcoat: .3, envMapIntensity: .3, normalMap: crinkle, normalScale: new THREE.Vector2(.3, .3), side: THREE.BackSide }));
  const pouch = new THREE.Group(); pouch.add(front, back);
  front.userData.bag = back.userData.bag = b;
  const holder = new THREE.Group(); holder.add(pouch);
  b.holder = holder; b.pouch = pouch; b.meshes = [front, back]; b.vis = 1;
  return holder;
}
const carousel = new THREE.Group(); scene.add(carousel);
// en la portada (16:9) las bolsas flotan a los lados de la pantalla
const amb = { on: 0, g: new THREE.Group(), items: [] };
scene.add(amb.g);
function buildAmbientBags() {
  const spots = [[-1.02, .5, -.3, .52], [-1.02, -.02, -.3, .52], [-1.02, -.54, -.3, .52], [1.02, .5, -.3, .52], [1.02, -.02, -.3, .52], [1.02, -.54, -.3, .52]];
  BAGS.forEach((b, i) => {
    const m = new THREE.Group(); m.add(...b.meshes.map(o => { const c = new THREE.Mesh(o.geometry, o.material); return c; }));
    const [x, y, z, sc] = spots[i]; m.userData = { x, y, z, sc, ph: i * 1.7 };
    amb.g.add(m); amb.items.push(m);
  });
}
const STEP = Math.PI * 2 / BAGS.length;
function carouselR() { return portrait ? .52 : Math.min(1.25, D * TAN * (VW / VH) * .55); }

// ---------------------------------------------------------------- premio: aro 3D
const ring = new THREE.Group();
let ringNeon, ringDisc, ringKit;
function buildRing() {
  const metal = new THREE.MeshStandardMaterial({ color: '#5f6764', metalness: 1, roughness: .4, envMapIntensity: .55 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2a2f2d', metalness: 1, roughness: .42, envMapIntensity: .7 });
  const t1 = new THREE.Mesh(new THREE.TorusGeometry(.305, .024, 28, 160), metal);
  const t2 = new THREE.Mesh(new THREE.TorusGeometry(.338, .011, 16, 160), dark);
  const t3 = new THREE.Mesh(new THREE.TorusGeometry(.278, .008, 12, 160), dark);
  ringNeon = new THREE.Mesh(new THREE.TorusGeometry(.288, .0055, 12, 160), new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), toneMapped: false }));
  ringNeon.position.z = .006;
  // remaches
  const rivet = new THREE.SphereGeometry(.011, 12, 8);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, m = new THREE.Mesh(rivet, metal); m.position.set(Math.cos(a) * .338, Math.sin(a) * .338, .01); ring.add(m); }
  ringDisc = new THREE.Mesh(new THREE.CircleGeometry(.29, 96), neonMat(T['pr-disney'], { glow: 0, flick: 0, radial: 1 }));
  ringDisc.position.z = -.012;
  const backDisc = new THREE.Mesh(new THREE.CircleGeometry(.3, 64), dark); backDisc.rotation.y = Math.PI; backDisc.position.z = -.02;
  ring.add(t1, t2, t3, ringNeon, ringDisc, backDisc);
  ring.visible = false; ring.userData = { s: 0, flip: 0 };
  // piezas del kit (trazo → volumen → material → luz) que construyen el aro antes del 3D
  ringKit = new THREE.Mesh(new THREE.PlaneGeometry(.684, .684), neonMat(T['aro-1'], { glow: .6, hueMix: 1 }));
  ringKit.material.uniforms.uOpacity.value = 0; ringKit.renderOrder = 22;
  const [x, y] = px(554, 640);
  ring.position.set(x, y, .05); ringKit.position.set(x, y, .055);
  device.add(ring, ringKit);
}

// ---------------------------------------------------------------- tarjeta del wallpaper
let card;
function buildCard() {
  const h = 1.0, w = h * 9 / 16;
  card = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: { map: { value: null }, uOpacity: { value: 0 }, uTime: U.uTime, uTilt: { value: 0 }, uCol: { value: SIDES.neutral.col.clone() }, uSize: { value: new THREE.Vector2(w, h) } }, vertexShader: VS, fragmentShader: FS_CARD, transparent: true, depthWrite: false, depthTest: false }));
  card.renderOrder = 30; card.visible = false;
  const [x, y] = px(554, 840); card.position.set(x, y, .11);
  device.add(card);
}

// ---------------------------------------------------------------- ambiente
let back, dust, bolts;
function buildAmbient() {
  back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uCol: { value: SIDES.neutral.col.clone() }, uTime: U.uTime, uAmt: { value: .035 } }, vertexShader: VS, fragmentShader: FS_BACK, depthWrite: false }));
  back.position.z = -3.2; back.renderOrder = -30; scene.add(back);
  const n = 320, pos = new Float32Array(n * 3), spd = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * 4.2; pos[i * 3 + 1] = (Math.random() - .5) * 2.8; pos[i * 3 + 2] = -1.6 + Math.random() * 2; spd[i] = .02 + Math.random() * .05; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.userData.spd = spd;
  const sp = document.createElement('canvas'); sp.width = sp.height = 64; const c = sp.getContext('2d');
  const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
  dust = new THREE.Points(g, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(sp), size: .022, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: SIDES.neutral.col.clone(), opacity: .55 }));
  dust.userData.boost = 0;
  scene.add(dust);
  // rayos detrás de la pantalla en la revelación
  bolts = new THREE.Group();
  for (const f of [0, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(DW * 2.1, DH * 1.5), tintMat(T.rayos, false, f)); b.renderOrder = -5; bolts.add(b); }
  bolts.position.z = -.5; scene.add(bolts);
  bolts.userData.op = { value: 0 };
}

// ---------------------------------------------------------------- disposición
const stageEl = $('#stage'), screenEl = $('#screen'), lyrs = $$('.lyr');
function layout() {
  VW = innerWidth; VH = innerHeight;
  const a = VW / VH; portrait = a < .8;
  const fh = portrait ? .965 : .86, fw = portrait ? .985 : .9;
  D = Math.max(DH / (2 * TAN * fh), DW / (2 * TAN * a * fw));
  camera.aspect = a; camera.position.set(0, 0, D); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  ppu = VH / (2 * D * TAN);
  stageEl.style.perspective = (D * ppu).toFixed(2) + 'px';
  renderer.setSize(VW, VH, false); composer.setSize(VW, VH);
  if (dust) dust.material.size = portrait ? .03 : .022;
  if (back) { const h = 2 * (D + 3.2) * TAN * 1.04; back.scale.set(h * a, h, 1); }
}

// ---------------------------------------------------------------- color de bando
const curCol = SIDES.neutral.col.clone();
const colAnim = { from: SIDES.neutral.col.clone(), to: SIDES.neutral.col.clone(), t: 1 };
function setSide(side, dur = .7) {
  st.side = side;
  if (side === 'neutral') delete app.dataset.side; else app.dataset.side = side;
  const to = SIDES[side];
  tween(U.uHue, { value: to.hue }, dur, E.inOutCubic);
  colAnim.from.copy(curCol); colAnim.to.copy(to.col); colAnim.t = 0;
  tween(colAnim, { t: 1 }, dur, E.inOutCubic);
}
function applyColors() {
  curCol.copy(colAnim.from).lerp(colAnim.to, colAnim.t);
  rim.color.copy(curCol);
  back.material.uniforms.uCol.value.copy(curCol);
  dust.material.color.copy(curCol);
  L.laser.material.uniforms.uCol.value.copy(curCol);
  card.material.uniforms.uCol.value.copy(curCol);
  L.face.material.uniforms.uTint.value.copy(curCol);
  L.cam.material.uniforms.uTint.value.copy(curCol);
  L.cut.material.uniforms.uTint.value.copy(curCol);
  L.ghost.material.uniforms.uTint.value.copy(curCol);
  fill.color.copy(curCol);
  ringNeon.material.color.copy(curCol).multiplyScalar(3.2);
  tinted.forEach(m => m.uniforms.uCol.value.copy(curCol));
}

// ---------------------------------------------------------------- pantallas
const scr = Object.fromEntries($$('.scr').map(s => [s.dataset.s, s]));
const STEPS = { welcome: 0, pick: 1, scan: 2, reveal: 3, result: 4, prize: 5 };
function show(name) {
  st.state = name; app.dataset.state = name;
  for (const k in scr) scr[k].classList.toggle('on', k === name);
  const s = scr[name];
  if (s) s.querySelectorAll('.kit').forEach(k => { k.classList.remove('build'); void k.offsetWidth; k.classList.add('build'); });
  const i = STEPS[name];
  if (i !== undefined) { $('#hudStep').textContent = `0${i + 1} / 06`; $('#hudName').textContent = TXT.steps[i].toUpperCase(); }
}
$$('.kit').forEach(k => { for (let i = 1; i <= 4; i++) { const im = new Image(); im.src = `a/kit/boton_${i}.webp`; im.alt = ''; k.append(im); } });
const say = t => { $('#sr').textContent = t; };

// despiece: la pantalla se abre en capas y vuelve a cerrarse
async function despiece(mid, dir = 1) {
  const ex = REDUCED ? .2 : 1;
  sfx.whoosh();
  await tween(st, { explode: ex, spin: dir * (REDUCED ? .05 : .42) }, .5, E.inOutCubic);
  if (mid) await mid();
  await tween(st, { explode: 0, spin: 0 }, .75, E.outQuint);
}
function flash(a = .85, d = .5) {
  const f = $('#flash'); f.style.transition = 'none'; f.style.opacity = a;
  requestAnimationFrame(() => { f.style.transition = `opacity ${d}s cubic-bezier(.2,.7,.3,1)`; f.style.opacity = 0; });
}
function shake(k = 1) {
  if (REDUCED) return;
  const o = { t: 0 };
  tween(o, { t: 1 }, .5, E.lin);
  const f = () => { const d = (1 - o.t) * .012 * k; st.shakeX = (Math.random() - .5) * d; st.shakeY = (Math.random() - .5) * d; if (o.t < 1) requestAnimationFrame(f); else st.shakeX = st.shakeY = 0; };
  f();
}
const op = (m, v, d = .5, e = E.outCubic, delay = 0) => m.material.uniforms ? tween(m.material.uniforms.uOpacity, { value: v }, d, e, delay) : tween(m.material, { opacity: v }, d, e, delay);

// ---------------------------------------------------------------- flujo
async function toWelcome() {
  st.busy = true;
  setSide('neutral', .6);
  ring.visible = false; card.visible = false;
  L.cut.material.uniforms.uGrade.value = 0;
  op(L.face, 0, .4); op(L.cut, 0, .4); op(L.cam, 0, .4); op(L.charBg, 0, .4); op(L.rayos, 0, .4); op(card, 0, .3);
  L.veil.material.opacity = 1;
  hideDock();
  op(L.holo, .9, .8, E.outCubic, .3); op(L.ghost, .3, 1.2, E.outCubic, .5); op(L.shadow, 0, .3);
  show('welcome');
  st.busy = false;
}

async function toPick() {
  if (st.busy) return; st.busy = true;
  sfx.whoosh();
  show('pick');
  op(L.holo, 0, .4); op(L.ghost, 0, .4);
  tween(st, { devZ: -1.2, devY: -2.4 }, .9, E.inOutQuart);
  tween(U.uDim, { value: portrait ? .05 : .12 }, .8);
  carousel.visible = true;
  BAGS.forEach((b, i) => { b.vis = 0; b.holder.visible = true; tween(b, { vis: 1 }, .8, E.outBack, .15 + i * .06); });
  updatePickInfo();
  await wait(.9);
  st.busy = false;
}
function updatePickInfo() {
  const b = BAGS[st.bag];
  $('#kName').textContent = bagName(b);
  $('#kFlavor').textContent = b.flavor;
  const sd = $('#kSide'); sd.textContent = `${TXT.pack} ${st.bag + 1} / ${BAGS.length}`;
  say(`${bagName(b)} · ${b.flavor}`);
}
function pickStep(d) {
  st.bag = (st.bag + d + BAGS.length) % BAGS.length;
  st.carTarget -= d * STEP;
  sfx.tick(); updatePickInfo();
}
function pickGo(i) {
  let d = ((i - st.bag) % BAGS.length + BAGS.length) % BAGS.length; if (d > BAGS.length / 2) d -= BAGS.length;
  if (d) pickStep(d);
}

let dockBag = null;
const clipBottom = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const dockX = b => clamp(554 + (.5 - (b.cara[0] + b.cara[1]) / 2) * 560, 549, 559);
function hideDock() {
  if (!dockBag) return;
  const b = dockBag; dockBag = null;
  device.remove(b.holder); layers.splice(layers.indexOf(b.holder), 1);
  b.meshes.forEach(m => { m.material.clippingPlanes = null; m.renderOrder = 0; });
  const fm = b.meshes[0].material; if (fm.userData.keep) Object.assign(fm, fm.userData.keep);
  b.holder.position.set(0, 0, 0); b.holder.scale.setScalar(1); b.holder.rotation.set(0, 0, 0); b.pouch.rotation.set(0, 0, 0); b.pouch.position.set(0, 0, 0);
  carousel.add(b.holder); placeCarousel();
}

async function toScan() {
  if (st.busy || st.state !== 'pick') return; st.busy = true;
  const b = BAGS[st.bag];
  sfx.confirm();
  // las demás bolsas se van; la elegida baja y espera debajo de la pantalla
  BAGS.forEach((o, i) => { if (o !== b) tween(o, { vis: 0 }, .45, E.inCubic, i * .03); });
  const wp = new THREE.Vector3(); b.holder.getWorldPosition(wp);
  carousel.remove(b.holder);
  b.holder.position.copy(wp); b.holder.rotation.set(0, 0, 0); b.pouch.rotation.set(0, 0, 0); scene.add(b.holder);
  await tween(b.holder.position, { y: wp.y + .12 }, .25, E.outCubic);
  tween(b.holder.position, { y: -2.6, z: .4 }, .55, E.inCubic);
  await tween(b.holder.rotation, { x: -.5 }, .55, E.inCubic);
  scene.remove(b.holder);
  // a la pantalla, escondida bajo el arco
  b.holder.rotation.set(0, 0, 0); b.holder.scale.setScalar(1);
  const [bx, by] = px(dockX(b), 1068 + 419);
  b.holder.userData = { x: bx, y: by - 1.15, z: -.034, s: .918, dockY: by };
  device.add(b.holder); layers.push(b.holder); b.holder.renderOrder = 7;
  b.meshes.forEach(m => { m.material.clippingPlanes = [clipBottom]; m.renderOrder = 7; });
  // en la pantalla, la bolsa va mate: que se lea la media cara impresa, sin brillos quemados
  const fm = b.meshes[0].material; fm.userData.keep = { roughness: fm.roughness, clearcoat: fm.clearcoat, envMapIntensity: fm.envMapIntensity, specularIntensity: fm.specularIntensity };
  Object.assign(fm, { roughness: .66, clearcoat: 0, envMapIntensity: .16, specularIntensity: .18 });
  dockBag = b; b.vis = 1;
  carousel.visible = false;
  // la pantalla vuelve
  show('scan');
  tween(U.uDim, { value: 1 }, .8);
  await tween(st, { devZ: 0, devY: 0 }, .9, E.inOutQuart);
  st.busy = false;
  runScan(b);
}

async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = stream; await v.play();
    const vt = new THREE.VideoTexture(v); vt.colorSpace = THREE.SRGBColorSpace;
    const m = L.cam.material.uniforms; m.map.value = vt; m.uMirror.value = 1;
    const va = v.videoWidth / v.videoHeight, pa = 810 / 1371;
    if (va > pa) { m.uRep.value.set(pa / va, 1); m.uOff.value.set((1 - pa / va) / 2, 0); } else { m.uRep.value.set(1, va / pa); m.uOff.value.set(0, (1 - va / pa) / 2); }
    return { v, stream };
  } catch (e) { return null; }
}
function captureCamera(cam) {
  const c = document.createElement('canvas'); c.width = 810; c.height = 1371; const g = c.getContext('2d');
  const m = L.cam.material.uniforms, vw = cam.v.videoWidth, vh = cam.v.videoHeight;
  const sw = vw * m.uRep.value.x, sh = vh * m.uRep.value.y, sx = vw * m.uOff.value.x, sy = vh * (1 - m.uOff.value.y - m.uRep.value.y);
  g.translate(810, 0); g.scale(-1, 1);
  g.drawImage(cam.v, sx, sy, sw, sh, 0, 0, 810, 1371);
  cam.stream.getTracks().forEach(t => t.stop());
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  m.map.value = t; m.uMirror.value = 0; m.uRep.value.set(1, 1); m.uOff.value.set(0, 0);
  return c;
}

function scanStep(i) { $$('.fl-s li').forEach((li, k) => li.classList.toggle('on', k === i)); }
function scanCount(n) { $$('.fl-n i').forEach(el => el.classList.toggle('on', +el.textContent === n)); }
async function runScan(b) {
  st.busy = true;
  const tag = $('#scanTag'), status = $('#scanStatus'), count = $('#count');
  let cam = null; st.capture = null;
  tag.textContent = '';
  status.textContent = TXT.scanning;
  scanStep(0); scanCount(0);
  op(L.holo, .95, .6);
  L.veil.material.opacity = 0;
  if (st.face === 'cam') {
    status.textContent = '…';
    cam = await startCamera();
    if (cam) { status.textContent = TXT.fit; op(L.cam, 1, .6); }
    else { status.textContent = TXT.camOff; st.face = 'demo'; setFaceUI(); }
  }
  op(L.ghost, 0, .4);
  if (!cam) { await wait(.35); op(L.cut, 1, .9); L.cut.material.uniforms.uScan.value = 1; L.cut.material.uniforms.uGrade.value = .2; }
  await wait(cam ? 1.1 : .8);
  // 1 · la bolsa sube y encaja bajo la nariz, como cuando la sujetas
  status.textContent = TXT.bag; scanStep(1);
  const ud = b.holder.userData;
  sfx.rise();
  b.pouch.rotation.x = .35;
  tween(b.pouch.rotation, { x: 0 }, .8, E.outBack);
  await tween(ud, { y: ud.dockY }, .85, E.outBack);
  flash(.35, .4); shake(.5);
  op(L.holo, .3, .6); op(L.shadow, 1, .4);
  status.textContent = TXT.hold;
  await wait(.35);
  // 2 · barrido + cuenta atrás
  scanStep(2);
  const las = L.laser.userData;
  op(L.laser, 1, .3);
  let sweeping = true;
  (async () => {
    const top = px(0, 470)[1], bot = px(0, 1040)[1];
    las.y = top;
    while (sweeping) { sfx.sweep(); await tween(las, { y: bot }, .9, E.inOutCubic); if (!sweeping) break; await tween(las, { y: top }, .9, E.inOutCubic); }
  })();
  const holoU = L.holo.material.uniforms;
  for (let n = 5; n >= 1; n--) {
    scanCount(n); count.textContent = n; count.classList.remove('pop'); void count.offsetWidth; count.classList.add('pop');
    sfx.beep(n);
    holoU.uSweep.value = 1.1; tween(holoU.uSweep, { value: -.1 }, .6, E.outCubic);
    await wait(cam ? .9 : .66);
  }
  count.textContent = '';
  sweeping = false;
  if (cam) { st.capture = captureCamera(cam); flash(.6, .4); sfx.shutter(); }
  // 3 · el láser se fija en los ojos
  scanStep(3); scanCount(0);
  await tween(las, { y: px(0, 878)[1] }, .45, E.outExpo);
  sfx.lock();
  tween(L.laser.scale, { x: 1.12, y: 1.6 }, .25, E.outCubic);
  await wait(.55);
  op(L.holo, 0, .4);
  tween(L.laser.scale, { x: 1, y: 1 }, .3);
  op(L.laser, 0, .4, E.inCubic, .1);
  // impacto: cambia el bando
  scanStep(4);
  flash(.9, .7); shake(1.4); sfx.impact(b.side);
  dust.userData.boost = 1; tween(dust.userData, { boost: 0 }, 2.2, E.outCubic);
  setSide(b.side, .35);
  L.face.material.uniforms.uScan.value = 0;
  status.textContent = '';
  // el mundo del personaje aparece detrás
  L.charBg.material.uniforms.map.value = T['bg-' + b.bg];
  if (!cam) { op(L.charBg, .85, .5); L.cut.material.uniforms.uScan.value = 0; L.cut.material.uniforms.uGrade.value = .26; }
  else { L.cam.material.uniforms.uGrade.value = .35; }
  op(L.rayos, 1, .3);
  tween(bolts.userData.op, { value: .9 }, .25);
  // revelación tipográfica
  $('#revName').textContent = bagName(b).toUpperCase();
  $('#revSide').textContent = sideWord(b).toUpperCase();
  show('reveal');
  say(`${TXT.yourSide}: ${sideWord(b)} · ${bagName(b)}`);
  await wait(2.3);
  tween(bolts.userData.op, { value: .3 }, 1.2);
  await toResult(b);
}

async function toResult(b) {
  const canvasWp = await buildWallpaper(b);
  st.wallpaper = canvasWp;
  const t = new THREE.CanvasTexture(canvasWp); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (card.material.uniforms.map.value) card.material.uniforms.map.value.dispose();
  card.material.uniforms.map.value = t;
  $('#resPill').textContent = `${sideWord(b).toUpperCase()} · ${bagName(b).toUpperCase()}`;
  await despiece(async () => {
    card.visible = true; card.rotation.y = -Math.PI * .5; card.material.uniforms.uOpacity.value = 1;
    tween(card.rotation, { y: 0 }, 1, E.outBack);
    // el arco se vacía para que la tarjeta respire
    op(L.face, 0, .3); op(L.cut, 0, .3); op(L.cam, 0, .3); op(L.charBg, 0, .3); op(L.rayos, .3, .3); op(L.shadow, 0, .2);
    if (dockBag) tween(dockBag.holder.userData, { y: dockBag.holder.userData.dockY - 1.3 }, .5, E.inCubic);
    show('result');
    tween(U.uDim, { value: .7 }, .6);
  }, -1);
  st.busy = false;
}

async function toPrize(direct = false) {
  if (st.busy) return; st.busy = true;
  st.prize = Math.floor(Math.random() * PRIZES.length);
  setPrizeText();
  await despiece(async () => {
    card.visible = false;
    op(L.face, 0, .2); op(L.cut, 0, .2); op(L.cam, 0, .2); op(L.charBg, 0, .2); op(L.shadow, 0, .2); op(L.ghost, 0, .2); op(L.rayos, .25, .3); op(L.holo, 0, .2);
    hideDock();
    L.veil.material.opacity = 1;
    tween(U.uDim, { value: 1 }, .4);
    show('prize');
  }, 1);
  // construcción del aro con las piezas del kit
  const km = ringKit.material.uniforms;
  ringDisc.material.uniforms.map.value = T['pr-' + PRIZES[st.prize].id];
  for (let i = 1; i <= 4; i++) {
    km.map.value = T['aro-' + i]; km.uOpacity.value = 1;
    if (i === 1) { ringKit.scale.setScalar(.85); tween(ringKit.scale, { x: 1, y: 1 }, .9, E.outCubic); }
    sfx.tick();
    await wait(.2);
  }
  ring.visible = true; ring.userData.s = .82; ring.rotation.set(0, -Math.PI * 1.5, 0);
  tween(ring.userData, { s: 1 }, .9, E.outBack);
  tween(ring.rotation, { y: 0 }, 1.1, E.outQuint);
  tween(km.uOpacity, { value: 0 }, .35);
  flash(.45, .5); sfx.chime();
  dust.userData.boost = .7; tween(dust.userData, { boost: 0 }, 1.6);
  st.busy = false;
}
function setPrizeText() {
  const p = PRIZES[st.prize][LANG];
  $('#pName').textContent = p[0]; $('#pSub').textContent = p[1];
  $('#pIdx').textContent = `${st.prize + 1} / ${PRIZES.length}`;
  say(p[0]);
}
let flipping = false;
async function prizeStep(d) {
  if (flipping || st.state !== 'prize' || !ring.visible) return; flipping = true;
  st.prize = (st.prize + d + PRIZES.length) % PRIZES.length;
  sfx.tick();
  const r0 = ring.rotation.y;
  await tween(ring.rotation, { y: r0 + d * Math.PI / 2 }, .28, E.inCubic);
  ringDisc.material.uniforms.map.value = T['pr-' + PRIZES[st.prize].id];
  ring.rotation.y = r0 - d * Math.PI / 2;
  setPrizeText();
  await tween(ring.rotation, { y: r0 }, .55, E.outBack);
  flipping = false;
}

async function backHome() {
  if (st.busy) return; st.busy = true;
  await despiece(async () => { ring.visible = false; op(L.rayos, 0, .3); await toWelcome(); }, -1);
  st.busy = false;
}
async function again() {
  if (st.busy) return; st.busy = true;
  await despiece(async () => {
    card.visible = false;
    op(L.face, 0, .2); op(L.cut, 0, .2); op(L.cam, 0, .2); op(L.charBg, 0, .2); op(L.shadow, 0, .2); op(L.ghost, 0, .2); op(L.rayos, 0, .2); tween(bolts.userData.op, { value: 0 }, .3);
    hideDock(); setSide('neutral', .5);
  });
  st.busy = false;
  st.bag = (st.bag + 1) % BAGS.length; st.carTarget = -st.bag * STEP;
  toPick();
}

// ---------------------------------------------------------------- wallpaper (canvas, en el navegador)
async function buildWallpaper(b) {
  await Promise.all([document.fonts.load('400 120px DrukHI'), document.fonts.load('400 30px DrukW')]);
  const W = 1080, H = 1920;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.drawImage(imgs['bg-' + b.bg], 0, 0, W, H);
  const rg = g.createRadialGradient(W / 2, H * .52, 200, W / 2, H * .52, 1150); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,.72)');
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
  // escena del arco en coordenadas de la pantalla (1080 × 2000: cabe la bolsa entera)
  const s = document.createElement('canvas'); s.width = 1080; s.height = 2000; const sg = s.getContext('2d');
  const col = b.side === 'heroe' ? '#ff3b36' : '#20d352';
  const person = document.createElement('canvas'); person.width = 1080; person.height = 2000; const pg = person.getContext('2d');
  if (st.capture) {
    sg.drawImage(st.capture, 149, 380, 810, 1371);
    sg.globalCompositeOperation = 'soft-light'; sg.fillStyle = col; sg.fillRect(0, 0, 1080, 2000); sg.globalCompositeOperation = 'source-over';
  } else {
    sg.drawImage(imgs['bg-' + b.bg], 0, -60, 1080, 2080); sg.fillStyle = 'rgba(0,0,0,.42)'; sg.fillRect(0, 0, 1080, 2000);
    sg.globalCompositeOperation = 'screen';
    const r = imgs[b.side === 'heroe' ? 'rayosR' : 'rayos'];
    sg.drawImage(r, 0, 0, 1080, 1752);
    sg.save(); sg.translate(1080, 0); sg.scale(-1, 1); sg.drawImage(r, 0, 0, 1080, 1752); sg.restore();
    sg.globalCompositeOperation = 'source-over';
    // la persona toma la luz del mundo del personaje (grade + borde de luz)
    pg.drawImage(imgs.cut, -16, -82, 1080, 1755);
    pg.globalCompositeOperation = 'source-atop';
    pg.globalAlpha = .24; pg.fillStyle = col; pg.fillRect(0, 0, 1080, 2000);
    pg.globalAlpha = .18; pg.fillStyle = '#000'; pg.fillRect(0, 0, 1080, 2000);
    pg.globalAlpha = 1; pg.globalCompositeOperation = 'source-over';
    sg.save(); sg.shadowColor = col; sg.shadowBlur = 26; sg.drawImage(person, 0, 0); sg.restore();
    sg.drawImage(person, 0, 0);
  }
  const bx = dockX(b) - 280;
  sg.save(); sg.shadowColor = 'rgba(0,0,0,.55)'; sg.shadowBlur = 40; sg.shadowOffsetY = -6;
  sg.drawImage(imgs['bag-' + b.id], bx, 1068, 560, 839); sg.restore();
  // ventana: vidriera 249 × 349 (abertura 30..222 × 25..323)
  const k = 3.1, fw = 249 * k, fh = 349 * k, fx = (W - fw) / 2, fy = 470;
  const ix = fx + 30 * k, iy = fy + 25 * k, iw = 192 * k, ih = 298 * k;
  const cw = 1090, ch = cw * ih / iw, cx = 554 - cw / 2, cy = 318;
  g.save(); g.beginPath(); g.rect(ix, iy, iw, ih); g.clip();
  g.fillStyle = '#000'; g.fillRect(ix, iy, iw, ih);
  g.drawImage(s, cx, cy, cw, ch, ix, iy, iw, ih);
  const ig = g.createLinearGradient(0, iy, 0, iy + ih); ig.addColorStop(.78, 'rgba(0,0,0,0)'); ig.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = ig; g.fillRect(ix, iy, iw, ih);
  g.restore();
  g.save(); g.shadowColor = b.side === 'heroe' ? 'rgba(255,40,40,.6)' : 'rgba(40,255,110,.55)'; g.shadowBlur = 50;
  g.drawImage(imgs[b.side === 'heroe' ? 'vidR' : 'vidV'], fx, fy, fw, fh); g.restore();
  // logos y fecha
  const lw = 780, lh = lw * imgs.logos.height / imgs.logos.width;
  g.drawImage(imgs.logos, (W - lw) / 2, 120, lw, lh);
  g.font = '400 34px DrukW'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.letterSpacing = '6px';
  g.fillText(TXT.date.toUpperCase(), W / 2, 120 + lh + 70);
  // nombre y bando
  g.letterSpacing = '0px';
  g.font = '400 150px DrukHI'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 30;
  g.fillText(bagName(b).toUpperCase(), W / 2, 1745);
  g.shadowBlur = 0;
  const tag = sideWord(b).toUpperCase(); g.font = '400 32px DrukW'; g.letterSpacing = '8px';
  const tw = g.measureText(tag).width + 70;
  g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.roundRect((W - tw) / 2, 1790, tw, 62, 31); g.stroke();
  g.fillStyle = col; g.fillText(tag, W / 2 + 4, 1834);
  g.letterSpacing = '0px';
  return c;
}
function downloadWallpaper() {
  if (!st.wallpaper) return;
  st.wallpaper.toBlob(bl => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'avengers-doomsday-wallpaper.jpg';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say(TXT.downloaded); sfx.chime();
  }, 'image/jpeg', .92);
}

// ---------------------------------------------------------------- sonido (sintetizado, apagado por defecto)
const sfx = (() => {
  let ctx = null, on = false, master;
  const ensure = () => { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = .5; master.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); };
  const tone = (f, d, type = 'sine', v = .2, slide = 0, delay = 0) => {
    if (!on) return; const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(master); o.start(t); o.stop(t + d + .05);
  };
  const noise = (d, v = .2, f = 1200, q = 1, delay = 0, sweepTo = 0) => {
    if (!on) return; const t = ctx.currentTime + delay, len = Math.ceil(ctx.sampleRate * d), buf = ctx.createBuffer(1, len, ctx.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = buf; const bq = ctx.createBiquadFilter(); bq.type = 'bandpass'; bq.frequency.setValueAtTime(f, t); if (sweepTo) bq.frequency.exponentialRampToValueAtTime(sweepTo, t + d); bq.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(bq).connect(g).connect(master); s.start(t);
  };
  return {
    toggle() { ensure(); on = !on; return on; },
    beep: n => tone(n === 1 ? 880 : 660, .16, 'square', .07),
    tick: () => tone(1500, .05, 'triangle', .05),
    sweep: () => noise(.85, .03, 2400, 6, 0, 5200),
    lock: () => { tone(220, .5, 'sawtooth', .05, 2.5); tone(1760, .25, 'sine', .06, 1, .05); },
    whoosh: () => noise(.5, .12, 400, .8, 0, 3000),
    rise: () => { noise(.8, .08, 300, 1, 0, 2400); tone(120, .8, 'sine', .12, 2.6); },
    impact: side => { tone(55, 1.1, 'sine', .45, .5); noise(.6, .3, 900, .7); tone(side === 'heroe' ? 523 : 311, 1.4, 'sawtooth', .05, 1, .05); },
    confirm: () => { tone(660, .1, 'triangle', .08); tone(990, .18, 'triangle', .08, 1, .08); },
    shutter: () => noise(.12, .25, 3000, 2),
    chime: () => { [784, 988, 1319].forEach((f, i) => tone(f, .7, 'sine', .06, 1, i * .07)); }
  };
})();
$('#sound').addEventListener('click', e => { const on = sfx.toggle(); e.currentTarget.setAttribute('aria-pressed', on); });

// ---------------------------------------------------------------- entrada
$('#bStart').addEventListener('click', () => { if (st.state === 'welcome' && !st.busy) toPick(); });
$('#bDirect').addEventListener('click', () => { if (st.state === 'welcome') toPrize(true); });
$('#kPrev').addEventListener('click', () => pickStep(-1));
$('#kNext').addEventListener('click', () => pickStep(1));
$('#bScan').addEventListener('click', toScan);
$('#bDownload').addEventListener('click', downloadWallpaper);
$('#bPrize').addEventListener('click', () => toPrize());
$('#bAgain').addEventListener('click', again);
$('#pPrev').addEventListener('click', () => prizeStep(-1));
$('#pNext').addEventListener('click', () => prizeStep(1));
$('#bHome').addEventListener('click', backHome);
function setFaceUI() { $$('.pk-face button').forEach(b => b.setAttribute('aria-checked', b.dataset.face === st.face)); }
$$('.pk-face button').forEach(b => b.addEventListener('click', () => { st.face = b.dataset.face; setFaceUI(); sfx.tick(); }));
if (!navigator.mediaDevices?.getUserMedia) $('[data-face=cam]').remove();
addEventListener('keydown', e => {
  if (st.state === 'pick') { if (e.key === 'ArrowLeft') pickStep(-1); if (e.key === 'ArrowRight') pickStep(1); }
  if (st.state === 'prize') { if (e.key === 'ArrowLeft') prizeStep(-1); if (e.key === 'ArrowRight') prizeStep(1); }
});

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hitBag(e) {
  ndc.set(e.clientX / VW * 2 - 1, -(e.clientY / VH) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(BAGS.flatMap(b => b.meshes), false)[0];
  return hit ? BAGS.indexOf(hit.object.userData.bag) : -1;
}
canvas.addEventListener('pointerdown', e => {
  if (st.state !== 'pick' || st.busy) return;
  st.drag = { x: e.clientX, r0: st.carTarget, moved: false, id: e.pointerId };
});
addEventListener('pointermove', e => {
  ptr.tx = e.clientX / VW * 2 - 1; ptr.ty = -(e.clientY / VH) * 2 + 1; ptr.inside = true;
  if (st.drag) {
    const dx = e.clientX - st.drag.x;
    if (Math.abs(dx) > 6) st.drag.moved = true;
    st.carTarget = st.drag.r0 + dx / VW * 3.2;
  } else if (st.state === 'pick') canvas.style.cursor = hitBag(e) >= 0 ? 'pointer' : '';
});
addEventListener('pointerup', e => {
  if (!st.drag) return;
  const d = st.drag; st.drag = null;
  if (d.moved) {
    const i = Math.round(-st.carTarget / STEP);
    st.carTarget = -i * STEP;
    const ni = ((i % BAGS.length) + BAGS.length) % BAGS.length;
    if (ni !== st.bag) { st.bag = ni; updatePickInfo(); sfx.tick(); }
  } else {
    const i = hitBag(e);
    if (i < 0) return;
    if (i === st.bag) toScan(); else pickGo(i);
  }
});
addEventListener('mouseout', e => { if (!e.relatedTarget) ptr.inside = false; });

// ---------------------------------------------------------------- bucle
const v3 = new THREE.Vector3();
function placeCarousel() {
  const R = carouselR();
  BAGS.forEach((b, i) => {
    if (b === dockBag) return;
    const a = i * STEP;
    b.holder.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    const rel = Math.atan2(Math.sin(a + st.carRot), Math.cos(a + st.carRot));
    b.holder.rotation.y = a - rel * .65;
  });
}
function frame(dt, draw = true) {
  clock += dt; U.uTime.value = clock;
  stepTweens();
  applyColors();
  // inclinación con el puntero (en táctil, balanceo suave)
  if (!ptr.inside || REDUCED) { ptr.tx = REDUCED ? 0 : Math.sin(clock * .4) * .35; ptr.ty = REDUCED ? 0 : Math.sin(clock * .31) * .25; }
  ptr.x = lerp(ptr.x, ptr.tx, 1 - Math.exp(-dt * 4)); ptr.y = lerp(ptr.y, ptr.ty, 1 - Math.exp(-dt * 4));
  const amp = st.state === 'pick' ? .4 : 1;
  st.tiltX = -ptr.y * .09 * amp; st.tiltY = ptr.x * .15 * amp;
  const rx = st.tiltX, ry = st.tiltY + st.spin;
  device.rotation.set(rx, ry, 0);
  device.position.set(st.shakeX, st.devY + st.shakeY + Math.sin(clock * .8) * .006, st.devZ);
  // capas: separación (despiece) con compensación de escala para que, de frente, encajen
  const Deff = D - device.position.z;
  for (const m of layers) {
    const u = m.userData; const z = u.z * (1 + st.explode * 7);
    const s = (Deff - z) / Deff;
    m.position.set(u.x * s, u.y * s, z); m.scale.setScalar(s * (u.s ?? 1));
  }
  // carrusel
  if (carousel.visible) {
    const R = carouselR();
    st.carRot = lerp(st.carRot, st.carTarget, 1 - Math.exp(-dt * 7));
    carousel.rotation.y = st.carRot;
    carousel.position.set(0, portrait ? .02 : .07, -R * .35 + (portrait ? -.1 : 0));
    placeCarousel();
    BAGS.forEach((b, i) => {
      if (b === dockBag) return;
      const a = i * STEP + st.carRot, front = Math.cos(a);
      const focus = clamp((front - .55) / .45, 0, 1);
      const sc = (portrait ? .6 : .64) * (1 + focus * .3) * b.vis;
      b.holder.scale.setScalar(Math.max(sc, .0001));
      b.holder.visible = b.vis > .01;
      b.pouch.rotation.y = Math.sin(clock * .6 + i) * .18 * (1 - focus) + focus * ptr.x * .55;
      b.pouch.rotation.x = focus * -ptr.y * .25;
      b.pouch.position.y = Math.sin(clock * 1.1 + i * 1.3) * .015 + focus * .03;
    });
  }
  if (dockBag) {
    dockBag.pouch.position.y = 0; dockBag.pouch.rotation.y = 0;
    // el plano de corte sigue el canto inferior de la pantalla
    device.updateMatrixWorld();
    const n = new THREE.Vector3(0, 1, 0).applyQuaternion(device.quaternion), p0 = new THREE.Vector3(0, -DH / 2 + .016, 0).applyMatrix4(device.matrixWorld);
    clipBottom.setFromNormalAndCoplanarPoint(n, p0);
  }
  // bolsas de la portada
  amb.on = lerp(amb.on, !portrait && st.state === 'welcome' ? 1 : 0, 1 - Math.exp(-dt * (st.state === 'welcome' ? 2.2 : 5)));
  const ao = amb.on;
  amb.g.visible = ao > .01;
  if (amb.g.visible) {
    const hw = D * TAN * (VW / VH);
    amb.items.forEach(m => {
      const u = m.userData, k = Math.min(1, hw / 1.95);
      m.position.set(u.x * k * (1.6 - ao * .6), u.y * 1.05 + Math.sin(clock * .7 + u.ph) * .025, u.z);
      m.rotation.set(Math.sin(clock * .5 + u.ph) * .05, Math.sin(clock * .45 + u.ph) * .22 + (u.x < 0 ? .3 : -.3) + ptr.x * .15, Math.sin(clock * .4 + u.ph) * .03);
      m.scale.setScalar(u.sc * ao + .0001);
    });
  }
  // aro
  if (ring.visible) { const s = ring.userData.s; ring.scale.setScalar(s); ring.rotation.x = Math.sin(clock * .7) * .07; if (!flipping) ring.rotation.z = Math.sin(clock * .5) * .02; }
  card.material.uniforms.uTilt.value = ry * 2 + rx;
  // en la portada el holograma se barre solo, como un escáner en espera
  if (st.state === 'welcome' || st.state === 'intro') L.holo.material.uniforms.uSweep.value = 1.15 - ((clock * .32) % 1.6);
  // polvo
  const p = dust.geometry.attributes.position, spd = dust.geometry.userData.spd, boost = 1 + dust.userData.boost * 9;
  for (let i = 0; i < p.count; i++) { let y = p.getY(i) + spd[i] * dt * boost; if (y > 1.5) y = -1.5; p.setY(i, y); }
  p.needsUpdate = true;
  dust.material.opacity = .45 + dust.userData.boost * .5;
  bolts.children.forEach(b => { b.material.uniforms.uOpacity.value = bolts.userData.op.value; });
  bolts.rotation.z = Math.sin(clock * 9) * .01;
  // interfaz HTML pegada a la pantalla 3D
  screenEl.style.transform = `translate3d(${(device.position.x * ppu).toFixed(2)}px,${(-device.position.y * ppu).toFixed(2)}px,${(device.position.z * ppu).toFixed(2)}px) rotateX(${(-rx).toFixed(4)}rad) rotateY(${ry.toFixed(4)}rad) scale(${(ppu / 1000).toFixed(5)})`;
  for (const el of lyrs) {
    const z = (+el.dataset.z || 0) * (1 + st.explode * 7) / 1000;
    const s = (Deff - z) / Deff;
    el.style.transform = `translateZ(${(z * 1000).toFixed(1)}px) scale(${s.toFixed(4)})`;
  }
  if (draw) composer.render();
}

// ---------------------------------------------------------------- visibilidad: solo se pinta cuando se ve
let running = !qs.has('test'), last = performance.now(), visible = true;
// pruebas: el reloj avanza a mano y solo se pinta el fotograma que se mira
if (qs.has('test')) window.__adv = async (sec, fps = 30) => { const n = Math.max(1, Math.round(sec * fps)); for (let i = 0; i < n; i++) { frame(1 / fps, i === n - 1); await new Promise(r => setTimeout(r, 0)); } };
if (qs.has('test')) { window.__st = st; window.__wp = () => st.wallpaper && st.wallpaper.toDataURL('image/jpeg', .85); }
new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!running || !visible || document.hidden) return;
  frame(dt);
}

// ---------------------------------------------------------------- arranque
async function boot() {
  const B = 'a/';
  const jobs = [
    load('fondo', B + 'ui/fondo.webp'), load('marco', B + 'ui/marco.webp'), load('cab', B + 'ui/cabecera.webp'),
    load('holo', B + 'ui/holo.webp'), load('rayos', B + 'ui/rayos.webp'), load('arch', B + 'ui/arco_mask.png', false),
    load('face', B + 'ui/cara_ejemplo.webp'), load('cut', B + 'ui/cara_recorte.webp'),
    ...[1, 2, 3, 4].map(i => load('aro-' + i, B + `kit/aro_${i}.webp`)),
    ...PRIZES.map(p => load('pr-' + p.id, B + `premios/${p.id}.webp`)),
    ...BAGS.map(b => load('bag-' + b.id, B + `bags/${b.id}.webp`)),
    ...[...new Set(BAGS.map(b => b.bg))].map(c => load('bg-' + c, B + `bg/${c}.webp`)),
    ...BAGS.map(b => loadImg('bag-' + b.id, B + `bags/${b.id}.webp`)),
    ...[...new Set(BAGS.map(b => b.bg))].map(c => loadImg('bg-' + c, B + `bg/${c}.webp`)),
    loadImg('cut', B + 'ui/cara_recorte.webp'), loadImg('rayos', B + 'ui/rayos.webp'), loadImg('rayosR', B + 'ui/rayos_rojo.webp'),
    loadImg('vidV', B + 'ui/vidriera_verde.webp'), loadImg('vidR', B + 'ui/vidriera_rojo.webp'), loadImg('logos', B + 'ui/logo_cheetos_x_avengers.webp'),
    document.fonts.load('400 40px DrukHI'), document.fonts.load('400 40px DrukW'), document.fonts.load('400 40px DoritosH'), document.fonts.load('600 40px Fira')
  ];
  await Promise.all(jobs);
  T.veil = veilTexture(); T.foot = footTexture(); T.shadow = shadowTexture();
  crinkle = crinkleNormal();
  pouchFront = pouchGeometry(1); pouchBack = pouchGeometry(-1);
  layout();
  buildDevice(); buildRing(); buildCard(); buildAmbient(); layout();
  BAGS.forEach(b => carousel.add(makeBag(b)));
  buildAmbientBags();
  carousel.visible = false;
  placeCarousel();
  addEventListener('resize', layout);
  frame(0.016); // compila shaders antes de enseñar nada
  requestAnimationFrame(loop);
  app.dataset.state = 'intro';
  // la pantalla se monta capa a capa
  st.explode = REDUCED ? .2 : 1.6; st.spin = REDUCED ? 0 : -.55;
  L.veil.material.opacity = 1;
  sfx.whoosh();
  tween(st, { spin: 0 }, 1.9, E.outQuint);
  await tween(st, { explode: 0 }, 1.7, E.inOutQuart);
  await toWelcome();
  // ?s=pick|scan|result|prize — atajos para revisar pantallas
  const jump = qs.get('s');
  if (jump === 'pick') toPick();
  if (jump === 'prize') toPrize(true);
  if (jump === 'scan' || jump === 'result') { await toPick(); st.bag = +(qs.get('b') || 0); st.carTarget = -st.bag * STEP; st.carRot = st.carTarget; updatePickInfo(); await wait(.3); toScan(); }
}
boot().catch(err => { console.error(err); $('#boot span').textContent = 'WEBGL NO DISPONIBLE'; });
