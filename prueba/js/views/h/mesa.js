// HOME · Mesa de luz. El trabajo como diapositivas sobre una mesa retroiluminada: se
// arrastran desde donde las coges (giran solas si tiras de una esquina), se lanzan,
// chocan y se amontonan. El cursor es un cuentahílos: amplía, curva y separa el color en
// el borde, y dentro los negativos se ven en positivo. Un toque abre la pieza.
import { PROJECTS, DESIGN, CONTENT } from '../../data.js';
import { getGL, ticker, damp, clamp, reduced, isNarrow, loadImage, texture, opt, esc } from '../../lib.js';
import { pulse } from '../../flow.js';
import { shell, stage, target, prog, quad, VS, bindTex, posterOf, secLinks, SECTIONS, GL_COMMON, night, pad } from './kit.js';

const DOT = { advertising: 'rgb(0,110,255)', design: 'rgb(255,40,40)', content: 'rgb(255,205,0)', about: 'rgb(0,190,90)' };
const ITEMS = [
  ...PROJECTS.advertising.map((p, i) => ({ sec: 'advertising', src: opt(p.cover, 700), title: p.title, sub: `${p.cat || ''} · ${p.date || ''}`, href: `#/p/${p.id}`, n: pad(i + 1) })),
  { sec: 'design', src: '../assets/id/mask.webp', title: DESIGN[0].title, sub: DESIGN[0].tag, href: '#/design', n: '01', tall: true },
  { sec: 'design', src: '../assets/id/disc.webp', title: DESIGN[0].title, sub: 'Disco', href: '#/design', n: '02', tall: true },
  { sec: 'content', src: posterOf(CONTENT[0].src, 600), title: CONTENT[0].title, sub: 'Reel 9:16', href: '#/content', n: '01', tall: true },
  { sec: 'about', src: '../assets/home/top.webp', title: 'Diego', sub: 'Retrato', href: '#/about', n: '01' },
];
const STRIP = ['tribal', 'tunnel', 'inverted', 'detail'].map(n => `../assets/id/${n}.webp`);

