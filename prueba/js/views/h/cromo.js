// HOME · Cromo que te refleja. El logotipo 3D (esculpido en Blender) es un espejo: lo que
// refleja no es un estudio vacío sino una sala forrada con tu trabajo, que gira contigo.
// Con el scroll se funde, y el metal líquido escribe el nombre de cada sección; cada
// palabra refleja la pared de su sección. El cursor arrastra gotas del mismo cromo.
import { PROJECTS, CONTENT } from '../../data.js';
import { getGL, ticker, damp, clamp, lerp, reduced, isNarrow, loadImage, texture, opt } from '../../lib.js';
import { createLiquid } from '../../liquid.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, pointer, target, canFloat, prog, quad, VS, bindTex, posterOf, SECTIONS, GL_COMMON, night, pad } from './kit.js';

const WORDS = ['DISASTERDIEGO', ...SECTIONS.map(s => s.label.toUpperCase())];
const STEP = 640;
// Cuatro paredes, una por sección, tres piezas en cada una
const WALLS = [
  PROJECTS.advertising.slice(0, 3).map(p => opt(p.cover, 900)),
  ['disc', 'mask', 'tribal'].map(n => `../assets/id/${n}.webp`),
  [posterOf(CONTENT[0].src, 700), posterOf(CONTENT[1].src, 900), '../assets/id/tunnel.webp'],
  ['../assets/home/clean.webp', '../assets/home/top.webp', '../assets/home/under.webp'],
];

const ENVT = `
uniform sampler2D uEnv; uniform float uEnvYaw, uEnvPit;
vec3 envT(vec3 r, float lod){
  float c = cos(uEnvPit), s = sin(uEnvPit); r = vec3(r.x, r.y*c-r.z*s, r.y*s+r.z*c);
  c = cos(uEnvYaw); s = sin(uEnvYaw); r = vec3(r.x*c+r.z*s, r.y, -r.x*s+r.z*c);
  vec2 uv = vec2(atan(r.x, r.z)/6.28318+.5, .5-asin(clamp(r.y,-1.,1.))/3.14159);
  return texture2D(uEnv, uv, lod).rgb;
}`;
const FS_BLUR = `precision highp float; varying vec2 vUv; uniform sampler2D uSrc; uniform vec2 uDir;
void main(){ float s = texture2D(uSrc, vUv).r*.227;
  s += (texture2D(uSrc, vUv+uDir*1.385).r+texture2D(uSrc, vUv-uDir*1.385).r)*.316;
  s += (texture2D(uSrc, vUv+uDir*3.231).r+texture2D(uSrc, vUv-uDir*3.231).r)*.0703;
  gl_FragColor = vec4(s,s,s,1.); }`;
