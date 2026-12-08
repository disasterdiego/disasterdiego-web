// CONTENT · Zapping. Un clip cada vez, a pantalla completa. Cambiar es un barrido de
// cámara: la imagen sale disparada en la dirección del scroll con el desenfoque de
// movimiento de un giro brusco, entra la siguiente y el foco busca hasta clavar.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell, stage, prog, quad, VS, bindTex, GL_COMMON } from './kit.js';
import { CLIPS, NC, esc, pad } from './con.js';

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB; uniform vec2 uRes, uDir; uniform float uVA, uIA, uIB, uS, uBlur, uT;
${GL_COMMON}
// Clip encajado: los verticales no se recortan; a los lados va su propia imagen, muy abierta
vec3 clip(sampler2D t, float ia, vec2 uv, float lod){
  vec3 bg = texture2D(t, cover(uv, uVA, ia, vec2(.5,.45)), 5.5).rgb*.42;
  if(ia > uVA*.82) return texture2D(t, cover(uv, uVA, ia, vec2(.5,.45)), lod).rgb;
  vec2 q = (uv-.5)*vec2(uVA/ia, 1.)+.5;
  float in_ = step(0., q.x)*step(q.x, 1.);
  return mix(bg, texture2D(t, q, lod).rgb, in_);
}
vec3 view(vec2 uv, float lod){
  float e = uS*uS*(3.-2.*uS);
  vec2 a = uv+uDir*e*1.25, b = uv-uDir*(1.-e)*1.25;
  bool inB = b.x >= 0. && b.x <= 1. && b.y >= 0. && b.y <= 1.;
  return inB && uS > .001 ? clip(uB, uIB, b, lod) : clip(uA, uIA, clamp(a, 0., 1.), lod);
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  float sp = sin(3.14159*uS);                     // el barrido corre más a mitad de camino
  vec3 c = vec3(0.);
  for(int i=0;i<12;i++){ float k = (float(i)/11.-.5); c += view(uv+uDir*k*sp*.34, sp*3.); }
  c /= 12.;
  // Foco que busca: desenfoque circular corto, con el color separándose
  if(uBlur > .4){ vec3 d = vec3(0.); for(int i=0;i<8;i++){ float a = float(i)*2.39996, r = sqrt((float(i)+.5)/8.)*uBlur/uRes.y; vec2 o = vec2(cos(a), sin(a))*r; d += vec3(view(uv+o*1.1, 1.).r, view(uv+o, 1.).g, view(uv+o*.9, 1.).b); } c = mix(c, d/8., .85); }
  c *= 1.-.2*smoothstep(.5, 1.2, length((uv-.5)*vec2(uVA,1.)));
  gl_FragColor = vec4(c, 1.);
}`;

export function mountZapping(root) {
  const { el, canvas, $ } = shell(root, 'zapping', {
    gesture: 'y',
    hint: isNarrow() ? 'Desliza arriba o abajo para cambiar de clip' : 'Rueda o ↑ ↓: barrido al clip siguiente · clic: sonido',
    html: `<p class="zp__ch"><span>CH</span><b id="zp-n">01</b></p><p class="zp__meta"><b id="zp-t"></b><span id="zp-d"></span></p><ol class="zp__dots">${CLIPS.map(() => '<li></li>').join('')}</ol>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u, st = stage(el, canvas, { maxDpr: 1.5 });
  let alive = true;
  const T = CLIPS.map(c => ({ c, tex: texture(gl, null), a: c.ratio, video: null }));
  T.forEach((t, i) => {
    gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([24, 24, 23, 255]));
    loadImage(t.c.poster).then(im => { if (!alive) return; t.tex = texture(gl, im, { mips: true }); t.a = im.naturalWidth / im.naturalHeight; if (i === 0) el.classList.add('is-ready'); }).catch(() => { if (i === 0) el.classList.add('is-ready'); });
    if (t.c.video && !reduced) { const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata'; v.src = t.c.video; t.v = v; v.addEventListener('loadeddata', () => { if (alive) { t.vtex = texture(gl, null); t.video = v; } }); }
  });
  const dots = [...el.querySelectorAll('.zp__dots li')];
  let cur = 0, next = 0, s = 1, dir = 1, blur = 0, bv = 0, queued = 0;
  const label = i => { const c = CLIPS[i]; $('#zp-n').textContent = c.n; $('#zp-t').textContent = c.title; $('#zp-d').textContent = c.video ? c.desc : 'Imagen de relleno: aquí irá un clip tuyo'; dots.forEach((d, k) => d.classList.toggle('is-on', k === i)); };
  label(0); T[0].v?.play().catch(() => {});
  const go = d => { if (s < 1) { queued = d; return; } dir = d; next = mod(cur + d, NC); s = reduced ? .99 : 0; sound.shutter?.(); T[next].v?.play().catch(() => {}); };
  let acc = 0, lw = 0;
  const onWheel = e => { e.preventDefault(); const now = performance.now(); if (now - lw > 250) acc = 0; lw = now; acc += e.deltaY || e.deltaX; if (Math.abs(acc) > 60) { go(Math.sign(acc)); acc = 0; } };
  el.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(1); } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } };
  addEventListener('keydown', onKey);
  let sy = 0, down = false;
  const dn = e => { down = true; sy = e.clientY; }, up = e => { if (!down) return; down = false; const d = e.clientY - sy; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); else if (!e.target.closest?.('a,button')) { const v = T[cur].v; if (v) { v.muted = !v.muted; el.classList.toggle('is-sound', !v.muted); } } };
  el.addEventListener('pointerdown', dn); addEventListener('pointerup', up);
  const tex = t => { if (t.video && t.video.readyState >= 2) { gl.bindTexture(gl.TEXTURE_2D, t.vtex); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.video); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); t.va = t.video.videoWidth / t.video.videoHeight; return [t.vtex, t.va]; } catch {} } return [t.tex, t.a]; };
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    if (s < 1) { s = Math.min(1, s + dt / .5); if (s >= 1) { const old = T[cur]; if (old.v) { old.v.pause(); old.v.muted = true; } cur = next; label(cur); el.classList.remove('is-sound'); bv = 14; if (queued) { const q = queued; queued = 0; go(q); } } }
    bv += (-blur * 140 - bv * 9) * dt; blur += bv * dt;
    const [ta, aa] = tex(T[cur]), [tb, ab] = tex(T[next]);
    gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p);
    bindTex(gl, 0, ta, U.uA); bindTex(gl, 1, tb, U.uB);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uDir, 0, dir); gl.uniform1f(U.uVA, st.W / st.H); gl.uniform1f(U.uIA, aa); gl.uniform1f(U.uIB, ab);
    gl.uniform1f(U.uS, s >= 1 ? 0 : s); gl.uniform1f(U.uBlur, Math.abs(blur) * 26 * st.ch / 900); gl.uniform1f(U.uT, t);
    Q.draw();
    pulse.v = s < 1 ? Math.sin(Math.PI * s) * dir : 0;
  });
  return () => { alive = false; stop(); st.destroy(); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey); el.removeEventListener('pointerdown', dn); removeEventListener('pointerup', up); T.forEach(t => { if (t.v) { t.v.pause(); t.v.removeAttribute('src'); t.v.load(); } }); pulse.v = 0; gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
