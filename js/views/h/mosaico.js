// ADVERTISING · Mosaico vivo. Todas las campañas a la vez, en una pared de ladrillos que
// no se acaba. Cada pieza se mueve dentro de su hueco (Monidero reproduce su spot) y el
// cursor abomba la rejilla como una lente: la que señalas crece y empuja a las vecinas.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow, texture } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, pointer, prog, quad, VS, bindTex, videoSource, GL_COMMON, night } from './kit.js';
import { ADS, N, metaHTML, meta, open } from './adv.js';
import { loadImage } from '../../lib.js';

const TW = 640, TH = 400, COLS = 4;
const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uAtlas, uVid; uniform vec2 uRes, uM, uCell; uniform float uVA, uScroll, uT, uLens, uVidOn, uVidA, uNight, uVel;
${GL_COMMON}
const float NP = ${N}.;
float pick(vec2 id){ return mod(id.x*3.+id.y*5.+floor(id.y/2.)*2., NP); }
vec3 tile(float idx, vec2 uv, vec2 id){
  // Cada pieza respira dentro de su hueco, a su ritmo
  float ph = h21(id)*6.28;
  uv = (uv-.5)/(1.1+.05*sin(uT*.35+ph)) + .5 + vec2(sin(uT*.23+ph), cos(uT*.19+ph))*.022;
  float ca = uCell.x/uCell.y, ia = ${TW}./${TH}.;
  vec2 s = ca > ia ? vec2(1., ia/ca) : vec2(ca/ia, 1.);
  vec2 iu = (uv-.5)*s+.5;
  if(idx < .5 && uVidOn > .5){ vec2 vs = ca > uVidA ? vec2(1., uVidA/ca) : vec2(ca/uVidA, 1.); return texture2D(uVid, (uv-.5)*vs+.5).rgb; }
  vec2 t = vec2(mod(idx, ${COLS}.), floor(idx/${COLS}.));
  iu = clamp(iu, vec2(.004,.006), vec2(.996,.994));
  return texture2D(uAtlas, (t+iu)/vec2(${COLS}., 2.)).rgb;
}
vec4 cell(vec2 q){
  vec2 g = vec2(q.x/uCell.x, (q.y+uScroll)/uCell.y);
  float row = floor(g.y); g.x += .5*mod(row, 2.);
  vec2 id = vec2(floor(g.x), row), f = fract(g);
  vec2 e = min(f, 1.-f)*uCell*uRes.y;           // distancia al borde, en px
  float gut = smoothstep(2.4, 3.8, min(e.x, e.y));
  return vec4(tile(pick(id), f, id), gut);
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y), p = (uv-.5)*vec2(uVA,1.), c = (uM-.5)*vec2(uVA,1.);
  vec2 d = p-c; float r = length(d), sg = .34;
  float k = uLens*exp(-r*r/(sg*sg));
  vec2 q = c + d*(1.-.5*k);
  // En el borde de la lente el color se separa
  float rim = uLens*exp(-pow((r-sg*.9)/(sg*.35), 2.))*.012 + abs(uVel)*.004;
  vec2 n = d/max(r, 1e-4);
  vec4 cr = cell(q+n*rim), cg = cell(q), cb = cell(q-n*rim);
  vec3 paper = mix(PAPER, vec3(.067,.067,.065), uNight);
  vec3 col = vec3(mix(paper.r, cr.r, cr.a), mix(paper.g, cg.g, cg.a), mix(paper.b, cb.b, cb.a));
  col *= 1.-.1*(1.-k)*uLens;
  gl_FragColor = vec4(col, 1.);
}`;

export function mountMosaico(root) {
  const { el, canvas } = shell(root, 'mosaico', {
    gesture: 'y',
    kicker: 'Mosaico · todas a la vez',
    hint: isNarrow() ? 'Desliza · toca una pieza para abrirla' : 'Mueve el cursor: la lente abomba la pared · rueda para recorrerla · clic para abrir',
    html: metaHTML('mo__meta'),
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  const st = stage(el, canvas, { maxDpr: 1.5 });
  const ptr = pointer(el), M = meta(el);
  let alive = true;
  // Atlas con las siete portadas
  const ac = document.createElement('canvas'); ac.width = TW * COLS; ac.height = TH * 2;
  const ax = ac.getContext('2d'); ax.fillStyle = '#d6d4cd'; ax.fillRect(0, 0, ac.width, ac.height);
  const atlas = texture(gl, ac);
  ADS.forEach((a, i) => loadImage(a.mid).then(im => {
    if (!alive) return;
    const s = Math.max(TW / im.naturalWidth, TH / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s, x = (i % COLS) * TW, y = Math.floor(i / COLS) * TH;
    ax.save(); ax.beginPath(); ax.rect(x, y, TW, TH); ax.clip(); ax.drawImage(im, x + (TW - w) / 2, y + (TH - h) / 2, w, h); ax.restore();
    gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ac);
    el.classList.add('is-ready');
  }).catch(() => {}));
  const vsrc = ADS[0].video, video = vsrc && !reduced ? videoSource(vsrc) : null, vtex = texture(gl, null);
  let vok = false;
  video?.addEventListener('loadeddata', () => { vok = true; });
  video?.play?.().catch(() => {});

  const pickId = (ix, iy) => mod(ix * 3 + iy * 5 + Math.floor(iy / 2) * 2, N);
  let hov = -1, hrect = null;
  const flow = createFlow(el, { axis: 'y', stiffness: 6.5, step: 300, onTap: e => { if (!e.target.closest('a,button') && hov >= 0) open(ADS[hov], hrect); } });
  let lens = 0, mx = .5, my = .5;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), { W, H } = st;
    const p = ptr.update(dt, 14), has = p.has && (p.type === 'mouse' ? p.seen > 0 : p.down);
    mx = p.has ? p.x / W : .5; my = p.has ? p.y / H : .5;
    lens = damp(lens, has ? 1 : 0, 6, dt);
    const rows = st.narrow ? 4.2 : 3.3, ch = 1 / rows, cw = ch * (st.narrow ? .9 : 1.5), va = W / H, scroll = flow.pos / H;
    // Pieza bajo el cursor (en el centro de la lente no hay desplazamiento)
    const qx = (mx - .5) * va, qy = (my - .5) + scroll, row = Math.floor(qy / ch), gx = qx / cw + .5 * mod(row, 2), col = Math.floor(gx);
    const id = pickId(col, row);
    if (p.has) { if (id !== hov) { hov = id; M.set(id); } const k = 1 + lens; const cx = ((col + .5 - .5 * mod(row, 2)) * cw) / va + .5, cy = (row + .5) * ch - scroll + .5; const b = el.getBoundingClientRect(); hrect = { left: b.left + (mx + (cx - mx) * k) * W - cw * H * k / 2, top: b.top + (my + (cy - my) * k) * H - ch * H * k / 2, width: cw * H * k, height: ch * H * k }; }
    else if (hov < 0) { hov = 0; M.set(0); }
    if (vok && video.readyState >= 2) { gl.bindTexture(gl.TEXTURE_2D, vtex); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); } catch { vok = false; } }
    gl.viewport(0, 0, st.cw, st.ch); gl.useProgram(P.p);
    bindTex(gl, 0, atlas, U.uAtlas); bindTex(gl, 1, vtex, U.uVid);
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform2f(U.uM, mx, my); gl.uniform2f(U.uCell, cw, ch);
    gl.uniform1f(U.uVA, va); gl.uniform1f(U.uScroll, scroll); gl.uniform1f(U.uT, t); gl.uniform1f(U.uLens, lens);
    gl.uniform1f(U.uVidOn, vok ? 1 : 0); gl.uniform1f(U.uVidA, vok ? video.videoWidth / video.videoHeight : 1.78); gl.uniform1f(U.uNight, night() ? 1 : 0); gl.uniform1f(U.uVel, vel);
    Q.draw();
  });
  return () => { alive = false; stop(); st.destroy(); ptr.destroy(); flow.destroy(); if (video) { video.pause(); video.removeAttribute('src'); video.load(); } gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
