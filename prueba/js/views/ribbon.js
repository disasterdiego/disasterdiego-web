// ADVERTISING · Cinta: una tira infinita de marcos. Cada marco es una ventana estrecha
// sobre su imagen: al cruzar la pantalla la imagen se desliza por dentro (parallax interior)
// y el marco del centro se abre hasta enseñar la portada entera. Con la velocidad la cinta
// se curva como un cilindro, se separa y dispersa el color. Rueda, arrastre y flechas.
import { PROJECTS } from '../data.js';
import { setCursorLabel, carryTo } from '../main.js';
import { createFlow } from '../flow.js';
import { getGL, program, texture, loadImage, ticker, damp, clamp, dpr, opt, esc, isNarrow, mod } from '../lib.js';

const VS = `precision highp float;
attribute vec2 aPos; varying vec2 vUv; varying float vEdge;
uniform vec2 uRes; uniform float uX, uW, uH, uY, uK, uVel;
void main(){
  vUv = aPos;
  float x = uX + (aPos.x-.5)*uW;
  float y = uY + (aPos.y-.5)*uH;
  float nx = x/(uRes.x*.5);
  // Cilindro: la cinta se curva alejándose hacia los bordes
  float th = x*uK;
  float xb = sin(th)/uK;
  float z = (1.-cos(th))/uK;
  // Al moverse, la tela se tensa: un poco más alta en los extremos
  y *= 1. + abs(uVel)*.07*nx*nx;
  vEdge = nx;
  gl_Position = vec4(xb/(uRes.x*.5), -y/(uRes.y*.5), 0., 1. + z/(uRes.x*.9));
}`;

const FS = `precision highp float;
varying vec2 vUv; varying float vEdge; uniform sampler2D uTex;
uniform vec2 uCover, uSize; uniform vec3 uPaper;
uniform float uWin, uPan, uReady, uVel, uDim, uLift;
void main(){
  // Ventana sobre la imagen ancha: se desplaza con la posición del marco en pantalla
  float u = .5 + (vUv.x-.5)*uWin + uPan;
  vec2 t = (vec2(u, vUv.y)-.5)*uCover+.5;
  float v = abs(uVel);
  float blur = (1.-uReady)*5.5 + v*1.6 + uDim*.6;
  // Dispersión de lente en el sentido del movimiento, más fuerte hacia los bordes
  float ca = uVel*(.006+.012*vEdge*vEdge) ;
  vec3 c = vec3(texture2D(uTex,t+vec2(ca,0.),blur).r, texture2D(uTex,t,blur).g, texture2D(uTex,t-vec2(ca,0.),blur).b);
  // Los marcos de los lados ceden protagonismo: menos color, un velo de papel
  float l = dot(c, vec3(.299,.587,.114));
  c = mix(c, vec3(l), uDim*.5);
  c = mix(c, uPaper, uDim*.16);
  c += uLift*.035;
  // Velo: la imagen llega desde el papel, enfocándose
  c = mix(uPaper*.95, c, uReady);
  vec2 q = abs(vUv-.5)*uSize - uSize*.5 + 2.;
  float a = 1.-smoothstep(-.6,.6,length(max(q,0.))+min(max(q.x,q.y),0.)-2.);
  gl_FragColor = vec4(c,1.)*a;
}`;

const pad = n => String(n).padStart(2, '0');
const S = t => t * t * (3 - 2 * t);

