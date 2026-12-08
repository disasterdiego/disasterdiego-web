// HOME · Foco (prueba): los proyectos están a distintas distancias y la rueda es el anillo
// de enfoque. Solo el que cae en el plano de foco se ve nítido; los demás se desenfocan con
// un desenfoque de disco de verdad (más grande cuanto más lejos del plano) y con la franja
// de color de un objetivo: magenta por delante del foco, verde por detrás.
import { PROJECTS } from '../data.js';
import { carryTo, setCursorLabel } from '../main.js';
import { createFlow } from '../flow.js';
import { getGL, program, texture, loadImage, ticker, damp, clamp, mod, opt, esc, isNarrow } from '../lib.js';

const VS = `attribute vec2 aPos; uniform vec2 uRes, uC, uSz; uniform float uPad; varying vec2 vUv;
void main(){
  vec2 full = uSz+2.*uPad, p = uC+(aPos-.5)*full;
  vUv = (aPos-.5)*full/uSz+.5;
  gl_Position = vec4(p.x/(uRes.x*.5), -p.y/(uRes.y*.5), 0., 1.);
}`;
const FS = `precision highp float;
varying vec2 vUv; uniform sampler2D uTex; uniform vec2 uSz, uCover; uniform vec3 uPaper;
uniform float uBlur, uAlpha, uSide, uFog, uDensity, uReady;
vec4 tap(vec2 uv, float bias){
  vec2 e = 1.2/uSz, q = smoothstep(vec2(0.), e, uv)*smoothstep(vec2(0.), e, 1.-uv);
  return vec4(texture2D(uTex, (uv-.5)*uCover+.5, bias).rgb, 1.)*q.x*q.y;
}
void main(){
  vec4 c;
  if(uBlur < .7) c = tap(vUv, 0.);
  else {
    // Disco de 18 muestras en espiral áurea; rojo y azul con radios distintos (aberración axial)
    vec2 rr = uBlur/uSz; float bias = log2(max(uBlur*uDensity*.45, 1.));
    vec4 a = vec4(0.), b = vec4(0.);
    for(int i = 0; i < 18; i++){
      float fi = float(i)+.5, an = fi*2.39996, rad = sqrt(fi/18.);
      vec2 o = vec2(cos(an), sin(an))*rad*rr;
      a += tap(vUv+o*(1.+.2*uSide), bias);
      b += tap(vUv+o*(1.-.2*uSide), bias);
    }
    a /= 18.; b /= 18.;
    c = vec4(a.r, b.g, a.b, (a.a+b.a)*.5);
  }
  // Velo: la imagen llega desde el papel, y la niebla la devuelve a él con la distancia
  c.rgb = mix(uPaper*c.a*.9, c.rgb, uReady);
  c.rgb = mix(c.rgb, uPaper*c.a, uFog);
  gl_FragColor = c*uAlpha;
}`;

const pad = n => String(n).padStart(2, '0');
const DIST = ['0.45', '0.7', '1', '1.5', '2', '3', '5', '10', '∞'];
const OX = [-.02, .2, .07, .25, 0, .19, .11, .23, .03], OY = [.01, -.045, .05, -.015, .04, -.05, .01, .045, -.03];

