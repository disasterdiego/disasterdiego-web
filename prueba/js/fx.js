// Hover común de la web (ronda 12): DESENFOQUE EN CAPAS, CIRCULAR. Bajo el cursor nace un
// círculo que crece poco a poco (de menos a más) como si el propio cursor se expandiera; dentro,
// la imagen o el vídeo se levanta en cinco copias que se amplían desde el cursor, se separan en
// el sentido del movimiento y se desenfocan cada vez más, sobre un fondo que ondula. El borde
// se funde sin corte. Sin separar el color. Un único canvas para todas las cajas.
// Qué caja hay bajo el ratón se mira en cada fotograma (no solo al mover el ratón): así,
// después de hacer scroll, el efecto sale al momento sobre lo que haya debajo.
import { getGL, program, fullscreenQuad, VS_FULL, ticker, damp, finePointer, reduced, NOISE } from './lib.js';

const FS = `precision highp float;
varying vec2 vUv; uniform sampler2D uTex;
uniform vec2 uCover, uSize, uDir, uC; uniform float uAmt, uR, uT, uSpeed;
${NOISE}
vec3 img(vec2 px){ return texture2D(uTex, clamp(((px/uSize)-.5)*uCover+.5, .001, .999)).rgb; }
void main(){
  vec2 pos = vec2(vUv.x, 1.-vUv.y)*uSize;
  float R = max(uR, 1.);
  float nz = fbm(pos/R*1.1 + vec2(uT*.3, -uT*.25));
  // Círculo con el borde muy suave (sin corte) y apenas irregular
  float d = length(pos - uC)*(1. + (nz-.5)*.18);
  float m = 1. - smoothstep(R*.28, R, d);
  m = m*m*(3.-2.*m)*uAmt;
  // Ondulación y arrastre en el sentido del movimiento
  vec2 wv = vec2(fbm(pos/R*1.4 + vec2(uT*.5, 1.7)), fbm(pos/R*1.4 + vec2(5.2, -uT*.45))) - .5;
  vec2 base = pos + wv*m*R*.16 - uDir*m*uSpeed*34.;
  // Capas: copias ampliadas desde el cursor, cada una más lejos y más desenfocada
  vec3 acc = vec3(0.); float ws = 0.;
  for(int L = 0; L < 5; L++){
    float fl = float(L);
    float zoom = 1. - fl*.115*m;
    vec2 q = uC + (base - uC)*zoom + uDir*fl*m*(7. + uSpeed*24.);
    float rad = m*(1.4 + fl*3.6);
    vec3 c = vec3(0.);
    for(int k = 0; k < 5; k++){
      float an = float(k)*2.39996 + fl*1.7 + nz*4.;
      c += img(q + vec2(cos(an), sin(an))*rad*sqrt((float(k)+.5)/5.));
    }
    float w = 1./(1. + fl*.5);
    acc += c/5.*w; ws += w;
  }
  vec3 c = acc/ws;
  // Un velo de luz: la capa de arriba parece despegada
  float l = dot(c, vec3(.299,.587,.114));
  c = mix(c, vec3(l), m*.12);
  c = mix(c, c*.92 + .08, m*.3) + m*.025;
  gl_FragColor = vec4(c*m, m);
}`;

const TARGETS = '.m, .vclip, .vslide, .panel__thumb';
const cache = new Map();
let active = null, hideNow = () => {};

export const fxHide = () => hideNow();

