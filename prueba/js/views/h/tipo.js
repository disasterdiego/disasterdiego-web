// HOME · Tipografía líquida. El nombre, a pantalla completa, es una masa de líquido con
// tensión: el cursor lo empuja, lo estira y le arranca gotas, y un muelle lo devuelve a
// su forma con un rebote. Dentro de las letras corre el trabajo; cada sección cambia lo
// que llevan dentro.
import { CONTENT } from '../../data.js';
import { getGL, ticker, damp, clamp, reduced, isNarrow, texture } from '../../lib.js';
import { createLiquid } from '../../liquid.js';
import { pulse } from '../../flow.js';
import { shell, stage, pointer, pair, target, canFloat, prog, quad, VS, bindTex, imageTex, videoSource, secLinks, SECTIONS, GL_COMMON, GL_SURF, night } from './kit.js';

const FILM = CONTENT.find(c => c.ratio === '16/9' && /\.mp4/.test(c.src))?.src;
const VERT = CONTENT.find(c => c.ratio === '9/16' && /\.mp4/.test(c.src))?.src;
// Qué llevan dentro las letras según la sección que señalas
const FILL = {
  advertising: { video: FILM, img: SECTIONS[0].img, name: 'Monidero · film' },
  design: { img: '../assets/id/tunnel.webp', name: 'disasterIDego · identidad' },
  content: { video: VERT, img: SECTIONS[2].img, name: 'Monidero · reel' },
  about: { img: '../assets/home/top.webp', name: 'Retrato' },
};

const FS_BLUR = `precision highp float; varying vec2 vUv; uniform sampler2D uSrc; uniform vec2 uDir;
void main(){ float s = texture2D(uSrc, vUv).r*.227;
  s += (texture2D(uSrc, vUv+uDir*1.385).r+texture2D(uSrc, vUv-uDir*1.385).r)*.316;
  s += (texture2D(uSrc, vUv+uDir*3.231).r+texture2D(uSrc, vUv-uDir*3.231).r)*.0703;
  gl_FragColor = vec4(s,s,s,1.); }`;
