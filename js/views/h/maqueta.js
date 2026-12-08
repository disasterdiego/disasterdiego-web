// PROYECTO · Maqueta. Las piezas del caso en su soporte: un móvil, un televisor y un mupi
// en un plató, con sus pantallas encendidas. Es un trazado de rayos por distancia en el
// propio navegador: sombras suaves, oclusión y el reflejo de cada pantalla en el suelo.
// Se gira arrastrando; los botones acercan la cámara a cada soporte.
import { getGL, ticker, damp, clamp, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { pulse } from '../../flow.js';
import { shell, stage, prog, quad, VS, bindTex, GL_COMMON, night } from './kit.js';
import { withProject, esc, pad } from './proj.js';

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uT0, uT1, uT2; uniform vec3 uRo, uTa, uAs; uniform vec2 uRes; uniform float uVA, uNight, uT;
const vec3 C0 = vec3(0.,.82,-.3), H0 = vec3(.86,.5,.028);      // televisor
const vec3 C1 = vec3(-1.5,.47,.42), H1 = vec3(.205,.43,.02);   // móvil
const vec3 C2 = vec3(1.55,.86,.28), H2 = vec3(.47,.7,.07);     // mupi
const float Y1 = .5, Y2 = -.42;
float rb(vec3 p, vec3 b, float r){ vec3 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
vec3 loc(vec3 p, vec3 c, float y){ p -= c; float cs = cos(y), sn = sin(y); return vec3(p.x*cs-p.z*sn, p.y, p.x*sn+p.z*cs); }
float map(vec3 p, out float id){
  float d = p.y; id = 0.;
  float t = rb(p-C0, H0, .02); if(t < d){ d = t; id = 1.; }
  t = min(rb(p-vec3(0.,.17,-.3), vec3(.035,.17,.025), .01), rb(p-vec3(0.,.012,-.3), vec3(.34,.012,.15), .01)); if(t < d){ d = t; id = 4.; }
  t = rb(loc(p, C1, Y1), H1, .045); if(t < d){ d = t; id = 2.; }
  t = rb(loc(p, C1-vec3(0.,.44,.0), Y1)-vec3(0.,0.,-.06), vec3(.12,.03,.09), .02); if(t < d){ d = t; id = 4.; }
  t = rb(loc(p, C2, Y2), H2, .03); if(t < d){ d = t; id = 3.; }
  t = rb(loc(p, C2-vec3(0.,.78,0.), Y2), vec3(.3,.08,.05), .02); if(t < d){ d = t; id = 4.; }
  return d;
}
float mapd(vec3 p){ float i; return map(p, i); }
vec3 nrm(vec3 p){ vec2 e = vec2(.0012, 0.); return normalize(vec3(mapd(p+e.xyy)-mapd(p-e.xyy), mapd(p+e.yxy)-mapd(p-e.yxy), mapd(p+e.yyx)-mapd(p-e.yyx))); }
float march(vec3 ro, vec3 rd, out float id){ float t = .02; id = -1.; for(int i=0;i<84;i++){ float k; float d = map(ro+rd*t, k); if(d < .0012*t+.0006){ id = k; break; } t += d; if(t > 16.) break; } return t; }
float shadow(vec3 ro, vec3 rd){ float r = 1., t = .03; for(int i=0;i<26;i++){ float d = mapd(ro+rd*t); r = min(r, 9.*d/t); t += clamp(d, .02, .3); if(r < .01 || t > 6.) break; } return clamp(r, 0., 1.); }
float ao(vec3 p, vec3 n){ float a = 0., s = 1.; for(int i=1;i<5;i++){ float h = .04*float(i); a += (h-mapd(p+n*h))*s; s *= .7; } return clamp(1.-2.4*a, 0., 1.); }
vec3 env(vec3 d){
  float az = atan(d.x, d.z), el = asin(clamp(d.y,-1.,1.));
  vec3 c = mix(vec3(.5,.495,.48), vec3(.92,.915,.9), smoothstep(-.3,.8,d.y));
  c += vec3(2.2)*smoothstep(.06,.0,abs(az+.9)-.42)*smoothstep(.05,0.,abs(el-.62)-.24);
  c += vec3(1.3)*smoothstep(.04,.0,abs(az-1.5)-.1)*smoothstep(.05,0.,abs(el-.4)-.5);
  return c*mix(1., .1, uNight);
}
vec3 tx(sampler2D t, vec2 uv, float pa, float ia){ vec2 s = pa > ia ? vec2(1., ia/pa) : vec2(pa/ia, 1.); return texture2D(t, (uv-.5)*s+.5).rgb; }
// Color de un punto: pantalla encendida, carcasa o suelo. emis: cuánto es luz propia
vec3 shade(vec3 p, vec3 n, vec3 rd, float id, out float emis, out float gloss){
  emis = 0.; gloss = .04;
  vec3 L = normalize(vec3(-.5,.8,.5));
  float dif = clamp(dot(n, L), 0., 1.)*shadow(p+n*.004, L), amb = ao(p, n);
  float light = mix(.42+.62*dif, .07+.12*dif, uNight)*amb;
  if(id < .5){
    vec3 c = mix(vec3(.93,.925,.905), vec3(.11,.11,.105), uNight)*light*(1.-.03*fract(sin(dot(floor(p.xz*220.), vec2(12.9898,78.233)))*43758.5453));
    gloss = mix(.12, .5, uNight); return c;
  }
  vec3 lp, h; float m; vec3 col = vec3(.03);
  if(id < 1.5){ lp = p-C0; h = H0; m = .028; if(lp.z > h.z-.006 && abs(lp.x) < h.x-m && abs(lp.y) < h.y-m){ col = tx(uT0, vec2(lp.x/(h.x-m), -lp.y/(h.y-m))*.5+.5, (h.x-m)/(h.y-m), uAs.x); emis = 1.; } }
  else if(id < 2.5){ lp = loc(p, C1, Y1); h = H1; m = .016; if(lp.z > h.z-.006 && abs(lp.x) < h.x-m && abs(lp.y) < h.y-m){ col = tx(uT1, vec2(lp.x/(h.x-m), -lp.y/(h.y-m))*.5+.5, (h.x-m)/(h.y-m), uAs.y); emis = 1.; } }
  else if(id < 3.5){ lp = loc(p, C2, Y2); h = H2; m = .05; if(lp.z > h.z-.006 && abs(lp.x) < h.x-m && abs(lp.y) < h.y-m){ col = tx(uT2, vec2(lp.x/(h.x-m), -lp.y/(h.y-m))*.5+.5, (h.x-m)/(h.y-m), uAs.z); emis = .82; } }
  if(emis > 0.){ gloss = .06; return col*mix(1., 1.12, uNight); }
  gloss = .3; return vec3(.035)*light + vec3(.02);
}
void main(){
  vec2 uv = (vUv-.5)*vec2(uVA, 1.);
  vec3 f = normalize(uTa-uRo), r = normalize(cross(f, vec3(0.,1.,0.))), u = cross(r, f);
  vec3 rd = normalize(f*2.5 + r*uv.x + u*uv.y), ro = uRo;
  vec3 sky = mix(vec3(.953,.949,.933), vec3(.05,.05,.048), uNight);
  float id; float t = march(ro, rd, id);
  vec3 col = sky;
  if(id > -.5){
    vec3 p = ro+rd*t, n = nrm(p); float em, gs;
    col = shade(p, n, rd, id, em, gs);
    // Un rebote: el cristal refleja el plató y el suelo refleja las pantallas
    vec3 rr = reflect(rd, n); float fr = gs + (1.-gs)*pow(1.-max(dot(n,-rd),0.), 5.)*(id < .5 ? .5 : 1.);
    float id2; float t2 = march(p+n*.006, rr, id2);
    vec3 rc = env(rr);
    if(id2 > .5 && t2 < 8.){ vec3 p2 = p+n*.006+rr*t2; float e2, g2; rc = shade(p2, nrm(p2), rr, id2, e2, g2)*exp(-t2*(id < .5 ? .85 : .2)); if(id < .5) rc *= mix(.75, 1.6, uNight); }
    else if(id < .5) rc = mix(col/max(fr,.02)*.0+sky, rc, .0);
    col = mix(col, rc, id < .5 ? fr*(id2 > .5 ? 1. : .0) : fr*(em > 0. ? .55 : .8));
    col = mix(col, sky, 1.-exp(-t*t*.006));
  }
  col = pow(col, vec3(.96));
  gl_FragColor = vec4(col, 1.);
}`;

export const mountMaqueta = withProject((root, c, sw) => {
  const M = c.medias, wide = M.filter(m => m.ratio > 1.2), tall = M.filter(m => m.ratio < .9);
  const pick = [wide[0] || M[0], tall[0] || M[1] || M[0], wide.find(m => m.kind === 'image' && m !== wide[0]) || M[2] || M[0]];
  const NAMES = ['Televisor', 'Móvil', 'Mupi'];
  const { el, canvas, $$ } = shell(root, 'maqueta', {
    kicker: 'Maqueta · las piezas en su soporte',
    hint: isNarrow() ? 'Arrastra para girar · toca un soporte' : 'Arrastra o usa la rueda para girar · los botones acercan la cámara · prueba de noche (N)',
    html: `<div class="mq__sel" role="group" aria-label="Soporte"><button type="button" data-f="-1" data-cursor-ui class="is-on">Plató</button>${NAMES.map((n, i) => `<button type="button" data-f="${i}" data-cursor-ui>${n}</button>`).join('')}</div>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  // El trazado pesa: se pinta por debajo de la densidad de la pantalla y se suaviza al ampliar
  const st = stage(el, canvas, { maxDpr: isNarrow() ? .8 : 1 });
  let alive = true;
  const T = pick.map(m => ({ tex: texture(gl, null), a: m.ratio, video: null, vok: false }));
  T.forEach((t, i) => {
    gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([30, 30, 30, 255]));
    const m = pick[i];
    loadImage(m.src).then(im => { if (!alive || t.vok) return; gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); t.a = im.naturalWidth / im.naturalHeight; el.classList.add('is-ready'); }).catch(() => el.classList.add('is-ready'));
    if (m.kind === 'video' && !reduced) { const v = document.createElement('video'); v.crossOrigin = 'anonymous'; v.muted = true; v.loop = true; v.playsInline = true; v.src = m.url; v.addEventListener('loadeddata', () => { if (alive) { t.video = v; t.a = v.videoWidth / v.videoHeight; } }); v.play().catch(() => {}); t.v0 = v; }
  });
  const FOC = [{ ta: [0, .7, 0], r: 8.4, yaw: .0 }, { ta: [0, .82, -.3], r: 4.6, yaw: 0 }, { ta: [-1.5, .47, .42], r: 2.7, yaw: -.5 }, { ta: [1.55, .86, .28], r: 4.3, yaw: .42 }];
  let f = 0, yaw = .5, yv = 0, yt = 0, pit = .16, R = 11, ta = [0, .62, 0], down = false, lx = 0, moved = 0;
  const btns = $$('.mq__sel button');
  const focus = k => { f = k + 1; yt = FOC[f].yaw; btns.forEach(b => b.classList.toggle('is-on', +b.dataset.f === k)); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) focus(+b.dataset.f); });
  const dn = e => { if (e.button || e.target.closest('button,a')) return; down = true; lx = e.clientX; moved = 0; try { el.setPointerCapture(e.pointerId); } catch {} };
  const mv = e => { if (!down) return; const d = e.clientX - lx; lx = e.clientX; moved += Math.abs(d); yt -= d * .006; yv = -d * .3; };
  const up = () => { down = false; };
  el.addEventListener('pointerdown', dn); addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const onWheel = e => { e.preventDefault(); yt += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * .0022; };
  el.addEventListener('wheel', onWheel, { passive: false });
  const onKey = e => { if (e.key === 'ArrowRight') focus((f) % 3); else if (e.key === 'ArrowLeft') focus((f + 1) % 3); else if (e.key === '0') focus(-1); };
  addEventListener('keydown', onKey);
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const F = FOC[f], py = yaw;
    yaw = damp(yaw, clamp(yt, F.yaw - 1.15, F.yaw + 1.15) + (reduced || down ? 0 : Math.sin(t * .35) * .05), 4, dt);
    yt = clamp(yt, F.yaw - 1.15, F.yaw + 1.15);
    R = damp(R, F.r * (st.narrow ? 1.55 : 1), 3.2, dt); for (let i = 0; i < 3; i++) ta[i] = damp(ta[i], F.ta[i], 3.2, dt);
    T.forEach((x, i) => { if (x.video && x.video.readyState >= 2) { gl.bindTexture(gl.TEXTURE_2D, x.tex); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, x.video); x.vok = true; } catch {} } });
    gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p);
    T.forEach((x, i) => bindTex(gl, i, x.tex, U[`uT${i}`]));
    gl.uniform3f(U.uRo, ta[0] + Math.sin(yaw) * R * Math.cos(pit), Math.max(.12, ta[1] + Math.sin(pit) * R), ta[2] + Math.cos(yaw) * R * Math.cos(pit));
    gl.uniform3f(U.uTa, ta[0], ta[1], ta[2]); gl.uniform3f(U.uAs, T[0].a, T[1].a, T[2].a);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform1f(U.uVA, st.W / st.H); gl.uniform1f(U.uNight, night() ? 1 : 0); gl.uniform1f(U.uT, t);
    Q.draw();
    pulse.v = clamp((yaw - py) / Math.max(dt, .001) * .4, -1.2, 1.2);
  });
  return () => { alive = false; stop(); st.destroy(); el.removeEventListener('pointerdown', dn); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey); T.forEach(x => { const v = x.v0; if (v) { v.pause(); v.removeAttribute('src'); v.load(); } }); pulse.v = 0; gl.getExtension('WEBGL_lose_context')?.loseContext(); };
});