// Marco de diapositiva con su ventana, número, punto de color y pie
function slideCanvas(it, img) {
  const S = 420, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  const rr = (X, Y, W, H, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };
  rr(2, 2, S - 4, S - 4, 22); x.fillStyle = '#d9d7d0'; x.fill();
  const g = x.createLinearGradient(0, 0, S, S); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.08)');
  x.fillStyle = g; x.fill();
  x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = 2; rr(3, 3, S - 6, S - 6, 21); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5; rr(12, 12, S - 24, S - 24, 14); x.stroke();
  // Ventana 36×24 (o 24×36 en vertical)
  const ww = it.tall ? 200 : 300, wh = it.tall ? 300 : 200, wx = (S - ww) / 2, wy = (S - wh) / 2 + (it.tall ? 0 : -6);
  x.fillStyle = '#111'; rr(wx - 3, wy - 3, ww + 6, wh + 6, 5); x.fill();
  if (img) { const s = Math.max(ww / img.naturalWidth, wh / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s; x.save(); rr(wx, wy, ww, wh, 3); x.clip(); x.drawImage(img, wx + (ww - dw) / 2, wy + (wh - dh) / 2, dw, dh); x.restore(); }
  else { x.fillStyle = '#f6f5f0'; rr(wx, wy, ww, wh, 3); x.fill(); }
  x.fillStyle = '#111'; x.textBaseline = 'middle';
  if (it.tall) {
    x.save(); x.translate(34, S / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.font = "400 20px 'Syne Mono', monospace"; x.fillText(it.title.toUpperCase().slice(0, 20), 0, 0); x.restore();
    x.save(); x.translate(S - 34, S / 2); x.rotate(Math.PI / 2); x.textAlign = 'center'; x.font = "400 15px 'Syne Mono', monospace"; x.fillStyle = 'rgba(17,17,17,.55)'; x.fillText(it.sub.toUpperCase().slice(0, 26), 0, 0); x.restore();
    x.fillStyle = DOT[it.sec]; x.beginPath(); x.arc(S / 2, 30, 9, 0, 7); x.fill();
    x.fillStyle = '#111'; x.font = "400 17px 'Syne Mono', monospace"; x.textAlign = 'center'; x.fillText(it.n, S / 2, S - 28);
  } else {
    x.font = "400 22px 'Syne Mono', monospace"; x.textAlign = 'left';
    let t = it.title.toUpperCase(); while (x.measureText(t).width > S - 130 && t.length > 4) t = t.slice(0, -2) + '…';
    x.fillText(t, 30, S - 62);
    x.font = "400 14px 'Syne Mono', monospace"; x.fillStyle = 'rgba(17,17,17,.55)'; x.fillText(it.sub.toUpperCase().slice(0, 34), 30, S - 36);
    x.fillStyle = DOT[it.sec]; x.beginPath(); x.arc(40, 44, 10, 0, 7); x.fill();
    x.fillStyle = '#111'; x.font = "400 20px 'Syne Mono', monospace"; x.fillText(it.n, 62, 45);
    x.textAlign = 'right'; x.font = "400 13px 'Syne Mono', monospace"; x.fillStyle = 'rgba(17,17,17,.5)'; x.fillText('DISASTERDIEGO', S - 30, 45);
  }
  return c;
}
// Tira de cuatro negativos de 35 mm, con sus perforaciones (se guarda en positivo)
function stripCanvas(imgs) {
  const W = 1000, H = 260, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#1c1a17'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 4; i++) {
    const fx = 22 + i * 242, fy = 44, fw = 230, fh = 172, im = imgs[i];
    if (im) { const s = Math.max(fw / im.naturalWidth, fh / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s; x.save(); x.beginPath(); x.rect(fx, fy, fw, fh); x.clip(); x.drawImage(im, fx + (fw - dw) / 2, fy + (fh - dh) * .4, dw, dh); x.restore(); }
    else { x.fillStyle = '#888'; x.fillRect(fx, fy, fw, fh); }
  }
  x.fillStyle = '#f4f2ec';
  for (let i = 0; i < 32; i++) for (const y of [10, H - 30]) { x.beginPath(); x.roundRect ? x.roundRect(14 + i * 30.6, y, 17, 20, 3) : x.rect(14 + i * 30.6, y, 17, 20); x.fill(); }
  x.font = "400 13px 'Syne Mono', monospace"; x.fillStyle = '#e8b25a'; x.textBaseline = 'middle';
  for (let i = 0; i < 4; i++) x.fillText(`${i + 12}   DISASTERIDEGO 400`, 30 + i * 242, 37);
  return c;
}

const VSO = `attribute vec2 aPos; uniform vec2 uRes, uP, uS; uniform float uA, uGrow; varying vec2 vUv, vQ;
void main(){
  vec2 q = aPos*.5*uS*uGrow; float c = cos(uA), s = sin(uA);
  vec2 p = uP + vec2(q.x*c-q.y*s, q.x*s+q.y*c);
  vUv = aPos*.5+.5; vQ = aPos*.5*uS;
  gl_Position = vec4(p/uRes*2.-1., 0., 1.); gl_Position.y = -gl_Position.y;
}`;
const FSO = `precision highp float; varying vec2 vUv, vQ; uniform sampler2D uTex; uniform vec2 uS; uniform float uMode, uAlpha, uLift;
void main(){
  if(uMode > 1.5){
    // Sombra de contacto: un rectángulo redondeado difuminado
    vec2 d = abs(vQ)-uS*.5/1.16+12.; float sd = length(max(d,0.))+min(max(d.x,d.y),0.)-12.;
    float a = (1.-smoothstep(-6., 16.+uLift*26., sd))*(.2-.07*uLift)*uAlpha;
    gl_FragColor = vec4(0.,0.,0.,a); return;
  }
  if(vUv.x < 0. || vUv.x > 1. || vUv.y < 0. || vUv.y > 1.) discard;
  vec4 t = texture2D(uTex, vUv);
  vec3 c = t.rgb;
  float flag = 1.;
  if(uMode > .5){
    // Negativo con su máscara naranja; el canal alfa lo marca para el cuentahílos
    vec2 f = vec2(mod(vUv.x*1000.-22., 242.), vUv.y*260.-44.);
    float film = step(0., f.x)*step(f.x, 230.)*step(0., f.y)*step(f.y, 172.)*step(22., vUv.x*1000.)*step(vUv.x*1000., 978.);
    vec3 neg = vec3(.86,.5,.26)*(1.-c*.82)+vec3(.03,.02,.01);
    float hole = step(.9, c.r)*step(.88, c.b)*(1.-film);          // perforaciones: se ve la mesa
    float txt = step(.6, c.r)*(1.-hole)*(1.-film);                 // rótulo del borde
    c = mix(mix(vec3(.6,.3,.12), vec3(.95,.7,.36), txt), neg, film);
    if(hole > .5) discard;
    // La tira se pinta opaca: su alfa no es cobertura, es la marca de negativo
    gl_FragColor = vec4(c, 1.-film); return;
  }
  float a = t.a*uAlpha;
  gl_FragColor = vec4(c*a, a);
}`;
const FSTABLE = `precision highp float; varying vec2 vUv; uniform vec2 uRes; uniform float uNight;
${GL_COMMON}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), p = uv*uRes;
  // Metacrilato retroiluminado: muy blanco en el centro, cae hacia los bordes
  float v = length((uv-.5)*vec2(1.,.9));
  vec3 c = mix(vec3(1.,.998,.985), vec3(.9,.895,.87), smoothstep(.2,.85,v));
  c *= mix(1., .16, uNight*smoothstep(.15,.95,v)) * mix(1., .9, uNight);
  vec2 g = abs(fract(p/88.)-.5)*88.;
  c *= 1.-.035*(1.-smoothstep(0.,1.2,min(g.x,g.y)));
  c *= 1.-.02*vn(p*.6);
  gl_FragColor = vec4(c, 1.);
}`;
const FSPOST = `precision highp float; varying vec2 vUv; uniform sampler2D uScene; uniform vec2 uRes, uL; uniform float uR, uM, uOn, uNight;
vec4 sc(vec2 px){ return texture2D(uScene, vec2(px.x, uRes.y-px.y)/uRes); }
vec3 dev(vec4 s){ // dentro de la lupa, el negativo se revela
  vec3 pos = clamp((1.-(s.rgb-vec3(.03,.02,.01))/vec3(.86,.5,.26))/.82, 0., 1.);
  return mix(pos, s.rgb, smoothstep(.2,.8,s.a));
}
void main(){
  vec2 p = vec2(vUv.x, 1.-vUv.y)*uRes;
  vec3 col = sc(p).rgb;
  vec2 d = p-uL; float r = length(d), R = uR*uOn;
  if(uOn > .01){
    // Sombra de la lupa sobre la mesa
    col *= 1.-.2*(1.-smoothstep(R*.98, R*1.22, length(d-vec2(R*.05, R*.09))))*uOn;
    if(r < R){
      float t = r/R, k = 1.-.24*(1.-t*t);          // lente gruesa: más aumento en el centro
      vec2 q = d/uM*k/(1.-.24)*.82;
      vec2 ca = normalize(d+1e-4)*t*t*t*R*.045;
      vec3 in_ = vec3(dev(sc(uL+q+ca)).r, dev(sc(uL+q)).g, dev(sc(uL+q-ca*.8)).b);
      in_ *= 1.-.5*smoothstep(.86, 1., t);
      // Retícula del cuentahílos
      float tick = step(abs(d.y), .7)*step(abs(d.x), R*.62) + step(abs(d.x), .7)*step(abs(d.y), R*.1)
        + step(abs(fract(d.x/(R*.062)+.5)-.5)*R*.062, .6)*step(abs(d.y), R*.045)*step(abs(d.x), R*.62);
      in_ = mix(in_, vec3(.06), min(tick,1.)*.75);
      float hl = smoothstep(.55, .0, length(d/R-vec2(-.42,-.5)))*.1;
      col = in_+hl;
    }
    // Aro metálico
    float ring = smoothstep(R*.955, R*.975, r)*(1.-smoothstep(R*1.03, R*1.05, r));
    float sh = .5+.5*dot(normalize(d+1e-4), normalize(vec2(-.55,-.83)));
    col = mix(col, mix(vec3(.05), vec3(.5), sh*sh*sh), ring*uOn);
  }
  gl_FragColor = vec4(col, 1.);
}`;

export function mountMesa(root) {
  const narrow0 = isNarrow();
  const { el, canvas, $ } = shell(root, 'mesa', {
    kicker: 'Mesa de luz · cuentahílos <b id="ms-x">×2.0</b>',
    hint: narrow0 ? 'Arrastra y lanza las diapositivas · toca una para abrirla' : 'Arrastra y lanza · la rueda cambia el aumento · un clic abre la pieza',
    html: `${secLinks('ms__secs')}<p class="ms__cap" id="ms-cap" aria-live="polite"></p>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), PO = prog(gl, VSO, FSO), PT = prog(gl, VS, FSTABLE), PP = prog(gl, VS, FSPOST);
  let scene = null, alive = true;
  const objs = [];
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => { scene?.free(); scene = target(gl, s.cw, s.ch); } });

  // Reparto sobre la mesa: dos o tres filas sueltas, cada una con su giro
  const size = () => clamp(Math.min(st.W, st.H) * (st.narrow ? .3 : .215), 104, 200);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const place = () => {
    const s = size(), n = ITEMS.length, cols = st.narrow ? 3 : Math.min(6, Math.ceil(n / 2)), rows = Math.ceil(n / cols);
    const x0 = st.W * (st.narrow ? .08 : .1), x1 = st.W * (st.narrow ? .92 : .86), y0 = st.H * (st.narrow ? .2 : .27), y1 = st.H * (st.narrow ? .58 : .6);
    objs.forEach((o, i) => {
      if (o.strip) { o.w = s * 2.6; o.h = s * 2.6 * .26; o.x = st.W * (st.narrow ? .5 : .62); o.y = st.H * (st.narrow ? .74 : .84); o.a = -.05; return; }
      const c = i % cols, r = Math.floor(i / cols);
      o.w = o.h = s;
      o.x = x0 + (x1 - x0) * (cols > 1 ? c / (cols - 1) : .5) + (rnd() - .5) * s * .35 + (r % 2 ? s * .22 : 0);
      o.y = y0 + (y1 - y0) * (rows > 1 ? r / (rows - 1) : .5) + (rnd() - .5) * s * .3;
      o.a = (rnd() - .5) * .5;
    });
  };
  ITEMS.forEach((it, i) => objs.push({ it, tex: texture(gl, slideCanvas(it, null)), x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, w: 1, h: 1, grow: reduced ? 1 : 0, delay: .25 + i * .07, lift: 0 }));
  const strip = { strip: true, it: { title: 'disasterIDego', sub: 'Tira de negativos · míralos con la lupa', href: '#/design', sec: 'design', n: '' }, tex: texture(gl, stripCanvas([])), x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, w: 1, h: 1, grow: reduced ? 1 : 0, delay: 1.05, lift: 0 };
  objs.push(strip);
  place();
  const put = (o, c) => { if (!alive) return; gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
  const fonts = document.fonts?.load("400 22px 'Syne Mono'").catch(() => {}) || Promise.resolve();
  objs.forEach(o => { if (o.strip) return; Promise.all([loadImage(o.it.src).catch(() => null), fonts]).then(([im]) => put(o, slideCanvas(o.it, im))); });
  Promise.all([...STRIP.map(s => loadImage(s).catch(() => null)), fonts]).then(r => put(strip, stripCanvas(r.slice(0, 4))));
  el.classList.add('is-ready');
  let lastW = st.W;
  const onResize = () => { if (Math.abs(st.W - lastW) > 80) { lastW = st.W; seed = 7; place(); } };
  addEventListener('resize', onResize, { passive: true });

  // Puntero y agarre
  let px = st.W / 2, py = st.H / 2, has = false, type = 'mouse', grab = null, gx = 0, gy = 0, moved = 0, downAt = 0, lx = st.W / 2, ly = st.H / 2, lon = 0, mag = 2, hover = null;
  const local = (o, x, y) => { const dx = x - o.x, dy = y - o.y, c = Math.cos(-o.a), s = Math.sin(-o.a); return [dx * c - dy * s, dx * s + dy * c]; };
  const hit = (x, y) => { for (let i = objs.length - 1; i >= 0; i--) { const o = objs[i], [u, v] = local(o, x, y); if (Math.abs(u) < o.w / 2 && Math.abs(v) < o.h / 2) return o; } return null; };
  const at = e => { const b = el.getBoundingClientRect(); px = e.clientX - b.left; py = e.clientY - b.top; type = e.pointerType || 'mouse'; has = true; };
  const dn = e => {
    if (e.button || e.target.closest('a,button')) return;
    at(e); const o = hit(px, py);
    if (o) { grab = o; [gx, gy] = local(o, px, py); moved = 0; downAt = performance.now(); objs.splice(objs.indexOf(o), 1); objs.push(o); try { el.setPointerCapture(e.pointerId); } catch {} el.classList.add('is-grab'); }
  };
  const mv = e => { const ox = px, oy = py; at(e); if (grab) moved += Math.hypot(px - ox, py - oy); };
  const up = e => {
    if (!grab) return;
    const o = grab; grab = null; el.classList.remove('is-grab');
    if (e.type === 'pointerup' && moved < 7 && performance.now() - downAt < 450) location.hash = o.it.href;
  };
  el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const onLeave = () => { if (type === 'mouse') has = false; };
  el.addEventListener('pointerleave', onLeave);
  const xEl = $('#ms-x'), cap = $('#ms-cap');
  const onWheel = e => { e.preventDefault(); mag = clamp(mag * Math.exp(-e.deltaY * .0016), 1.4, 4.5); xEl.textContent = `×${mag.toFixed(1)}`; };
  el.addEventListener('wheel', onWheel, { passive: false });

  let magS = 2, T = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .033); T += dt;
    if (!scene) return;
    const { W, H } = st;
    // Física: muelle en el punto de agarre (tirar de una esquina hace girar), rozamiento y bordes
    let energy = 0;
    for (const o of objs) {
      o.grow = T > o.delay ? damp(o.grow, 1, 9, dt) : o.grow;
      const I = (o.w * o.w + o.h * o.h) / 12;
      if (o === grab) {
        const c = Math.cos(o.a), s = Math.sin(o.a), rx = gx * c - gy * s, ry = gx * s + gy * c;
        const wx = o.x + rx, wy = o.y + ry, vgx = o.vx - o.va * ry, vgy = o.vy + o.va * rx;
        const fx = (px - wx) * 260 - vgx * 24, fy = (py - wy) * 260 - vgy * 24;
        o.vx += fx * dt; o.vy += fy * dt; o.va += (rx * fy - ry * fx) / I * dt;
        o.va *= Math.exp(-5 * dt);
      } else { const f = Math.exp(-3.4 * dt); o.vx *= f; o.vy *= f; o.va *= Math.exp(-3.8 * dt); }
      o.lift = damp(o.lift, o === grab ? 1 : 0, 10, dt);
      o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.va * dt;
      const m = Math.min(o.w, o.h) * .3;
      if (o.x < m) { o.x = m; o.vx = Math.abs(o.vx) * .45; } else if (o.x > W - m) { o.x = W - m; o.vx = -Math.abs(o.vx) * .45; }
      if (o.y < m + 50) { o.y = m + 50; o.vy = Math.abs(o.vy) * .45; } else if (o.y > H - m) { o.y = H - m; o.vy = -Math.abs(o.vy) * .45; }
      energy += Math.hypot(o.vx, o.vy);
    }
    // Choques: la que viene con velocidad empuja a la que encuentra
    for (let i = 0; i < objs.length; i++) for (let j = i + 1; j < objs.length; j++) {
      const a = objs[i], b = objs[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, r = (Math.min(a.w, a.h) + Math.min(b.w, b.h)) * .36;
      if (d > r) continue;
      const nx = dx / d, ny = dy / d, rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rel > -30) continue;
      const jx = -rel * .62;
      if (a !== grab) { a.vx -= jx * nx; a.vy -= jx * ny; a.va -= jx * .0022 * (nx * (py - a.y) > 0 ? 1 : -1); }
      if (b !== grab) { b.vx += jx * nx; b.vy += jx * ny; b.va += jx * .0022 * ((i + j) % 2 ? 1 : -1); }
    }
    // Cuentahílos
    const show = has && !grab && (type === 'mouse' || true) && !(type !== 'mouse' && !has);
    lon = damp(lon, show ? 1 : 0, 9, dt); lx = damp(lx, px, 16, dt); ly = damp(ly, type === 'mouse' ? py : py - 96, 16, dt);
    magS = damp(magS, mag, 8, dt);
    const h = grab || (has ? hit(px, py) : null);
    if (h !== hover) { hover = h; cap.innerHTML = h ? `<i style="background:${DOT[h.it.sec]}"></i><b>${h.it.n ? `${h.it.n} ` : ''}${esc(h.it.title)}</b><span>${esc(h.it.sub)}</span>` : ''; cap.classList.toggle('is-on', !!h); el.classList.toggle('is-over', !!h); }
    if (h) { const off = st.narrow ? 90 : 128, cyp = ly + off > H - 44 ? ly - off - 30 : ly + off; cap.style.transform = `translate3d(${clamp(lx, 150, W - 150).toFixed(1)}px,${cyp.toFixed(1)}px,0) translateX(-50%)`; }

    // Escena a textura
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.f); gl.viewport(0, 0, st.cw, st.ch);
    gl.disable(gl.BLEND);
    Q.bind(); gl.useProgram(PT.p); gl.uniform2f(PT.u.uRes, W, H); gl.uniform1f(PT.u.uNight, night() ? 1 : 0); Q.draw();
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(PO.p);
    gl.uniform2f(PO.u.uRes, W, H);
    for (const o of objs) {
      if (o.grow < .01) continue;
      const g = .86 + .14 * o.grow + o.lift * .045;
      // sombra
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.uniform2f(PO.u.uP, o.x + 3 + o.lift * 8, o.y + 5 + o.lift * 14); gl.uniform2f(PO.u.uS, o.w * 1.16, o.h * 1.16); gl.uniform1f(PO.u.uA, o.a); gl.uniform1f(PO.u.uGrow, g);
      gl.uniform1f(PO.u.uMode, 2); gl.uniform1f(PO.u.uAlpha, o.grow); gl.uniform1f(PO.u.uLift, o.lift);
      Q.draw();
      // pieza: el alfa del lienzo guarda la marca de «negativo» (0) frente a todo lo demás (1)
      if (o.strip) gl.disable(gl.BLEND); else gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      bindTex(gl, 0, o.tex, PO.u.uTex);
      gl.uniform2f(PO.u.uP, o.x, o.y); gl.uniform2f(PO.u.uS, o.w, o.h); gl.uniform1f(PO.u.uMode, o.strip ? 1 : 0); gl.uniform1f(PO.u.uAlpha, o.grow);
      Q.draw();
      if (o.strip) gl.enable(gl.BLEND);
    }
    gl.disable(gl.BLEND);
    // Pantalla, con la lupa
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch);
    gl.useProgram(PP.p); bindTex(gl, 0, scene.t, PP.u.uScene);
    gl.uniform2f(PP.u.uRes, W, H); gl.uniform2f(PP.u.uL, lx, ly); gl.uniform1f(PP.u.uR, st.narrow ? 74 : 112); gl.uniform1f(PP.u.uM, magS); gl.uniform1f(PP.u.uOn, lon); gl.uniform1f(PP.u.uNight, night() ? 1 : 0);
    Q.draw();
    pulse.v = clamp(energy / 3000, 0, 1.2); pulse.raw = energy;
  });
  return () => {
    alive = false; stop(); st.destroy();
    el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    el.removeEventListener('pointerleave', onLeave); el.removeEventListener('wheel', onWheel); removeEventListener('resize', onResize);
    pulse.v = 0; pulse.raw = 0;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