// Metal líquido en pantalla: la altura sale de las letras suavizadas, del charco que deja
// la figura al fundirse y de las gotas del cursor
const FS_LIQ = `precision highp float; varying vec2 vUv;
uniform sampler2D uMA, uMB, uDye; uniform vec2 uRes, uHPx, uPour; uniform float uVA, uM, uT, uNight, uFluid, uBlob;
${GL_COMMON}
${ENVT}
float H0(vec2 uv){
  float a = texture2D(uMA, uv).r, b = texture2D(uMB, uv).r;
  float m = uM*uM*(3.-2.*uM), mid = sin(3.14159*uM);
  vec2 q = (uv-uPour)*vec2(uVA,1.);
  float wob = fbm(uv*vec2(uVA,1.)*5.+vec2(0.,uT*.22))-.5;
  return mix(a, b, m) + mid*(wob*.62 + exp(-dot(q,q)/(uBlob*uBlob))*.75);
}
float H(vec2 uv){
  float h = H0(uv);
  if(uFluid > .5) h += smoothstep(.12, .9, texture2D(uDye, vec2(uv.x, 1.-uv.y)).r)*.9;
  return h;
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  float m0 = H(uv);
  vec2 e = uHPx*1.6;
  vec2 g = vec2(H(uv+vec2(e.x,0.))-H(uv-vec2(e.x,0.)), H(uv+vec2(0.,e.y))-H(uv-vec2(0.,e.y)))/(2.*e*uRes);
  float gn = length(g)+1e-5, sd = (m0-.5)/gn, inside = clamp(sd/1.3+.5, 0., 1.);
  vec3 paper = mix(PAPER, vec3(.067,.067,.065), uNight);
  paper *= 1.-.03*vn(uv*uRes*.5);
  // Sombra del metal sobre el papel
  vec2 so = uv-vec2(.006,.014);
  float sh = smoothstep(.45, .62, H(so))*(1.-inside);
  paper *= 1.-sh*mix(.26, .5, uNight);
  // Lomo redondeado: la pendiente de la altura inclina la normal
  float k = 1.-smoothstep(0., uRes.y*.03, sd);
  vec3 N = normalize(vec3(-g*uRes.y*.06*(.2+.8*k), 1.)); N.y = -N.y;
  // Pequeñas ondas: el metal aún está blando
  N.xy += (vec2(vn(uv*vec2(uVA,1.)*9.+uT*.3), vn(uv*vec2(uVA,1.)*9.+7.-uT*.3))-.5)*.16;
  N = normalize(N);
  vec3 r = reflect(vec3(0.,0.,-1.), N);
  vec3 c = envT(r, 2.2);
  c = c*.96+.02;
  c += pow(max(dot(N, normalize(vec3(-.4,.6,.7))), 0.), 60.)*.5;
  gl_FragColor = vec4(mix(paper, c, inside), 1.);
}`;
const VS_HEAD = `attribute vec3 aPos, aNor; attribute float aAo;
uniform mat3 uRot; uniform vec2 uScale, uOff; uniform float uExt, uPersp, uT, uMelt, uWob;
varying vec3 vN, vP; varying float vAo;
void main(){
  vec3 p = aPos*uExt, n = aNor;
  // Se funde de abajo arriba: cada punto cede cuando le toca, se descuelga y se abre
  float h = clamp(p.y*.5+.5, 0., 1.), w = sin(p.x*2.6+p.z*1.9+1.)*.5+.5;
  float t = clamp(uMelt*2.1 - h*.8 - w*.3, 0., 1.); t = t*t*(3.-2.*t);
  p += n*sin(p.y*8.+p.x*3.+uT*7.)*.014*(uWob + uMelt*(1.-uMelt)*2.5);
  float floorY = -1.02;
  p.xz *= 1.+t*(.22+w*.3)*(1.-smoothstep(.55,1.,uMelt));
  p.y = mix(p.y, floorY + (1.-t)*.0, t) - (1.-t)*uMelt*.12*(1.-h);
  p.xz *= 1.-smoothstep(.72, 1., uMelt)*.97;
  n = normalize(mix(n, vec3(n.x*.3, 1., n.z*.3), t*.9));
  p = uRot*p; vN = uRot*n; vP = p; vAo = aAo;
  float pw = 1.-p.z*uPersp;
  gl_Position = vec4(p.xy*uScale + uOff*pw, -p.z*.5*pw, pw);
}`;
const FS_HEAD = `precision highp float; uniform float uPersp, uMelt; varying vec3 vN, vP; varying float vAo;
${ENVT}
void main(){
  vec3 n = normalize(vN), v = normalize(vec3(-vP.xy*uPersp, 1.));
  if(!gl_FrontFacing) n = -n;
  vec3 r = reflect(-v, n);
  vec3 c = envT(r, .0)*.95+.03;
  c *= mix(1., vAo, .5*(1.-uMelt));
  c += pow(max(dot(n, normalize(vec3(-.4,.6,.7))), 0.), 70.)*.55;
  c = mix(c, vec3(1.), pow(1.-max(dot(n,v),0.), 5.)*.22);
  gl_FragColor = vec4(c, 1.);
}`;