export function initFx(canvas) {
  if (!finePointer || reduced) return;
  const gl = getGL(canvas, { powerPreference: 'default' });
  if (!gl) return;
  const prog = program(gl, VS_FULL, FS);
  gl.useProgram(prog.p);
  fullscreenQuad(gl, prog);
  const U = prog.u;

  const newTex = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  };
  const loadTex = src => {
    if (cache.has(src)) return cache.get(src);
    const e = { tex: null, w: 1, h: 1 };
    cache.set(src, e);
    // Se descodifica (y se reduce) fuera del hilo principal: pasar por encima de fotos nuevas
    // mientras se hace scroll ya no da tirones
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      let bm = img;
      try { const rw = Math.min(img.naturalWidth, 1100); bm = await createImageBitmap(img, { resizeWidth: rw, resizeHeight: Math.round(img.naturalHeight * rw / img.naturalWidth), resizeQuality: 'medium' }); } catch {}
      e.tex = newTex();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bm);
      bm.close?.();
      e.w = img.naturalWidth; e.h = img.naturalHeight;
    };
    img.src = src;
    return e;
  };

  // Puntero en pantalla; el centro del círculo lo persigue con algo de retraso
  let sx = -1, sy = -1, cx = 0, cy = 0, amt = 0, grow = 0, vTex = null, checkT = 0, vT = 0, radius = '';
  let dirX = 1, dirY = 0, speed = 0, lx = 0, ly = 0;
  const t0 = performance.now();
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { sx = e.clientX; sy = e.clientY; } }, { passive: true });
  document.addEventListener('pointerleave', () => { sx = sy = -1; });

  // ¿Qué medio se puede pintar en esta caja? El vídeo manda sobre su póster
  const pick = box => {
    if (!box || box.querySelector('iframe, .m__yt')) return null;
    const vid = box.querySelector('video'), still = box.querySelector('img:not(.m__poster2)') || box.querySelector('img');
    // El vídeo, si ya enseña imagen (en los proyectos, bend.js marca is-lit; antes, su portada)
    const ready = vid && vid.readyState >= 2 && (!box.classList.contains('is-gl') || box.classList.contains('is-lit'));
    const media = vid && (ready || !still) ? vid : still;
    if (!media) return null;
    const isV = media.tagName === 'VIDEO';
    if (isV && media.crossOrigin !== 'anonymous') return null;
    return { media, isV };
  };
  const under = () => {
    if (sx < 0) return null;
    const el = document.elementFromPoint(sx, sy);
    return el?.closest?.(TARGETS) || null;
  };

  hideNow = () => { active = null; amt = 0; grow = 0; canvas.style.display = 'none'; };

  ticker.add(dt => {
    // Cada fotograma: la caja que hay de verdad bajo el ratón (aunque no se haya movido)
    checkT -= dt;
    if (checkT <= 0) {
      checkT = 1 / 30;
      const box = under();
      if (box !== active?.box) {
        const p = pick(box);
        if (p) {
          const r = box.getBoundingClientRect();
          active = { box, ...p, entry: p.isV ? null : loadTex(p.media.currentSrc || p.media.src), out: false };
          radius = getComputedStyle(box).borderRadius; vT = 0;
          cx = lx = sx - r.left; cy = ly = sy - r.top;
          amt = 0; grow = 0;
        } else if (active) active.out = true;
      } else if (active) active.out = false;
    }
    if (!active) return;
    if (!active.box.isConnected) { hideNow(); return; }
    amt = damp(amt, active.out ? 0 : 1, active.out ? 6 : 3.2, dt);
    // El círculo crece poco a poco mientras sigues encima
    grow = active.out ? grow : Math.min(1, grow + dt / 1.1);
    if (active.out && amt < .01) { hideNow(); return; }

    let w, h;
    if (active.isV) {
      const v = active.media;
      if (v.readyState < 2) return;
      vTex ||= newTex();
      gl.bindTexture(gl.TEXTURE_2D, vTex);
      // El fotograma del vídeo, a 30 por segundo como mucho
      vT -= dt;
      if (vT <= 0) { vT = 1 / 30; try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); } catch { hideNow(); return; } }
      w = v.videoWidth; h = v.videoHeight;
    } else {
      if (!active.entry.tex) return;
      gl.bindTexture(gl.TEXTURE_2D, active.entry.tex);
      w = active.entry.w; h = active.entry.h;
    }

    const r = active.box.getBoundingClientRect();
    if (canvas.style.display !== 'block') canvas.style.display = 'block';
    canvas.style.transform = `translate3d(${r.left}px,${r.top}px,0)`;
    canvas.style.width = `${r.width}px`;
    canvas.style.height = `${r.height}px`;
    if (canvas.style.borderRadius !== radius) canvas.style.borderRadius = radius;
    const dp = Math.min(devicePixelRatio || 1, 1.5);
    const cw = Math.max(2, Math.round(r.width * dp)), ch = Math.max(2, Math.round(r.height * dp));
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }

    // Centro del círculo en px de la caja (sigue al ratón aunque la caja se desplace)
    if (sx >= 0 && !active.out) { cx = damp(cx, sx - r.left, 11, dt); cy = damp(cy, sy - r.top, 11, dt); }
    const vx = (cx - lx) / Math.max(dt, .001), vy = (cy - ly) / Math.max(dt, .001), sp = Math.hypot(vx, vy);
    lx = cx; ly = cy;
    if (sp > 40) { const k = Math.min(1, dt * 10); dirX += (vx / sp - dirX) * k; dirY += (vy / sp - dirY) * k; const l = Math.hypot(dirX, dirY) || 1; dirX /= l; dirY /= l; }
    speed = damp(speed, Math.min(sp / 1600, 1), 6, dt);

    const br = r.width / r.height, ir = w / h;
    const Rmax = Math.min(340, Math.max(110, Math.min(r.width, r.height) * .62));
    const g = grow * grow * (3 - 2 * grow);
    gl.uniform2f(U.uCover, ir > br ? br / ir : 1, ir > br ? 1 : ir / br);
    gl.uniform2f(U.uSize, r.width, r.height);
    gl.uniform2f(U.uC, cx, cy);
    gl.uniform1f(U.uAmt, amt);
    gl.uniform1f(U.uR, Rmax * (.22 + .78 * g));
    gl.uniform2f(U.uDir, dirX, dirY);
    gl.uniform1f(U.uSpeed, speed);
    gl.uniform1f(U.uT, (performance.now() - t0) / 1000);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });
}