export function mountFoco(root) {
  const list = PROJECTS.advertising, N = list.length;
  root.innerHTML = `<div class="fc" id="fc">
    <canvas class="fc__gl"></canvas>
    <h1 class="sr">disasterdiego — proyectos</h1>
    <div class="fc__meta">
      <p class="fc__n" aria-hidden="true"><b></b><i>/ ${pad(N)}</i></p>
      <h2 class="fc__t display" aria-live="polite"></h2>
      <p class="fc__d"><span></span><span></span><span></span></p>
    </div>
    <p class="fc__read" aria-hidden="true"><span>Enfoque</span><b id="fc-m"></b></p>
    <div class="rb__rule fc__rule" aria-hidden="true">${list.map((_, i) => `<i style="--i:${i}"></i>`).join('')}<b></b></div>
    <p class="fc__hint">${isNarrow() ? 'Desliza para enfocar · toca para abrir' : 'La rueda es el anillo de enfoque · clic para abrir'}</p>
    <a class="pt__back" href="#/lab" data-cursor-ui>← Lab</a>
  </div>`;
  const fc = root.querySelector('#fc'), canvas = fc.querySelector('canvas');
  const meta = fc.querySelector('.fc__meta'), nEl = meta.querySelector('.fc__n b'), tEl = meta.querySelector('.fc__t');
  const dEls = [...meta.querySelectorAll('.fc__d span')], needle = fc.querySelector('.fc__rule b'), mEl = fc.querySelector('#fc-m');
  const gl = getGL(canvas, { preserveDrawingBuffer: false });
  if (!gl) {
    fc.insertAdjacentHTML('beforeend', `<div class="fallback-grid">${list.map(p => `<a href="#/p/${p.id}"><img src="${opt(p.cover, 900)}" alt="${esc(p.title)}" loading="lazy"><span>${esc(p.title)}</span></a>`).join('')}</div>`);
    return () => {};
  }
  const prog = program(gl, VS, FS), U = prog.u;
  gl.useProgram(prog.p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog.p, 'aPos');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const blank = texture(gl, null);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([226, 224, 219, 255]));
  let alive = true;
  const items = list.map((p, i) => ({ p, i, t: blank, ratio: 16 / 9, tw: 1, ready: 0, inn: 0, rect: null, d: 0 }));
  items.forEach(it => loadImage(opt(it.p.cover, isNarrow() ? 900 : 1600)).then(img => {
    if (!alive) return;
    it.t = texture(gl, img, { mips: true }); it.ratio = img.naturalWidth / img.naturalHeight; it.tw = img.naturalWidth; it.ready = 1;
  }).catch(() => {}));

  let W = 1, H = 1, D = 1;
  const size = () => {
    W = fc.clientWidth; H = fc.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * D); canvas.height = Math.round(H * D);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  size();
  addEventListener('resize', size, { passive: true });

  const PITCH = 520, DEPTH = .62, F = 1.15;
  let active = -1, mx = 0, my = 0, pmx = 0, pmy = 0, px = -1e4, py = -1e4, vis = 0, labelOn = '', breathe = 0;
  const setActive = i => {
    if (i === active) return;
    active = i;
    const p = list[i];
    nEl.textContent = pad(i + 1); tEl.textContent = p.title;
    dEls[0].textContent = p.cat || ''; dEls[1].textContent = p.date || ''; dEls[2].textContent = p.client || '';
  };
  const flow = createFlow(fc, {
    axis: 'y', stiffness: 6.5, step: PITCH,
    snap: t => Math.round(t / PITCH) * PITCH,
    onTap: e => {
      if (e.target.closest('a,button')) return;
      const hit = items.filter(o => o.rect && e.clientX >= o.rect.l && e.clientX <= o.rect.r && e.clientY >= o.rect.t && e.clientY <= o.rect.b).sort((a, b) => a.d - b.d)[0];
      if (!hit) return;
      if (Math.abs(hit.d) < .3) carryTo(`#/p/${hit.p.id}`, { left: hit.rect.l, top: hit.rect.t, width: hit.rect.r - hit.rect.l, height: hit.rect.b - hit.rect.t }, opt(hit.p.cover, 1600));
      else flow.by(hit.d * PITCH);
    },
  });
  const onMove = e => { const b = fc.getBoundingClientRect(); px = e.clientX; py = e.clientY; if (e.pointerType === 'mouse') { mx = (e.clientX - b.left) / b.width - .5; my = (e.clientY - b.top) / b.height - .5; } };
  const onLeave = () => { px = py = -1e4; };
  fc.addEventListener('pointermove', onMove, { passive: true });
  fc.addEventListener('pointerleave', onLeave);

  const paper = () => (document.documentElement.classList.contains('is-night') ? [.067, .067, .063] : [.953, .949, .933]);
  const draws = [];
  const stop = ticker.add(dt => {
    const v = flow.update(dt), av = Math.abs(v);
    vis = damp(vis, 1, 2.6, dt);
    pmx = damp(pmx, mx, 4, dt); pmy = damp(pmy, my, 4, dt);
    const u = flow.pos / PITCH, near = Math.round(u), frac = u - near;
    setActive(mod(near, N));
    // El autofoco «respira»: mientras te mueves todo pierde un punto de nitidez
    breathe = damp(breathe, av, 5, dt);
    const narrow = isNarrow(), rb = fc.getBoundingClientRect();
    const h0 = H * (narrow ? .3 : .5), A = H * (narrow ? .04 : .052);
    draws.length = 0;
    for (const it of items) {
      it.inn = damp(it.inn, it.ready, 3, dt);
      it.rect = null;
      const base = mod(it.i - u + N / 2, N) - N / 2;
      it.d = base;
      for (const d of [base, base + N, base - N]) {
        if (d < -.95 || d > 4.3) continue;
        const z = d * DEPTH + (1 - vis) * 1.6, s = F / (F + z);
        if (s <= 0 || s > 5) continue;
        let w = h0 * it.ratio, h = h0;
        const maxW = W * (narrow ? .8 : .54); if (w > maxW) { w = maxW; h = w / it.ratio; }
        const k = it.i % OX.length;
        // En el espacio forman una diagonal: los lejanos se alejan arriba a la izquierda y el
        // que pasa de largo sale por abajo a la derecha, sin tapar nunca el título
        const lane = narrow ? .5 : 1;
        const cx = ((OX[k] * (narrow ? .2 : .55) + (narrow ? 0 : .09) - d * .2 * lane) * W - pmx * W * .07 * (s - 1) * 2) * s;
        const cy = ((OY[k] * .6 - (narrow ? .08 : .035) - d * .15) * H - pmy * H * .05 * (s - 1) * 2) * s;
        const blur = Math.min(A * Math.abs(s - 1) * 1.25 + breathe * 9, H * .09);
        const nearK = clamp((s - 1.12) / .75, 0, 1);
        const alpha = (1 - nearK * nearK * (3 - 2 * nearK)) * (1 - clamp((d - 3.3) / 1, 0, 1)) * vis;
        if (alpha <= .003) continue;
        const fog = clamp((d - .5) / 5, 0, 1);
        const sw = w * s, sh = h * s;
        if (d === base) it.rect = { l: rb.left + W / 2 + cx - sw / 2, r: rb.left + W / 2 + cx + sw / 2, t: rb.top + H / 2 + cy - sh / 2, b: rb.top + H / 2 + cy + sh / 2 };
        draws.push({ it, d, cx, cy, sw, sh, blur, alpha, fog });
      }
    }
    draws.sort((a, b) => b.d - a.d);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes, W, H); gl.uniform3fv(U.uPaper, paper());
    for (const q of draws) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, q.it.t); gl.uniform1i(U.uTex, 0);
      gl.uniform2f(U.uC, q.cx, q.cy); gl.uniform2f(U.uSz, q.sw, q.sh); gl.uniform1f(U.uPad, q.blur * 1.25 + 2);
      gl.uniform2f(U.uCover, 1, 1);
      gl.uniform1f(U.uBlur, q.blur); gl.uniform1f(U.uAlpha, q.alpha); gl.uniform1f(U.uFog, q.fog);
      gl.uniform1f(U.uSide, q.d < 0 ? 1 : -1); gl.uniform1f(U.uDensity, q.it.tw / Math.max(1, q.sw)); gl.uniform1f(U.uReady, q.it.inn);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    // El texto también se enfoca: nítido al asentarse, borroso entre dos proyectos
    const tb = Math.min(1, Math.abs(frac) * 2.4 + breathe * .8);
    meta.style.setProperty('--fb', `${(tb * 9).toFixed(2)}px`);
    meta.style.opacity = (1 - tb * .75).toFixed(3);
    const f = mod(u, N) / N;
    needle.style.transform = `translateX(${(f * 100).toFixed(3)}cqw)`;
    const di = mod(near, N), txt = `${DIST[Math.min(DIST.length - 1, Math.round(di / Math.max(1, N - 1) * (DIST.length - 1)))]} m`;
    if (mEl.textContent !== txt) mEl.textContent = txt;
    // Etiqueta del cursor: abrir el enfocado, o el nombre del que tocarías
    let lab = '';
    const over = items.filter(o => o.rect && px >= o.rect.l && px <= o.rect.r && py >= o.rect.t && py <= o.rect.b && o.d > -.6 && o.d < 2.6).sort((a, b) => a.d - b.d)[0];
    if (over && !flow.dragging) lab = Math.abs(over.d) < .3 ? 'Abrir' : esc(over.p.title);
    if (lab !== labelOn) { labelOn = lab; setCursorLabel(lab); }
  });

  return () => {
    alive = false;
    stop(); flow.destroy(); setCursorLabel('');
    removeEventListener('resize', size);
    fc.removeEventListener('pointermove', onMove);
    fc.removeEventListener('pointerleave', onLeave);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