export function mountRibbon(root, { index } = {}) {
  const list = PROJECTS.advertising, N = list.length;
  root.innerHTML = `<canvas class="stage" aria-hidden="true"></canvas>
    <div class="rb" data-gesture="x">
      <div class="rb__meta">
        <p class="rb__n" aria-hidden="true"><b></b><i>/ ${pad(N)}</i></p>
        <h2 class="rb__t display" aria-live="polite"></h2>
        <p class="rb__d"><span></span><span></span><span></span></p>
      </div>
      <div class="rb__rule" aria-hidden="true">${list.map((_, i) => `<i style="--i:${i}"></i>`).join('')}<b></b></div>
    </div>`;
  const canvas = root.querySelector('canvas');
  const gl = getGL(canvas, { preserveDrawingBuffer: true });
  const meta = root.querySelector('.rb__meta'), nEl = meta.querySelector('.rb__n b'), tEl = meta.querySelector('.rb__t');
  const dEls = [...meta.querySelectorAll('.rb__d span')], needle = root.querySelector('.rb__rule b');
  if (!gl) {
    canvas.remove();
    root.insertAdjacentHTML('beforeend', `<div class="fallback-grid">${list.map(p => `<a href="#/p/${p.id}"><img src="${opt(p.cover, 900)}" alt="${esc(p.title)}" loading="lazy"><span>${esc(p.title)}</span></a>`).join('')}</div>`);
    return { destroy() {}, focus() {} };
  }
  const prog = program(gl, VS, FS), U = prog.u;
  gl.useProgram(prog.p);
  const G = 24, verts = [], idx = [];
  for (let y = 0; y <= 2; y++) for (let x = 0; x <= G; x++) verts.push(x / G, y / 2);
  for (let y = 0; y < 2; y++) for (let x = 0; x < G; x++) { const a = y * (G + 1) + x, b = a + 1, c = a + G + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog.p, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const blank = texture(gl, null);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([226, 224, 219, 255]));
  let alive = true;
  const items = list.map(p => ({ p, t: blank, ratio: 16 / 9, ready: 0, inn: 0, rect: null }));
  items.forEach(it => loadImage(opt(it.p.cover, isNarrow() ? 900 : 1600)).then(img => {
    if (!alive) return;
    it.t = texture(gl, img, { mips: true });
    it.ratio = img.naturalWidth / img.naturalHeight;
    it.ready = 1;
  }).catch(() => {}));

  // Medidas (px CSS): alto común, marco estrecho y marco abierto
  let W = 0, H = 0, ch = 0, wn = 0, ww = 0, gap = 0, cy = 0;
  const size = () => {
    const r = root.getBoundingClientRect(), d = dpr();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const narrow = isNarrow();
    ch = Math.round(H * (narrow ? .46 : .54));
    ww = Math.min(W * (narrow ? .86 : .62), ch * 16 / 9);
    ch = Math.min(ch, ww * 9 / 16 * 1.02);
    wn = narrow ? ww * .36 : ch * .62;
    gap = narrow ? 10 : 18;
    cy = -H * (narrow ? .07 : .045);
    root.style.setProperty('--rbw', `${Math.round(ww)}px`);
    root.style.setProperty('--rby', `${Math.round(H / 2 + cy + ch / 2)}px`);
  };
  size();
  addEventListener('resize', size);

  // Posición del centro de un marco a d posiciones del foco (integral de anchos + huecos)
  const PITCH = 560; // px de gesto por proyecto
  const widthAt = d => wn + (ww - wn) * (1 - S(Math.min(1, Math.abs(d))));
  const centerAt = (d, g) => {
    const a = Math.abs(d), k = ww - wn;
    const x = a < 1 ? wn * a + k * (a - a ** 3 + a ** 4 / 2) + g * a : wn + k * .5 + g + (a - 1) * (wn + g);
    return Math.sign(d) * x;
  };

  let active = -1, hoverI = -1, px = -1e4, py = -1e4, labelOn = false;
  const setActive = i => {
    if (i === active) return;
    active = i;
    index?.setActive(i);
    const p = list[i];
    meta.classList.remove('is-in');
    void meta.offsetWidth;
    nEl.textContent = pad(i + 1);
    tEl.textContent = p.title;
    dEls[0].textContent = p.cat || ''; dEls[1].textContent = p.date || ''; dEls[2].textContent = p.client || '';
    meta.classList.add('is-in');
  };

  const flow = createFlow(root, {
    axis: 'x', stiffness: 8, step: PITCH,
    snap: t => Math.round(t / PITCH) * PITCH,
    onTap: e => {
      if (e.target.closest('a,button')) return;
      const it = items.find(o => o.rect && e.clientX >= o.rect.l && e.clientX <= o.rect.r && e.clientY >= o.rect.t && e.clientY <= o.rect.b);
      if (!it) return;
      const i = items.indexOf(it);
      if (i === active && Math.abs(it.d) < .35) carryTo(`#/p/${it.p.id}`, { left: it.rect.l, top: it.rect.t, width: it.rect.r - it.rect.l, height: it.rect.b - it.rect.t }, opt(it.p.cover, 1600));
      else flow.by(it.d * PITCH);
    },
  });
  const onMove = e => { px = e.clientX; py = e.clientY; };
  const onLeave = () => { px = py = -1e4; };
  root.addEventListener('pointermove', onMove, { passive: true });
  root.addEventListener('pointerleave', onLeave);

  const paper = () => (document.documentElement.classList.contains('is-night') ? [.067, .067, .063] : [.953, .949, .933]);
  let vis = 0;
  const stop = ticker.add(dt => {
    const v = flow.update(dt), av = Math.abs(v);
    vis = damp(vis, 1, 4, dt);
    const u = flow.pos / PITCH;
    setActive(mod(Math.round(u), N));
    const g = gap * (1 + av * 2.2);
    const k = (.5 + 1.7 * av) / W;
    const rb = root.getBoundingClientRect();
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes, W, H);
    gl.uniform1f(U.uK, k);
    gl.uniform1f(U.uVel, v);
    gl.uniform3fv(U.uPaper, paper());
    hoverI = -1;
    items.forEach((it, i) => {
      // La copia más cercana al foco (la cinta no se acaba)
      let d = mod(i - u + N / 2, N) - N / 2;
      it.d = d;
      it.inn = damp(it.inn, it.ready, 3.2, dt);
      it.rect = null;
      for (const dd of [d, d + N, d - N]) {
        const w = widthAt(dd), x = centerAt(dd, g);
        if (Math.abs(x) - w / 2 > W / 2 + 60) continue;
        const near = 1 - S(Math.min(1, Math.abs(dd)));
        // Entrada: los marcos llegan desde la derecha, escalonados
        const enter = (1 - vis) * (160 + Math.abs(dd) * 90);
        const X = x + enter;
        if (dd === d) {
          it.rect = { l: rb.left + W / 2 + X - w / 2, r: rb.left + W / 2 + X + w / 2, t: rb.top + H / 2 + cy - ch / 2, b: rb.top + H / 2 + cy + ch / 2 };
          if (px >= it.rect.l && px <= it.rect.r && py >= it.rect.t && py <= it.rect.b) hoverI = i;
        }
        const win = w / ww;
        const cover = it.ratio > ww / ch ? [(ww / ch) / it.ratio, 1] : [1, it.ratio / (ww / ch)];
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, it.t);
        gl.uniform1i(U.uTex, 0);
        gl.uniform1f(U.uX, X); gl.uniform1f(U.uW, w); gl.uniform1f(U.uH, ch); gl.uniform1f(U.uY, cy);
        gl.uniform2f(U.uSize, w, ch);
        gl.uniform2f(U.uCover, cover[0], cover[1]);
        gl.uniform1f(U.uWin, win);
        gl.uniform1f(U.uPan, clamp(X / (W * .5), -1, 1) * (.5 - win / 2) * .92);
        gl.uniform1f(U.uReady, it.inn * vis);
        gl.uniform1f(U.uDim, 1 - near);
        gl.uniform1f(U.uLift, hoverI === i ? 1 : 0);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
    });
    // Aguja de la regla: posición continua, como la escala de un objetivo
    const f = mod(u, N) / N;
    needle.style.transform = `translateX(${(f * 100).toFixed(3)}cqw)`;
    root.style.setProperty('--rbv', av.toFixed(3));
    const want = hoverI >= 0 && !flow.dragging;
    if (want !== labelOn || (want && hoverI !== mountRibbon._h)) {
      labelOn = want; mountRibbon._h = hoverI;
      setCursorLabel(want ? (hoverI === active ? 'Abrir' : esc(list[hoverI].title)) : '');
    }
  });

  return {
    focus(i) { if (i >= 0 && items[i]) flow.by(items[i].d * PITCH); },
    destroy() {
      alive = false;
      stop();
      flow.destroy();
      setCursorLabel('');
      removeEventListener('resize', size);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