export function mountCromo(root) {
  const { el, canvas, $, $$ } = shell(root, 'cromo', {
    gesture: 'y',
    kicker: 'Cromo · refleja la sala de tu trabajo',
    hint: isNarrow() ? 'Desliza: el cromo se funde y escribe cada sección' : 'Rueda: el cromo se funde y escribe cada sección · mueve el cursor y cambia el reflejo · clic para entrar',
    html: `<div class="cr__meta" id="cr-meta"><p><b id="cr-n">00</b><i>/ 04</i></p><a id="cr-go" href="#/" data-cursor-ui hidden>Entrar →</a></div>
      <ol class="cr__idx" id="cr-idx">${WORDS.map((w, i) => `<li><button type="button" data-i="${i}" data-cursor-ui aria-label="${i ? SECTIONS[i - 1].label : 'Inicio'}">${pad(i)}</button></li>`).join('')}</ol>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat'); el.insertAdjacentHTML('afterbegin', '<p class="cb__word display" style="top:50%">disasterdiego</p>'); return () => {}; }
  const Q = quad(gl), PL = prog(gl, VS, FS_LIQ), PB = prog(gl, VS, FS_BLUR), PH = prog(gl, VS_HEAD, FS_HEAD, ['aPos', 'aNor', 'aAo']);
  let liquid = null;
  if (canFloat(gl)) { try { liquid = createLiquid(gl, { dyeLife: 1.1, velLife: .6, vorticity: 5, tension: .5, viscosity: .32 }); } catch { liquid = null; } }
  let alive = true;

  // Sala: cielo de focos, horizonte negro, suelo de papel y las piezas en las paredes
  const EW = isNarrow() ? 2048 : 4096, EH = EW / 2;
  const room = document.createElement('canvas'); room.width = EW; room.height = EH;
  const rx = room.getContext('2d');
  const envTex = texture(gl, null);
  const pxr = EW / (Math.PI * 2);
  const slots = [];
  WALLS.forEach((wall, wi) => wall.forEach((src, k) => slots.push({ src, az: wi * Math.PI / 2 + (k - 1) * .515, img: null })));
  const paintRoom = () => {
    const g = rx.createLinearGradient(0, 0, 0, EH);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.2, '#e9e7e1'); g.addColorStop(.36, '#8d8b86'); g.addColorStop(.5, '#6f6d69');
    g.addColorStop(.515, '#0c0c0c'); g.addColorStop(.6, '#0c0c0c'); g.addColorStop(.66, '#cfcdc6'); g.addColorStop(1, '#f1f0ea');
    rx.fillStyle = g; rx.fillRect(0, 0, EW, EH);
    // Focos de techo: tiras blancas
    rx.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) rx.fillRect((i + .18) / 6 * EW, EH * .1, EW / 6 * .64, EH * .1);
    for (const s of slots) {
      const cx = ((s.az / (Math.PI * 2) + .5) % 1) * EW, w = .485 * pxr, h = 1.15 * pxr, y = EH * .5 - h * .6;
      const draw = x0 => {
        rx.fillStyle = '#0b0b0b'; rx.fillRect(x0 - w / 2 - EW / 500, y - EW / 500, w + EW / 250, h + EW / 250);
        if (s.img) { const im = s.img, sc = Math.max(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * sc, dh = im.naturalHeight * sc; rx.save(); rx.beginPath(); rx.rect(x0 - w / 2, y, w, h); rx.clip(); rx.drawImage(im, x0 - dw / 2, y + (h - dh) / 2, dw, dh); rx.restore(); }
        else { rx.fillStyle = '#d8d6cf'; rx.fillRect(x0 - w / 2, y, w, h); }
      };
      draw(cx); if (cx < w) draw(cx + EW); if (cx > EW - w) draw(cx - EW);
    }
    gl.bindTexture(gl.TEXTURE_2D, envTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, room);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  paintRoom();
  let dirty = 0;
  slots.forEach(s => loadImage(s.src).then(im => { if (!alive) return; s.img = im; clearTimeout(dirty); dirty = setTimeout(() => alive && paintRoom(), 120); }).catch(() => {}));

  // Figura
  let head = null;
  Promise.all([fetch('../assets/3d/head.json').then(r => r.json()), fetch('../assets/3d/head.bin').then(r => r.arrayBuffer())]).then(([meta, buf]) => {
    if (!alive) return;
    const n = meta.verts, mk = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
    head = { meta, p: mk(new Int16Array(buf, 0, n * 3)), n: mk(new Int8Array(buf, n * 6, n * 3)), a: mk(new Uint8Array(buf, n * 9, n)), i: gl.createBuffer() };
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, head.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(buf, meta.idxOffset, meta.tris * 3), gl.STATIC_DRAW);
    Q.bind();
  }).catch(() => {});

  // Letras de cada estado, suavizadas
  const masks = WORDS.map(() => null), raw = texture(gl, null);
  let tmp = null, mw = 0, mh = 0;
  const build = s => {
    const w = Math.min(1600, Math.round(s.W * Math.min(s.dpr, 1.25))), h = Math.max(2, Math.round(w * s.H / s.W)), k = w / s.W;
    if (w !== mw || h !== mh) { masks.forEach((m, i) => { m?.free(); masks[i] = target(gl, w, h); }); tmp?.free(); tmp = target(gl, w, h); mw = w; mh = h; }
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    WORDS.forEach((word, i) => {
      x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
      x.font = "400 100px 'Syne Mono', monospace";
      const lines = s.narrow && word.length > 7 ? (i === 0 ? ['DISASTER', 'DIEGO'] : [word.slice(0, 6), word.slice(6)]) : [word];
      const adv = Math.max(...lines.map(l => x.measureText(l).width)) / 100;
      let fs = w * (s.narrow ? .9 : .88) / adv;
      fs = Math.min(fs, i === 0 ? (s.narrow ? h * .1 : w * .21) : h * (s.narrow ? .2 : .4));
      x.font = `400 ${fs}px 'Syne Mono', monospace`;
      x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = x.strokeStyle = '#fff'; x.lineJoin = x.lineCap = 'round'; x.lineWidth = fs * (i === 0 ? .05 : .075);
      const lh = fs * .82, cy = i === 0 ? h * (s.narrow ? .74 : .8) : h * .52, y0 = cy - (lines.length - 1) * lh / 2 + fs * .33;
      lines.forEach((l, j) => { x.strokeText(l, w / 2, y0 + j * lh); x.fillText(l, w / 2, y0 + j * lh); });
      gl.bindTexture(gl.TEXTURE_2D, raw); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.useProgram(PB.p); gl.viewport(0, 0, w, h);
      const r = Math.max(1.4, fs * (i === 0 ? .014 : .017));
      gl.bindFramebuffer(gl.FRAMEBUFFER, tmp.f); bindTex(gl, 0, raw, PB.u.uSrc); gl.uniform2f(PB.u.uDir, r / w, 0); Q.draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, masks[i].f); bindTex(gl, 0, tmp.t, PB.u.uSrc); gl.uniform2f(PB.u.uDir, 0, -r / h); Q.draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, tmp.f); bindTex(gl, 0, masks[i].t, PB.u.uSrc); gl.uniform2f(PB.u.uDir, r / w, r / h); Q.draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, masks[i].f); bindTex(gl, 0, tmp.t, PB.u.uSrc); gl.uniform2f(PB.u.uDir, -r / w, r / h); Q.draw();
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => { if (liquid) { liquid.resize(s.W, s.H); if (!liquid.ok) { liquid.destroy(); liquid = null; } } Q.bind(); build(s); } });
  document.fonts?.load("400 100px 'Syne Mono'").then(() => { if (alive) { Q.bind(); build(st); el.classList.add('is-ready'); } }).catch(() => el.classList.add('is-ready'));
  const ptr = pointer(el);

  const N = WORDS.length;
  const go = () => { const i = Math.round(flow.pos / STEP); if (i >= 1) location.hash = `#/${SECTIONS[i - 1].id}`; };
  const flow = createFlow(el, { axis: 'y', stiffness: 4.6, step: STEP, min: 0, max: (N - 1) * STEP, snap: t => Math.round(t / STEP) * STEP,
    onTap: e => { if (!e.target.closest('a,button')) go(); } });
  $('#cr-idx').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) flow.to(+b.dataset.i * STEP); });
  const nEl = $('#cr-n'), goEl = $('#cr-go'), dots = $$('#cr-idx button');
  let shown = -1, yaw = reduced ? 0 : -2.4, yv = 0, pit = .3, envYaw = 0, lx = 0, ly = 0, started = false, grow = reduced ? 1 : 0;
  const rot = new Float32Array(9);
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    if (!masks[0]) return;
    const vel = flow.update(dt), s = clamp(flow.pos / STEP, 0, N - 1), a = Math.min(N - 2, Math.floor(s)), m = s - a, near = Math.round(s);
    if (near !== shown) { shown = near; nEl.textContent = pad(near); goEl.hidden = near === 0; if (near) goEl.href = `#/${SECTIONS[near - 1].id}`; dots.forEach((d, i) => d.classList.toggle('is-on', i === near)); el.classList.toggle('is-word', near > 0); }
    const p = ptr.update(dt, 20), { W, H } = st, has = p.has && (p.type === 'mouse' ? p.seen > 0 : p.down);
    const mx = has ? p.x / W - .5 : Math.sin(t * .5) * .3, my = has ? p.y / H - .5 : Math.cos(t * .4) * .2;
    if (liquid) {
      if (has) {
        if (!started) { lx = p.x; ly = p.y; started = true; }
        liquid.splat(lx / W, ly / H, p.x / W, p.y / H, p.vx * .4, p.vy * .4, .017 + Math.min(p.speed / 4000, .02), p.speed > 120 ? .95 : 0, W);
        lx = p.x; ly = p.y;
      } else started = false;
      liquid.step(dt); Q.bind();
    }
    // La sala gira hasta poner detrás de ti la pared de la sección; el cursor la mueve
    const wall = Math.max(0, s - 1), envGoal = -wall * Math.PI / 2 + (s < 1 ? t * .06 * (1 - s) : 0) - mx * .9;
    envYaw = damp(envYaw, envGoal, 3.2, dt);
    const melt = clamp(s, 0, 1);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const U = PL.u; gl.useProgram(PL.p);
    bindTex(gl, 0, masks[a].t, U.uMA); bindTex(gl, 1, masks[a + 1].t, U.uMB); bindTex(gl, 3, envTex, U.uEnv);
    if (liquid) bindTex(gl, 2, liquid.dye, U.uDye);
    gl.uniform1f(U.uFluid, liquid ? 1 : 0);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uHPx, 1 / mw, 1 / mh);
    const headY = st.narrow ? .2 : .2, headS = (st.narrow ? .36 : .5) * (.2 + .8 * grow);
    // El charco nace al pie de la figura y viaja al centro
    const baseY = (1 - (headY - headS)) / 2;
    gl.uniform2f(U.uPour, .5, a === 0 ? lerp(baseY, .52, m * m) : .52);
    gl.uniform1f(U.uBlob, a === 0 ? lerp(.05, .2, Math.sin(Math.PI * m)) : .16);
    gl.uniform1f(U.uVA, W / H); gl.uniform1f(U.uM, m); gl.uniform1f(U.uT, t); gl.uniform1f(U.uNight, night() ? 1 : 0);
    gl.uniform1f(U.uEnvYaw, envYaw); gl.uniform1f(U.uEnvPit, my * .5);
    Q.draw();
    // Figura: mira al cursor con un muelle y, al fundirse, se retuerce
    grow = damp(grow, 1, 3, dt);
    const goalYaw = mx * 1.0 + melt * 1.6;
    yv += ((goalYaw - yaw) * 40 - yv * 8) * dt; yaw += yv * dt;
    pit = damp(pit, my * .5, 6, dt);
    if (head && melt < .995) {
      const UH = PH.u; gl.useProgram(PH.p);
      gl.enable(gl.DEPTH_TEST);
      gl.bindBuffer(gl.ARRAY_BUFFER, head.p); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, head.n); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, head.a); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, true, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, head.i);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pit), sx = Math.sin(pit);
      rot.set([cy, sx * sy, cx * sy, 0, cx, -sx, -sy, sx * cy, cx * cy]);
      gl.uniformMatrix3fv(UH.uRot, false, rot);
      gl.uniform2f(UH.uScale, headS / (W / H), headS); gl.uniform2f(UH.uOff, 0, headY);
      gl.uniform1f(UH.uExt, head.meta.ext); gl.uniform1f(UH.uPersp, .22); gl.uniform1f(UH.uT, t); gl.uniform1f(UH.uMelt, melt); gl.uniform1f(UH.uWob, Math.min(1, Math.abs(yv) / 14));
      bindTex(gl, 3, envTex, UH.uEnv); gl.uniform1f(UH.uEnvYaw, envYaw); gl.uniform1f(UH.uEnvPit, my * .5);
      gl.drawElements(gl.TRIANGLES, head.meta.tris * 3, gl.UNSIGNED_SHORT, 0);
      gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.disable(gl.DEPTH_TEST);
      Q.bind();
    }
    pulse.v = vel;
  });
  return () => { alive = false; clearTimeout(dirty); stop(); st.destroy(); ptr.destroy(); flow.destroy(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
