// HOME · Visor. La home vista por el visor de una cámara. Cuatro objetivos, uno por
// sección (los mismos que marca el HUD en toda la web), cada uno con su óptica:
// distorsión, profundidad de campo, color en los bordes y encuadre. El anillo cambia de
// objetivo, el cursor es el punto de enfoque y disparar entra en la sección.
import { getGL, ticker, damp, clamp, lerp, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell, stage, pointer, prog, quad, VS, bindTex, SECTIONS, GL_COMMON, pad } from './kit.js';

// k1: distorsión (− barril, + cojín) · zoom · ca: color en bordes · vig: viñeta ·
// dof: [radial, banda] · ratio del encuadre
const LENS = [
  { mm: '35', f: 'F/2.0', sp: '1/250', k1: -.1, zoom: 1, ca: .012, vig: .3, dof: [.35, 0], ratio: 16 / 9, name: 'Gran angular' },
  { mm: '100', f: 'F/4', sp: '1/60', k1: .035, zoom: 1.08, ca: .004, vig: .18, dof: [0, .7], ratio: 4 / 5, name: 'Macro' },
  { mm: '24', f: 'F/2.8', sp: '1/500', k1: -.3, zoom: .82, ca: .03, vig: .5, dof: [.15, 0], ratio: 9 / 16, name: 'Ojo de pez' },
  { mm: '85', f: 'F/1.2', sp: '1/125', k1: .02, zoom: 1.35, ca: .006, vig: .34, dof: [1, 0], ratio: 3 / 2, name: 'Retrato' },
].map((l, i) => ({ ...l, sec: SECTIONS[i], src: i === 3 ? '../assets/home/top.webp' : i === 1 ? '../assets/id/tribal.webp' : SECTIONS[i].img }));
const STEP = 360;

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uA, uB; uniform vec2 uRes, uFocus, uSway, uDof, uFrame;
uniform vec4 uLens; uniform float uVA, uIA, uIB, uMix, uDefocus, uTaps, uShut;
${GL_COMMON}
vec3 img(vec2 c, float lod){
  float r2 = dot(c,c);
  vec2 d = c*(1.+uLens.x*r2)/(1.+uLens.x*.18)/uLens.y + uSway;
  vec2 uv = d/vec2(uVA,1.)+.5;
  vec3 a = texture2D(uA, cover(uv, uVA, uIA, vec2(.5,.42)), lod).rgb;
  if(uMix < .002) return a;
  vec3 b = texture2D(uB, cover(uv, uVA, uIB, vec2(.5,.42)), lod).rgb;
  return mix(a, b, uMix);
}
vec3 blur(vec2 c, float R){
  if(R < .08) return img(c, 0.);
  vec3 s = vec3(0.); float lod = max(0., log2(R/2.6));
  for(int i=0;i<14;i++){
    if(float(i) >= uTaps) break;
    float a = float(i)*2.39996, r = sqrt((float(i)+.5)/uTaps);
    s += img(c + vec2(cos(a),sin(a))*r*R/uRes.y, lod);
  }
  return s/uTaps;
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  vec2 c = (uv-.5)*vec2(uVA,1.), fc = (uFocus-.5)*vec2(uVA,1.);
  // Profundidad de campo: fuera del punto (o de la banda) de enfoque, todo se abre
  float dr = smoothstep(.1,.62,length(c-fc)), db = smoothstep(.12,.5,abs(c.y-fc.y));
  float R = uDefocus + (uDof.x*dr*dr*26. + uDof.y*db*db*26.)*uRes.y/900.;
  float r2 = dot(c,c), k = uLens.z*r2 + uDefocus*.0006;
  vec3 col = vec3(blur(c*(1.+k), R).r, blur(c, R).g, blur(c*(1.-k), R).b);
  // Telémetro: en el recuadro central la imagen va doble hasta que enfocas
  vec2 q = abs(c-fc)-vec2(.085,.05);
  float patch = 1.-smoothstep(-.002,.002,max(q.x,q.y));
  vec3 ghost = img(c+vec2(uDefocus*.0045,0.), 0.);
  col = mix(col, mix(img(c-vec2(uDefocus*.0015,0.), 0.), ghost*vec3(1.08,1.,.82), .5)*1.04, patch*.9);
  col *= 1.-uLens.w*smoothstep(.25,1.05,length(c)/length(vec2(uVA,1.)*.5)*.9);
  // Fuera de las líneas de encuadre, el visor se apaga un punto
  vec2 fq = abs(c-vec2(0.,-.03))-uFrame*.5;
  col *= 1.-.46*smoothstep(0.,.004,max(fq.x,fq.y));
  // Obturador de plano focal: una rendija que cruza de arriba abajo
  float cur = smoothstep(uShut*1.5-.5-.02, uShut*1.5-.5+.02, uv.y)*step(.001,uShut) + step(1.,uShut);
  col *= 1.-clamp(cur,0.,1.)*step(.001,uShut);
  gl_FragColor = vec4(col, 1.);
}`;

export function mountVisor(root) {
  const { el, canvas, $, $$ } = shell(root, 'visor', {
    gesture: 'x',
    hint: isNarrow() ? 'Desliza para cambiar de objetivo · toca el botón para disparar' : 'Rueda, arrastra o ← → para cambiar de objetivo · el cursor enfoca · clic o Enter para disparar',
    html: `<div class="vs__frame" id="vs-frame" aria-hidden="true"><i></i><i></i><i></i><i></i>
        <p class="vs__sec"><b id="vs-n">01</b><span class="display" id="vs-t">Advertising</span></p>
        <p class="vs__lens"><span id="vs-name">Gran angular</span><b id="vs-mm">35 MM</b></p>
        <p class="vs__data"><span id="vs-sp">1/250</span><span id="vs-f">F/2.0</span><span>ISO 400</span><span class="vs__af" id="vs-af">AF</span><span>[ <b id="vs-left">07</b> ]</span></p>
      </div>
      <i class="vs__af-pt" id="vs-pt" aria-hidden="true"></i>
      <div class="vs__ring" id="vs-ring" role="tablist" aria-label="Objetivos"><i class="vs__mark" aria-hidden="true"></i><div class="vs__tape" id="vs-tape">${LENS.map((l, i) =>
        `<button type="button" role="tab" data-i="${i}" data-cursor-ui><small>${l.sec.n}</small><b>${l.mm}</b><span>mm</span></button>`).join('')}</div></div>
      <button type="button" class="vs__shoot" id="vs-shoot" data-cursor-ui aria-label="Disparar: entrar en la sección"><i></i></button>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat'); el.insertAdjacentHTML('afterbegin', `<img class="hx__flat" src="${LENS[0].src}" alt="">`); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  const st = stage(el, canvas, { maxDpr: 1.5 });
  const ptr = pointer(el);
  let alive = true;
  const T = LENS.map(() => null);
  LENS.forEach((l, i) => loadImage(l.src).then(im => { if (!alive) return; T[i] = { tex: texture(gl, im, { mips: true }), a: im.naturalWidth / im.naturalHeight }; if (i === 0) el.classList.add('is-ready'); }).catch(() => {}));

  const n = LENS.length;
  let shot = 0, shooting = false, hunt = 0, huntV = 0, lastI = 0, fxp = .5, fyp = .45;
  const flow = createFlow(el, { axis: 'x', stiffness: 7, step: STEP, min: 0, max: (n - 1) * STEP, snap: t => Math.round(t / STEP) * STEP,
    onTap: e => { if (!e.target.closest('button,a')) shoot(); } });
  const shoot = () => {
    if (shooting) return;
    const i = clamp(Math.round(flow.pos / STEP), 0, n - 1);
    shooting = true; sound.shutter?.();
    setTimeout(() => { location.hash = `#/${LENS[i].sec.id}`; }, reduced ? 0 : 230);
  };
  $('#vs-shoot').addEventListener('click', shoot);
  const onTab = e => { const b = e.target.closest('[data-i]'); if (b) flow.to(+b.dataset.i * STEP); };
  $('#vs-ring').addEventListener('click', onTab);
  const onKey = e => { if (e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey) return; if (e.key === 'Enter') { e.preventDefault(); shoot(); } };
  addEventListener('keydown', onKey);

  const frame = $('#vs-frame'), tape = $('#vs-tape'), tabs = $$('#vs-tape button'), pt = $('#vs-pt'), af = $('#vs-af');
  const set = (id, v) => { $(id).textContent = v; };
  const label = i => {
    const l = LENS[i];
    set('#vs-n', l.sec.n); set('#vs-t', l.sec.label); set('#vs-name', l.name); set('#vs-mm', `${l.mm} MM`); set('#vs-sp', l.sp); set('#vs-f', l.f);
    set('#vs-left', l.sec.count ? pad(l.sec.count) : '∞');
    tabs.forEach((b, k) => { b.classList.toggle('is-on', k === i); b.setAttribute('aria-selected', k === i); });
  };
  label(0);

  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt);
    const r = clamp(flow.pos / STEP, 0, n - 1), i0 = Math.min(n - 2, Math.floor(r)), tt = r - i0, e = tt * tt * (3 - 2 * tt);
    const a = LENS[i0], b = LENS[i0 + 1], near = Math.round(r);
    if (near !== lastI) { lastI = near; label(near); huntV = 9; sound.tick?.(); }
    // Al llegar, el enfoque busca: se pasa, vuelve y clava
    huntV += (-hunt * 150 - huntV * 11) * dt; hunt += huntV * dt;
    const moving = Math.sin(Math.PI * tt);
    const defocus = (moving * 34 + Math.abs(hunt) * 30) * st.ch / 900;
    af.classList.toggle('is-ok', defocus < 1.2); pt.classList.toggle('is-ok', defocus < 1.2);
    // Punto de enfoque: sigue al cursor con algo de retraso
    const p = ptr.update(dt, 10), has = p.has && (p.type === 'mouse' ? p.seen > 0 : true);
    fxp = damp(fxp, has ? p.x / st.W : .5, 8, dt); fyp = damp(fyp, has ? p.y / st.H : .45, 8, dt);
    pt.style.transform = `translate3d(${(fxp * st.W).toFixed(1)}px,${(fyp * st.H).toFixed(1)}px,0)`;
    // Líneas de encuadre del objetivo
    const ratio = lerp(a.ratio, b.ratio, e), fh = Math.min(st.H * (st.narrow ? .5 : .66), st.W * (st.narrow ? .84 : .6) / ratio), fw = fh * ratio;
    frame.style.width = `${fw.toFixed(1)}px`; frame.style.height = `${fh.toFixed(1)}px`;
    tape.style.transform = `translate3d(${(-r * (st.narrow ? 84 : 112)).toFixed(1)}px,0,0)`;
    if (shooting) shot = Math.min(1, shot + dt / .2);
    const A = T[i0], B = T[i0 + 1];
    if (!A) return;
    gl.viewport(0, 0, st.cw, st.ch);
    gl.useProgram(P.p);
    bindTex(gl, 0, A.tex, U.uA); bindTex(gl, 1, (B || A).tex, U.uB);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform1f(U.uVA, st.W / st.H); gl.uniform1f(U.uIA, A.a); gl.uniform1f(U.uIB, (B || A).a);
    gl.uniform1f(U.uMix, B ? e : 0);
    gl.uniform4f(U.uLens, lerp(a.k1, b.k1, e), lerp(a.zoom, b.zoom, e) * (1 + moving * .12), lerp(a.ca, b.ca, e), lerp(a.vig, b.vig, e));
    gl.uniform2f(U.uDof, lerp(a.dof[0], b.dof[0], e), lerp(a.dof[1], b.dof[1], e));
    gl.uniform2f(U.uFocus, fxp, fyp); gl.uniform2f(U.uFrame, fw / st.H, fh / st.H);
    // Pulso de quien sujeta la cámara
    gl.uniform2f(U.uSway, reduced ? 0 : Math.sin(t * .9) * .004 + Math.sin(t * 2.3) * .0015 + (fxp - .5) * .02, reduced ? 0 : Math.cos(t * .7) * .004 + (fyp - .5) * .014);
    gl.uniform1f(U.uDefocus, defocus); gl.uniform1f(U.uTaps, st.narrow ? 8 : 12); gl.uniform1f(U.uShut, shot);
    Q.draw();
  });
  return () => { alive = false; stop(); st.destroy(); ptr.destroy(); flow.destroy(); removeEventListener('keydown', onKey); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
