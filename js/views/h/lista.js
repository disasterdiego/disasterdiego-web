// ADVERTISING · Lista con ventana. Los nombres de todas las campañas, enormes y a la vez.
// El cursor es una masa de líquido que abre una ventana al trabajo de la fila que pisas;
// dentro, la letra pasa a papel. La velocidad del scroll inclina y estira la tipografía.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow, texture } from '../../lib.js';
import { createLiquid } from '../../liquid.js';
import { pulse } from '../../flow.js';
import { shell, stage, pointer, canFloat, prog, quad, VS, bindTex, videoSource, GL_COMMON, GL_SURF, night } from './kit.js';
import { ADS, N, covers, open } from './adv.js';

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uText, uDye, uA, uB, uVel;
uniform vec2 uRes, uHPx, uMouse, uSim; uniform float uVA, uIA, uIB, uMix, uV, uT, uHead, uFluid, uNight, uSel, uRow;
${GL_COMMON}
float H(vec2 uv){
  float d = length((uv-uMouse)*vec2(uVA,1.));
  float h = 1.25*exp(-d*d/(uHead*uHead))*step(.001, uHead);
  if(uFluid > .5) h += texture2D(uDye, vec2(uv.x, 1.-uv.y)).r;
  return h;
}
${GL_SURF}
float txt(vec2 uv){
  // La velocidad inclina la letra y la estira desde la fila elegida
  uv.x += (uv.y-uSel)*uV*.5 + sin(uv.y*24.+uT*5.)*uV*uV*.012;
  uv.y = (uv.y-uSel)/(1.+abs(uV)*.5)+uSel;
  return texture2D(uText, uv).r;
}
vec3 img(vec2 uv){
  vec3 a = texture2D(uA, cover(uv, uVA, uIA, vec2(.5,.45))).rgb;
  return uMix < .002 ? a : mix(a, texture2D(uB, cover(uv, uVA, uIB, vec2(.5,.45))).rgb, uMix);
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), px = 1./uRes;
  Surf s = surf(uv, .03);
  float bend = s.rim*s.rim;
  vec2 off = s.n*bend*s.band*.6*px, ca = s.n*(bend*.9+s.rim*.25)*6.*px;
  vec3 paper = mix(PAPER, vec3(.067,.067,.065), uNight), ink = mix(INK, vec3(.9,.895,.875), uNight);
  float sel = 1.-smoothstep(uRow*.47, uRow*.53, abs(uv.y-uSel));
  float k = abs(uV)*.006+.0006;
  vec3 t3 = vec3(txt(uv+vec2(k,0.)), txt(uv), txt(uv-vec2(k,0.)));
  vec3 out_ = mix(paper, mix(paper, ink, mix(.26, 1., sel)), t3);
  vec3 win = vec3(img(uv+off+ca).r, img(uv+off).g, img(uv+off-ca*.8).b);
  win = mix(win*(.86+.14*(1.-sel)), vec3(.97,.965,.95), txt(uv+off)*.96);
  vec3 col = mix(out_, win, s.inside);
  col = gloss(col, s, 1.);
  gl_FragColor = vec4(col, 1.);
}`;

export function mountLista(root) {
  const { el, canvas } = shell(root, 'lista', {
    kicker: 'Campañas · 07',
    hint: isNarrow() ? 'Arrastra el dedo por los nombres · toca para abrir' : 'Pasa el líquido por un nombre: es una ventana a la campaña · rueda o ↑ ↓ · clic para abrir',
    html: `<ol class="sr">${ADS.map(a => `<li><a href="${a.href}">${a.title}</a></li>`).join('')}</ol>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  let liquid = null;
  if (canFloat(gl)) { try { liquid = createLiquid(gl, { dyeLife: 1.25, velLife: .6, vorticity: 5, tension: .5, viscosity: .32 }); } catch { liquid = null; } }
  const text = texture(gl, null);
  let top = 0, rowH = .1, alive = true;
  const draw = s => {
    const c = document.createElement('canvas'); c.width = s.cw; c.height = s.ch;
    const x = c.getContext('2d'), k = s.cw / s.W;
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    const gut = (s.narrow ? 12 : Math.max(22, s.W * .016)) * k, y0 = (s.narrow ? 100 : 128) * k, y1 = c.height - (s.narrow ? 150 : 72) * k, rh = (y1 - y0) / N;
    top = y0 / c.height; rowH = rh / c.height;
    ADS.forEach((a, i) => {
      const base = y0 + rh * (i + 1) - rh * .16;
      let fs = rh * .98;
      x.font = `400 ${fs}px 'Syne Mono', monospace`;
      const maxW = c.width - gut * 2 - (s.narrow ? 34 : 250) * k, w = x.measureText(a.title).width;
      if (w > maxW) { fs *= maxW / w; x.font = `400 ${fs}px 'Syne Mono', monospace`; }
      const tx = gut + (s.narrow ? 30 : 64) * k;
      x.textAlign = 'left'; x.fillText(a.title, tx, base);
      x.font = `400 ${12 * k}px 'Syne Mono', monospace`;
      x.fillText(a.n, gut, base - rh * .5);
      if (!s.narrow) { x.textAlign = 'right'; x.fillText(a.cat.toUpperCase(), c.width - gut, base - rh * .5); x.fillText(a.date, c.width - gut, base - rh * .5 + 17 * k); }
      x.fillRect(gut, y0 + rh * i, c.width - gut * 2, Math.max(1, k * .8));
    });
    gl.bindTexture(gl.TEXTURE_2D, text); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  };
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => { if (liquid) { liquid.resize(s.W, s.H); if (!liquid.ok) { liquid.destroy(); liquid = null; } } draw(s); } });
  document.fonts?.load("400 80px 'Syne Mono'").then(() => { if (alive) { draw(st); el.classList.add('is-ready'); } }).catch(() => el.classList.add('is-ready'));
  const C = covers(gl), ptr = pointer(el);
  const vsrc = ADS[0].video, video = vsrc && !reduced ? videoSource(vsrc) : null, vtex = texture(gl, null);
  let vok = false; video?.addEventListener('loadeddata', () => { vok = true; }); video?.play?.().catch(() => {});

  let sel = 0, A = 0, B = 0, mix = 1, V = 0, selY = .5, headA = 0, lx = 0, ly = 0, started = false, kb = 0;
  const choose = i => { i = clamp(i, 0, N - 1); if (i === sel) return; sel = i; if (mix > .5) A = B; B = i; mix = 0; };
  let acc = 0;
  const onWheel = e => { e.preventDefault(); V += clamp(e.deltaY, -120, 120) * .0035; acc += e.deltaY; if (Math.abs(acc) > 70) { choose(sel + Math.sign(acc)); acc = 0; kb = 2.5; } pulse.raw = e.deltaY * 20; };
  el.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => { if (e.metaKey || e.ctrlKey) return; if (e.key === 'ArrowDown') { e.preventDefault(); choose(sel + 1); V += .25; kb = 2.5; } else if (e.key === 'ArrowUp') { e.preventDefault(); choose(sel - 1); V -= .25; kb = 2.5; } else if (e.key === 'Enter') open(ADS[sel]); };
  addEventListener('keydown', onKey);
  const onClick = e => { if (!e.target.closest('a,button')) open(ADS[sel]); };
  el.addEventListener('click', onClick);
  const tex = i => (i === 0 && vok ? vtex : C.get(i)), asp = i => (i === 0 && vok ? video.videoWidth / video.videoHeight : C.a(i));
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const p = ptr.update(dt, 20), { W, H } = st, has = p.has && (p.type === 'mouse' ? p.seen > 0 : p.down);
    kb = Math.max(0, kb - dt);
    // La fila la marca el cursor; con rueda o flechas, la ventana se coloca sola sobre ella
    if (has && p.moved && kb <= 0) choose(Math.floor((p.y / H - top) / rowH));
    const rowC = top + rowH * (sel + .5);
    selY = damp(selY, rowC, 10, dt);
    const hx = has && kb <= 0 ? p.x / W : .62 + Math.sin(t * .7) * .05, hy = has && kb <= 0 ? p.y / H : rowC;
    headA = damp(headA, 1, 4, dt);
    V = damp(V, 0, 5, dt);
    mix = Math.min(1, mix + dt / .5);
    if (liquid) {
      if (has) {
        if (!started) { lx = p.x; ly = p.y; started = true; }
        liquid.splat(lx / W, ly / H, p.x / W, p.y / H, p.vx * .4, p.vy * .4, .06 * (1 + Math.min(p.speed / 2600, .5)), p.speed > 60 ? 1.1 : 0, W);
        lx = p.x; ly = p.y;
      } else started = false;
      liquid.step(dt); Q.bind();
    }
    if (vok && video.readyState >= 2) { gl.bindTexture(gl.TEXTURE_2D, vtex); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); } catch { vok = false; } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p);
    bindTex(gl, 0, text, U.uText); bindTex(gl, 1, tex(A), U.uA); bindTex(gl, 2, tex(B), U.uB);
    if (liquid) { bindTex(gl, 3, liquid.dye, U.uDye); const [dw, dh] = liquid.dyeSize; gl.uniform2f(U.uHPx, 1 / dw, 1 / dh); } else gl.uniform2f(U.uHPx, 1 / st.cw, 1 / st.ch);
    gl.uniform1f(U.uFluid, liquid ? 1 : 0);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uMouse, hx, hy);
    gl.uniform1f(U.uVA, W / H); gl.uniform1f(U.uIA, asp(A)); gl.uniform1f(U.uIB, asp(B)); gl.uniform1f(U.uMix, mix);
    gl.uniform1f(U.uV, reduced ? 0 : clamp(V, -1.2, 1.2)); gl.uniform1f(U.uT, t); gl.uniform1f(U.uHead, (st.narrow ? .12 : .15) * headA); gl.uniform1f(U.uNight, night() ? 1 : 0);
    gl.uniform1f(U.uSel, selY); gl.uniform1f(U.uRow, rowH);
    Q.draw();
    pulse.v = clamp(V, -1.2, 1.2);
  });
  return () => { alive = false; stop(); st.destroy(); ptr.destroy(); C.stop(); el.removeEventListener('wheel', onWheel); el.removeEventListener('click', onClick); removeEventListener('keydown', onKey); if (video) { video.pause(); video.removeAttribute('src'); video.load(); } pulse.v = 0; pulse.raw = 0; gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