// Desplazamiento con muelle: xy = cuánto se ha movido la tinta, zw = su velocidad.
// El fluido la empuja y la arrastra; el muelle la devuelve con rebote
const FS_DISP = `precision highp float; varying vec2 vUv;
uniform sampler2D uPrev, uVel; uniform vec2 uSim, uKick; uniform float uDt, uK, uC, uGain;
void main(){
  vec2 v = texture2D(uVel, vUv).xy/uSim;
  vec4 s = texture2D(uPrev, vUv - v*uDt);
  vec2 d = s.xy, w = s.zw;
  w += (-uK*d - uC*w + v*uGain + uKick)*uDt;
  d += w*uDt;
  gl_FragColor = vec4(clamp(d, -.09, .09), w);
}`;
const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uMask, uDisp, uDye, uA, uB;
uniform vec2 uRes, uHPx; uniform float uVA, uAA, uBA, uMix, uT, uNight, uFluid;
${GL_COMMON}
float H(vec2 uv){
  vec2 g = vec2(uv.x, 1.-uv.y);
  vec2 d = texture2D(uDisp, g).xy; d.y = -d.y;
  float m = texture2D(uMask, uv - d).r;
  float loose = uFluid > .5 ? texture2D(uDye, g).r : 0.;
  return smoothstep(.0, 1., m)*1.02 + loose*.9;
}
${GL_SURF}
vec3 fill(vec2 uv){
  vec3 a = texture2D(uA, cover(uv, uVA, uAA, vec2(.5,.45))).rgb;
  vec3 b = texture2D(uB, cover(uv, uVA, uBA, vec2(.5,.45))).rgb;
  // El relleno nuevo sube como un líquido que se vierte
  float k = smoothstep(-.12, .12, uMix*1.7-.35 - (1.-uv.y) + (fbm(vec2(uv.x*5., uT*.3))-.5)*.3);
  return mix(a, b, k);
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), px = 1./uRes;
  Surf s = surf(uv, .013);
  float bend = s.rim*s.rim;
  vec2 off = s.n*bend*s.band*.9*px;
  vec2 ca = s.n*(bend*.9+s.rim*.25)*5.*px;
  vec2 dsp = texture2D(uDisp, vUv).xy; dsp.y = -dsp.y;
  vec2 iu = uv - dsp*.35 + off;
  vec3 in_ = vec3(fill(iu+ca).r, fill(iu).g, fill(iu-ca*.8).b);
  in_ *= 1.-s.rim*.16;
  vec3 paper = mix(PAPER, vec3(.067,.067,.065), uNight);
  paper *= 1.-.035*vn(uv*uRes*.5);
  vec3 col = mix(paper, in_, s.inside);
  col = gloss(col, s, 1.15);
  gl_FragColor = vec4(col, 1.);
}`;

export function mountTipo(root) {
  const { el, canvas, $, $$ } = shell(root, 'tipo', {
    kicker: 'Art direction · Design · Content',
    hint: isNarrow() ? 'Arrastra el dedo por las letras' : 'Empuja las letras con el cursor · señala una sección para cambiar lo que llevan dentro',
    html: `${secLinks()}<p class="tp__now"><span>Dentro de las letras</span><b id="tp-now">${FILL.advertising.name}</b></p>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  const float = gl && canFloat(gl);
  if (!gl || !float) {
    el.classList.add('is-flat');
    el.insertAdjacentHTML('afterbegin', '<p class="cb__word display" style="top:46%">disasterdiego</p>');
    return () => {};
  }
  const Q = quad(gl), P = prog(gl, VS, FS), PB = prog(gl, VS, FS_BLUR), PD = prog(gl, VS, FS_DISP), U = P.u;
  let liquid = null;
  try { liquid = createLiquid(gl, { dyeLife: .75, velLife: .55, vorticity: 5, tension: .5, viscosity: .32 }); } catch { liquid = null; }
  let mask = null, tmp = null, disp = null, mw = 0, mh = 0, dw = 0, dh = 0, alive = true;
  const maskSrc = texture(gl, null);
  const secs = $('.hx__secs');

  // Las letras, engordadas para que quepa imagen dentro y suavizadas para que el borde
  // sea una superficie y no un recorte
  const drawMask = s => {
    const w = Math.min(1600, Math.round(s.W * Math.min(s.dpr, 1.25))), h = Math.max(2, Math.round(w * s.H / s.W));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    const k = w / s.W, gut = (s.narrow ? 14 : Math.max(22, s.W * .03)) * k;
    const lines = ['DISASTER', 'DIEGO'];
    x.font = "400 100px 'Syne Mono', monospace";
    const adv = x.measureText('DISASTER').width / 100;
    let fs = (w - gut * 2) / adv;
    const maxH = (s.H - (s.narrow ? 300 : 250)) * k / 1.62;
    fs = Math.min(fs, maxH);
    x.font = `400 ${fs}px 'Syne Mono', monospace`;
    x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineJoin = 'round'; x.lineCap = 'round'; x.lineWidth = fs * .085;
    const lh = fs * .8, total = lh * 2, top = (h - total) / 2 + (s.narrow ? -20 * k : 18 * k);
    const left = (w - x.measureText('DISASTER').width) / 2;
    lines.forEach((t, i) => { const y = top + lh * (i + 1) - fs * .08; x.strokeText(t, left, y); x.fillText(t, left, y); });
    // Hueco a la derecha de DIEGO: ahí van las secciones
    const dwid = x.measureText('DIEGO').width, full = x.measureText('DISASTER').width;
    if (s.narrow) { secs.style.setProperty('--sx', '14px'); secs.style.setProperty('--sy', `${(top + total) / k + 26}px`); secs.style.setProperty('--sw', `${s.W - 28}px`); }
    else { secs.style.setProperty('--sx', `${(left + dwid + fs * .22) / k}px`); secs.style.setProperty('--sy', `${(top + lh * 1.18) / k}px`); secs.style.setProperty('--sw', `${(full - dwid - fs * .22) / k}px`); }
    gl.bindTexture(gl.TEXTURE_2D, maskSrc);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    if (w !== mw || h !== mh) { mask?.free(); tmp?.free(); mask = target(gl, w, h); tmp = target(gl, w, h); mw = w; mh = h; }
    // Desenfoque gaussiano en dos pasadas (dos veces: radio suficiente para el menisco)
    gl.useProgram(PB.p); gl.disable(gl.BLEND); gl.viewport(0, 0, w, h);
    const r = Math.max(1.2, fs * .011);
    let src = maskSrc;
    for (let i = 0; i < 2; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, tmp.f); bindTex(gl, 0, src, PB.u.uSrc); gl.uniform2f(PB.u.uDir, r / w, 0); Q.draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, mask.f); bindTex(gl, 0, tmp.t, PB.u.uSrc); gl.uniform2f(PB.u.uDir, 0, -r / h); Q.draw();
      src = mask.t;
      if (i === 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, tmp.f); bindTex(gl, 0, mask.t, PB.u.uSrc); gl.uniform2f(PB.u.uDir, 0, 0); Q.draw(); src = tmp.t;
        gl.bindFramebuffer(gl.FRAMEBUFFER, mask.f); bindTex(gl, 0, tmp.t, PB.u.uSrc); gl.uniform2f(PB.u.uDir, r / w, r / h); Q.draw(); src = mask.t; }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => {
    if (liquid) { liquid.resize(s.W, s.H); if (!liquid.ok) { liquid.destroy(); liquid = null; } }
    const a = s.W / s.H, w = a > 1 ? Math.round(256 * a) : 256, h = a > 1 ? 256 : Math.round(256 / a);
    if (w !== dw || h !== dh) { disp?.free(); disp = pair(gl, w, h, { half: true }); dw = w; dh = h; }
    Q.bind(); drawMask(s);
  } });
  document.fonts?.load("400 100px 'Syne Mono'").then(() => { if (alive) { Q.bind(); drawMask(st); el.classList.add('is-ready'); } }).catch(() => el.classList.add('is-ready'));
  const ptr = pointer(el);

  // Rellenos: una textura por sección; los vídeos se vuelcan en cada fotograma
  const fills = {};
  const white = texture(gl, null); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 198, 190, 255]));
  const ensure = id => {
    if (fills[id]) return fills[id];
    const f = fills[id] = { tex: white, a: 1.78, video: null, ok: false }, src = FILL[id];
    imageTex(gl, src.img).then(t => { if (!alive || !t || f.vok) return; f.tex = t.tex; f.a = t.w / t.h; f.ok = true; });
    if (src.video && !reduced) {
      const v = f.video = videoSource(src.video);
      v.addEventListener('loadeddata', () => { if (!alive) return; f.vtex = texture(gl, null); f.vok = true; f.va = v.videoWidth / v.videoHeight; });
      v.play?.().catch(() => {});
    }
    return f;
  };
  // Sin hover (móvil, o nadie toca nada) el relleno rota solo
  let A = 'advertising', B = 'advertising', mix = 1, rot = 0;
  ensure(A);
  const nowEl = $('#tp-now');
  const show = id => { if (id === B) return; if (mix > .5) A = B; B = id; mix = 0; ensure(id); nowEl.textContent = FILL[id].name; fills[id].video?.play?.().catch(() => {}); $$('.hx__secs a').forEach(a => a.classList.toggle('is-on', a.dataset.sec === id)); };
  const onOver = e => { const a = e.target.closest?.('[data-sec]'); if (a) { rot = 0; show(a.dataset.sec); } };
  el.addEventListener('pointerover', onOver);
  el.addEventListener('focusin', onOver);
  let kx = 0, ky = 0;
  const onWheel = e => { e.preventDefault(); ky += clamp(e.deltaY, -160, 160) * .012; kx += clamp(e.deltaX, -160, 160) * .012; pulse.raw = e.deltaY * 20; };
  el.addEventListener('wheel', onWheel, { passive: false });

  let lx = 0, ly = 0, started = false;
  const upload = f => { if (f.vok && f.video.readyState >= 2) { gl.bindTexture(gl.TEXTURE_2D, f.vtex); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f.video); f.vready = true; } catch { f.vok = false; } } };
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .033);
    if (!mask || !disp) return;
    const p = ptr.update(dt, 22), { W, H } = st;
    const active = p.has && (p.type === 'mouse' ? p.seen > 0 : p.down);
    if (st.narrow || !p.has || p.seen <= 0) { rot += dt; if (rot > 6) { rot = 0; const ids = Object.keys(FILL); show(ids[(ids.indexOf(B) + 1) % ids.length]); } }
    if (liquid) {
      if (active) {
        if (!started) { lx = p.x; ly = p.y; started = true; }
        const sp = p.speed, r = .03 + Math.min(sp / 3000, .03);
        liquid.splat(lx / W, ly / H, p.x / W, p.y / H, p.vx * .4, p.vy * .4, r, sp > 700 ? .85 : 0, W);
        if (sp > 1300 && Math.random() < dt * 26) {
          const a = Math.atan2(p.vy, p.vx) + (Math.random() - .5) * 1.4, k = 30 + Math.random() * 80, x = p.x + Math.cos(a) * k, y = p.y + Math.sin(a) * k;
          liquid.splat(x / W, y / H, x / W, y / H, Math.cos(a) * sp * .5, Math.sin(a) * sp * .5, .006 + Math.random() * .008, 1, W);
        }
        lx = p.x; ly = p.y;
      } else started = false;
      liquid.step(dt);
      Q.bind();
      // Muelle de la tinta
      gl.useProgram(PD.p); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, disp.w.f); gl.viewport(0, 0, dw, dh);
      bindTex(gl, 0, disp.r.t, PD.u.uPrev); bindTex(gl, 1, liquid.vel, PD.u.uVel);
      const [sw, sh] = liquid.simSize;
      gl.uniform2f(PD.u.uSim, sw, sh); gl.uniform1f(PD.u.uDt, dt); gl.uniform1f(PD.u.uK, 120); gl.uniform1f(PD.u.uC, 7.5); gl.uniform1f(PD.u.uGain, 13);
      gl.uniform2f(PD.u.uKick, kx, -ky);
      Q.draw(); disp.swap();
    }
    kx = damp(kx, 0, 9, dt); ky = damp(ky, 0, 9, dt);
    mix = Math.min(1, mix + dt / 1.1);
    const fa = fills[A], fb = fills[B];
    upload(fa); if (fb !== fa) upload(fb);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch);
    gl.useProgram(P.p);
    bindTex(gl, 0, mask.t, U.uMask); bindTex(gl, 1, disp.r.t, U.uDisp);
    if (liquid) bindTex(gl, 2, liquid.dye, U.uDye);
    bindTex(gl, 3, fa.vready ? fa.vtex : fa.tex, U.uA); bindTex(gl, 4, fb.vready ? fb.vtex : fb.tex, U.uB);
    gl.uniform1f(U.uAA, fa.vready ? fa.va : fa.a); gl.uniform1f(U.uBA, fb.vready ? fb.va : fb.a);
    gl.uniform1f(U.uFluid, liquid ? 1 : 0);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uHPx, 1 / mw, 1 / mh);
    gl.uniform1f(U.uVA, W / H); gl.uniform1f(U.uMix, mix); gl.uniform1f(U.uT, t); gl.uniform1f(U.uNight, night() ? 1 : 0);
    Q.draw();
    pulse.v = active ? clamp(p.speed / 2600, 0, 1.2) : 0; if (active) pulse.raw = p.speed;
  });

  return () => {
    alive = false; stop(); st.destroy(); ptr.destroy();
    el.removeEventListener('pointerover', onOver); el.removeEventListener('focusin', onOver); el.removeEventListener('wheel', onWheel);
    for (const k in fills) { const v = fills[k].video; if (v) { v.pause(); v.removeAttribute('src'); v.load(); } }
    pulse.v = 0; pulse.raw = 0;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
