// CONTENT · Proyección. El reel proyectado en la pared de un cuarto a oscuras: el cono de
// luz cruza el aire desde el proyector, con el polvo que flota dentro, y la pared recoge
// la imagen con algo de trapecio. La luz del cono cambia con lo que se proyecta.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell, stage, prog, quad, VS, bindTex, GL_COMMON } from './kit.js';
import { CLIPS, NC, esc, pad } from './con.js';

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uTex; uniform vec2 uRes, uBox, uCtr, uSrc; uniform float uVA, uIA, uT, uOn;
${GL_COMMON}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), p = (uv-.5)*vec2(uVA,1.);
  // Cuarto: pared de papel en penumbra y un suelo que apenas se adivina
  vec3 col = PAPER*(.055+.02*vn(uv*uRes*.4))*(1.-.4*length(p));
  col *= 1.-.5*smoothstep(.36,.5,p.y);
  // Imagen en la pared, con trapecio (el proyector está abajo a la derecha)
  vec2 q = (p-uCtr)/(uBox*.5); q.x *= 1.-q.y*.035; q.y *= 1.+q.x*.03;
  vec2 d = abs(q)-1.; float sd = max(d.x, d.y);
  float in_ = 1.-smoothstep(-.012, .012, sd);
  vec2 iu = q*.5+.5; float ba = uBox.x/uBox.y; vec2 s = ba > uIA ? vec2(1., uIA/ba) : vec2(ba/uIA, 1.);
  vec3 img = texture2D(uTex, (iu-.5)*s+.5).rgb;
  vec3 avg = texture2D(uTex, vec2(.5), 6.).rgb;
  float fl = 1.+.02*sin(uT*53.)+.012*sin(uT*17.3);
  col += img*in_*fl*uOn*(1.05-.22*dot(q,q)*.5);
  col += avg*.05*exp(-max(sd,0.)*2.2)*(1.-in_)*uOn;   // la pared se tiñe alrededor
  // Cono de luz: entre el objetivo y la imagen. Más denso cerca del proyector
  vec2 a = uSrc, b = uCtr; vec2 ab = b-a; float L = length(ab); vec2 dir = ab/L, nrm = vec2(-dir.y, dir.x);
  float t = dot(p-a, dir)/L, w = dot(p-a, nrm);
  float half_ = mix(.006, length(uBox)*.36, clamp(t, 0., 1.));
  float cone = (1.-smoothstep(half_*.7, half_, abs(w)))*step(0., t)*(1.-smoothstep(.93, 1., t));
  float dens = (.3+.7*fbm(p*5.+vec2(uT*.05, -uT*.03)))*mix(.5, .12, clamp(t, 0., 1.));
  // Polvo: motas que derivan dentro del cono
  float dust = 0.;
  for(int i=0;i<3;i++){ vec2 g = p*(26.+float(i)*17.)+vec2(uT*(.15+float(i)*.08), uT*.1+float(i)*4.); vec2 c = floor(g); vec2 f = fract(g)-.5-(vec2(h21(c), h21(c+7.))-.5)*.6; dust += smoothstep(.07, .0, length(f))*step(.86, h21(c+3.))*(.5+.5*sin(uT*2.+h21(c)*30.)); }
  col += (mix(vec3(1.,.97,.9), avg*1.6, .55)*dens + dust*.5)*cone*uOn;
  // Destello del objetivo
  float lens = exp(-dot(p-a, p-a)*900.);
  col += vec3(1.,.96,.88)*lens*1.4*uOn + avg*exp(-dot(p-a,p-a)*60.)*.35*uOn;
  gl_FragColor = vec4(col, 1.);
}`;

export function mountProyeccion(root) {
  const { el, canvas, $ } = shell(root, 'proyeccion', {
    gesture: 'x',
    kicker: 'Sala a oscuras · proyección',
    hint: isNarrow() ? 'Desliza para cambiar de rollo' : 'Rueda o ← → para cambiar de rollo · clic: sonido',
    html: '<p class="cn__meta"><span id="py-k"></span><b id="py-t"></b></p>',
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u, st = stage(el, canvas, { maxDpr: 1.5 });
  let alive = true, cur = 0, on = 0, want = 1, tex = texture(gl, null), ia = 9 / 16, video = null, vok = false, pending = -1;
  const load = i => {
    const c = CLIPS[i]; $('#py-k').textContent = `Rollo ${c.n} / ${pad(NC)}${c.video ? '' : ' · imagen de relleno'}`; $('#py-t').textContent = c.title;
    if (video) { video.pause(); video.removeAttribute('src'); video.load(); video = null; vok = false; }
    loadImage(c.poster).then(im => { if (!alive || cur !== i) return; tex = texture(gl, im, { mips: true }); ia = im.naturalWidth / im.naturalHeight; el.classList.add('is-ready'); }).catch(() => el.classList.add('is-ready'));
    if (c.video && !reduced) { const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.loop = true; v.playsInline = true; v.src = c.video; v.addEventListener('loadeddata', () => { if (alive && cur === i) { video = v; vok = true; } }); v.play().catch(() => {}); }
  };
  load(0);
  const go = d => { if (pending >= 0) return; pending = mod(cur + d, NC); want = 0; sound.tick?.(); };
  let acc = 0; const onWheel = e => { e.preventDefault(); acc += e.deltaY + e.deltaX; if (Math.abs(acc) > 70) { go(Math.sign(acc)); acc = 0; } };
  el.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); };
  addEventListener('keydown', onKey);
  const click = e => { if (e.target.closest('a,button')) return; if (video) video.muted = !video.muted; };
  el.addEventListener('click', click);
  const vt = texture(gl, null);
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    on = damp(on, want, want ? 5 : 12, dt);
    if (pending >= 0 && on < .03) { cur = pending; pending = -1; load(cur); want = 1; }   // se apaga, cambia el rollo, vuelve
    let tx = tex, a = ia;
    if (vok && video.readyState >= 2) { gl.bindTexture(gl.TEXTURE_2D, vt); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); tx = vt; a = video.videoWidth / video.videoHeight; } catch { vok = false; } }
    const va = st.W / st.H, tall = a < 1, bh = st.narrow ? .46 : (tall ? .68 : .5), bw = bh * a;
    gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p); bindTex(gl, 0, tx, U.uTex);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uBox, Math.min(bw, va * .8), bh); gl.uniform2f(U.uCtr, st.narrow ? 0 : -va * .08, -.05); gl.uniform2f(U.uSrc, va * (st.narrow ? .4 : .44), .44);
    gl.uniform1f(U.uVA, va); gl.uniform1f(U.uIA, a); gl.uniform1f(U.uT, t); gl.uniform1f(U.uOn, on);
    Q.draw();
  });
  return () => { alive = false; stop(); st.destroy(); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey); el.removeEventListener('click', click); if (video) { video.pause(); video.removeAttribute('src'); video.load(); } gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
