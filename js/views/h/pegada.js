// DESIGN · Muro de pegada. Los posts, pegados con cola en una pared: arrugas, burbujas y
// bordes que no terminan de agarrar. Coges un cartel por la esquina y lo despegas: el
// papel se dobla, enseña su dorso y debajo está la lámina siguiente de ese carrusel.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow } from '../../lib.js';
import { pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell, stage, pointer, prog, quad, VS, bindTex, GL_COMMON, night } from './kit.js';
import { POSTS, NP, slideAtlas, ATLAS, esc, pad } from './des.js';

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uAt; uniform vec2 uRes, uCell, uGrid, uOrg, uCur; uniform float uVA, uT, uNight, uAct, uPeel;
uniform float uTop[6]; uniform float uG0[6]; uniform float uCnt[6];
float gTop(float id){ float r = 0.; for(int i=0;i<6;i++){ if(abs(float(i)-id) < .5) r = uTop[i]; } return r; }
float gG0(float id){ float r = 0.; for(int i=0;i<6;i++){ if(abs(float(i)-id) < .5) r = uG0[i]; } return r; }
float gCnt(float id){ float r = 1.; for(int i=0;i<6;i++){ if(abs(float(i)-id) < .5) r = uCnt[i]; } return r; }
${GL_COMMON}
${ATLAS}
// Cartel pegado: su lámina, con las arrugas y la luz rasante de la pared
vec3 poster(float id, float k, vec2 l, vec2 wp){
  vec3 c = slide(uAt, gG0(id)+mod(k, gCnt(id)), l);
  float w = fbm(wp*9.+id*7.)-.5, w2 = vn(wp*34.+id*3.)-.5;
  float e = min(min(l.x, 1.-l.x), min(l.y, 1.-l.y));
  c *= 1.+w*.16+w2*.05;                                  // arrugas grandes y grano de la cola
  c = mix(c, c*.82+.1, smoothstep(.55,.8,fbm(wp*3.4+id))*.35); // zonas húmedas
  c *= .9+.1*smoothstep(0., .03, e);
  return c;
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), p = (uv-.5)*vec2(uVA,1.);
  // Pared: enlucido con restos de carteles anteriores
  vec3 wall = mix(vec3(.78,.77,.74), vec3(.13,.13,.125), uNight)*(.93+.1*fbm(p*5.)+.04*vn(p*60.));
  wall = mix(wall, wall*1.12, smoothstep(.62,.7,fbm(p*2.3+9.))*.5);
  vec2 g = (p-uOrg)/uCell; vec2 id2 = floor(g); vec2 l = fract(g);
  vec3 col = wall;
  if(id2.x >= 0. && id2.x < uGrid.x && id2.y >= 0. && id2.y < uGrid.y){
    float id = id2.y*uGrid.x+id2.x;
    // Cada cartel está un poco torcido y deja ver la pared entre ellos
    float jx = (h21(vec2(id, 3.))-.5)*.05, jy = (h21(vec2(id, 8.))-.5)*.04, rot = (h21(vec2(id, 5.))-.5)*.05;
    vec2 q = (l-.5); q = vec2(q.x*cos(rot)-q.y*sin(rot), q.x*sin(rot)+q.y*cos(rot))/vec2(.9,.92)+.5+vec2(jx,jy);
    if(q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.){
      float top = gTop(id);
      vec3 under = poster(id, top+1., q, p)*.97;
      vec3 c = poster(id, top, q, p);
      if(abs(id-uAct) < .5 && uPeel > .001){
        // Despegado: pliegue perpendicular a la línea esquina → cursor
        vec2 cn = vec2(1., 1.), m = mix(cn, clamp(uCur, vec2(-.3), vec2(1.)), uPeel);
        vec2 d = cn-m; float len = length(d)+1e-4; vec2 n = d/len, mid = (cn+m)*.5;
        float s = dot(q-mid, n);
        if(s > 0.){ c = under*(1.-.3*exp(-s*9.)); }        // lo que ya está al aire: se ve la de debajo, con sombra junto al pliegue
        else {
          vec2 r = q-2.*s*n;                                // punto del papel que cae aquí al doblarse
          if(r.x < 1. && r.y < 1. && r.x > 0. && r.y > 0. && -s < len*.5){
            float cyl = clamp(-s/(len*.5), 0., 1.);
            vec3 back = vec3(.9,.89,.86)*(.72+.3*sin(cyl*3.14159))*(.96+.05*vn(r*90.));
            back = mix(back, back*lum(poster(id, top, r, p))*1.25, .16);   // la tinta se transparenta
            c = back;
          } else c *= 1.-.28*exp(s*14.)*step(s, 0.);        // sombra de la solapa
        }
      }
      col = c;
      vec2 e2 = min(q, 1.-q); col = mix(wall*.8, col, smoothstep(0., .004, min(e2.x, e2.y)));
    }
  }
  col *= 1.-.14*smoothstep(.3, 1., length(p));
  gl_FragColor = vec4(col, 1.);
}`;

export function mountPegada(root) {
  const { el, canvas, $ } = shell(root, 'pegada', {
    kicker: 'Muro de pegada · tira de una esquina',
    hint: isNarrow() ? 'Arrastra desde la esquina de un cartel para despegarlo' : 'Coge un cartel cerca de su esquina de abajo a la derecha y tira: debajo está la lámina siguiente',
    html: '<p class="ds__meta pg__meta"><span id="pg-k"></span><b id="pg-t"></b></p>',
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  const st = stage(el, canvas, { maxDpr: 1.5 });
  const A = slideAtlas(gl, () => el.classList.add('is-ready')), ptr = pointer(el);
  const top = POSTS.map(() => 0);
  let act = -1, peel = 0, grab = false, cur = [1, 1], done = 0, hov = -1;
  const geo = () => { const cols = st.narrow ? 2 : 3, rows = st.narrow ? 3 : 2, va = st.W / st.H, ch = Math.min((st.narrow ? .62 : .72) / rows, (va * .86 / cols) / .8), cw = ch * .8; return { cols, rows, cw, ch, ox: -cols * cw / 2 + (st.narrow ? 0 : va * .06), oy: -rows * ch / 2 + .02 }; };
  const at = (x, y) => { const g = geo(), px = (x / st.W - .5) * st.W / st.H, py = y / st.H - .5, gx = (px - g.ox) / g.cw, gy = (py - g.oy) / g.ch, i = Math.floor(gx), j = Math.floor(gy); if (i < 0 || j < 0 || i >= g.cols || j >= g.rows) return null; return { id: j * g.cols + i, u: (gx - i - .5) / .9 + .5, v: (gy - j - .5) / .92 + .5 }; };
  const dn = e => { if (e.button || e.target.closest('a,button')) return; const b = el.getBoundingClientRect(), h = at(e.clientX - b.left, e.clientY - b.top); if (h && h.id < NP) { act = h.id; grab = true; done = 0; cur = [h.u, h.v]; try { el.setPointerCapture(e.pointerId); } catch {} } };
  const up = () => { if (!grab) return; grab = false; const d = Math.hypot(1 - cur[0], 1 - cur[1]); if (d > .75) { done = 1; sound.tick?.(); } };
  el.addEventListener('pointerdown', dn); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const kEl = $('#pg-k'), tEl = $('#pg-t');
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const p = ptr.update(dt, 30), h = p.has ? at(p.x, p.y) : null;
    if (grab && h && h.id === act) cur = [h.u, h.v]; else if (grab && p.has) { const g = geo(), c = act % g.cols, r = Math.floor(act / g.cols); cur = [((p.x / st.W - .5) * st.W / st.H - g.ox) / g.cw - c, (p.y / st.H - .5 - g.oy) / g.ch - r].map(x => (x - .5) / .9 + .5); }
    // Al soltar: si se tiró lo bastante, termina de salir; si no, vuelve a pegarse
    if (!grab && act >= 0) {
      if (done) { cur[0] = damp(cur[0], -1.4, 7, dt); cur[1] = damp(cur[1], -1.4, 7, dt); if (cur[0] < -1.2) { top[act] = mod(top[act] + 1, POSTS[act].slides.length); act = -1; peel = 0; done = 0; hov = -1; } }
      else { peel = damp(peel, 0, 9, dt); if (peel < .01) act = -1; }
    } else if (grab) peel = damp(peel, 1, 14, dt);
    // Sin tocar nada, la esquina del cartel que señalas se levanta un poco
    const idle = !grab && act < 0 && h && h.id < NP && p.type === 'mouse' && p.seen > 0;
    const hi = h && h.id < NP ? h.id : -1;
    if (hi !== hov && !grab && !done) { hov = hi; if (hi >= 0) { const po = POSTS[hi]; kEl.textContent = `${po.n} · ${po.tag} · lámina ${pad(top[hi] + 1)} / ${pad(po.slides.length)}`; tEl.textContent = po.title; } }
    const g = geo();
    gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p); bindTex(gl, 0, A.tex, U.uAt);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uCell, g.cw, g.ch); gl.uniform2f(U.uGrid, g.cols, g.rows); gl.uniform2f(U.uOrg, g.ox, g.oy);
    gl.uniform1f(U.uVA, st.W / st.H); gl.uniform1f(U.uT, t); gl.uniform1f(U.uNight, night() ? 1 : 0);
    if (idle) { gl.uniform1f(U.uAct, h.id); gl.uniform1f(U.uPeel, .16 + Math.sin(t * 2.2) * .02); gl.uniform2f(U.uCur, .2, .2); }
    else { gl.uniform1f(U.uAct, act); gl.uniform1f(U.uPeel, act >= 0 ? Math.max(peel, done) : 0); gl.uniform2f(U.uCur, cur[0], cur[1]); }
    gl.uniform1fv(U.uTop, POSTS.map((_, i) => top[i])); gl.uniform1fv(U.uG0, POSTS.map(po => po.slides[0].g)); gl.uniform1fv(U.uCnt, POSTS.map(po => po.slides.length));
    Q.draw();
    pulse.v = grab ? clamp(p.speed / 2600, 0, 1) : 0;
  });
  return () => { stop(); st.destroy(); A.stop(); ptr.destroy(); el.removeEventListener('pointerdown', dn); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); pulse.v = 0; gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
