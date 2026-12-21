// ESQUINAS para páginas de HTML (proyecto, en vertical y en Carrete).
// Las fotos y los vídeos (también las miniaturas de YouTube y los GIF, que llegan como vídeo)
// se pintan en un lienzo WebGL detrás del texto, en el sitio exacto de su caja. Mientras se
// mueve la página, lo que se acerca a los bordes se estira hacia fuera, más en las esquinas;
// quieta, todo queda recto. En vertical, muy poco (ronda 11).
// El HTML de la página (textos, reproductores de YouTube, interactivos) se estira a la vez,
// cada bloque con su transformación de cuatro esquinas (createTextWarp en warp.js), así todo
// va acompasado sin filtros.
import { getGL, program, texture, reduced, isNarrow, finePointer, EDGE } from './lib.js';
import { createTextWarp } from './warp.js';

const TEXTS = '.p__eyebrow, .p__intro > *, .p__info > *, .p__hw, .p__cols > p, .print__t > *, .p__hs, .next__in, .m.is-dom:not(.m--live)';

const VS = `precision highp float;
attribute vec2 aPos; uniform vec4 uR; uniform vec2 uRes; uniform float uK;
varying vec2 vUv;
${EDGE}
void main(){
  vUv = aPos;
  vec2 p = uR.xy + aPos*uR.zw;
  vec2 n = edgeWarp(p/uRes*2.-1., uK);
  gl_Position = vec4(n.x, -n.y, 0., 1.);
}`;
const FS = `precision highp float;
varying vec2 vUv; uniform sampler2D uTex; uniform float uIA, uRA, uA, uRad; uniform vec2 uSize;
void main(){
  vec2 s = uRA > uIA ? vec2(1., uIA/uRA) : vec2(uRA/uIA, 1.);
  vec3 c = texture2D(uTex, (vUv-.5)*s+.5).rgb;
  vec2 q = abs(vUv-.5)*uSize - uSize*.5 + uRad;
  float sd = length(max(q,0.)) + min(max(q.x,q.y),0.) - uRad;
  float a = (1.-smoothstep(-.75, .75, sd))*uA;
  gl_FragColor = vec4(c*a, a);
}`;

const isGif = u => /\.gif($|\?)/i.test(u || '');

// view: el contenedor (canvas fijo detrás); boxes: cajas .m
export function createBend(view, { boxes = [] } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'bendgl';
  canvas.setAttribute('aria-hidden', 'true');
  view.parentNode.insertBefore(canvas, view);
  // v3 · móvil: nada de lienzo WebGL encima (iba un fotograma por detrás del scroll
  // nativo y las fotos «bajaban a tirones»). Fotos y vídeos se quedan en HTML y se estiran
  // con la misma fórmula de cuatro esquinas que los textos: van pegados al scroll.
  const touch = !finePointer || isNarrow();
  const QS = new URLSearchParams(location.search);
  // En el móvil se estiran las fotos, los vídeos y los titulares; los párrafos no (cada
  // elemento estirado cuesta en un teléfono y el efecto se lee en las cajas grandes)
  const TOUCH_SEL = QS.get('mtext') === '1' ? `${TEXTS}, .m:not(.m--live)` : '.m:not(.m--live), .p__hw, .p__title, .next__in';
  const dw = createTextWarp(view, view.querySelector('.ptrack') || view, QS.get('mwarp') === '0' ? '.nada' : touch ? TOUCH_SEL : TEXTS);
  const gl = reduced || touch ? null : getGL(canvas, { antialias: true, preserveDrawingBuffer: false });
  const items = [], queue = [];
  let alive = true, W = 1, H = 1, dpr = 1;
  const glOK = !!gl;
  let P = null, U = null, NV = 0;
  if (glOK) {
    try { P = program(gl, VS, FS); U = P.u; } catch (e) { console.error(e); }
  }
  if (P) {
    gl.useProgram(P.p);
    const G = 24, v = [];
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const a = i / G, b = (i + 1) / G, c = j / G, d = (j + 1) / G;
      v.push(a, c, b, c, a, d, a, d, b, c, b, d);
    }
    NV = v.length / 2;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(P.p, 'aPos');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }

  // Cada caja se pasa a WebGL solo cuando su imagen (o vídeo) se puede leer de verdad
  const add = box => {
    const play = box.querySelector(':scope > .m__play');
    const img = play ? play.querySelector('img') : box.querySelector(':scope > img:not(.m__poster2)'), vid = box.querySelector(':scope > video'), poster = box.querySelector(':scope > .m__poster2');
    const it = { box, vid, play, tex: null, vtex: null, ia: 1, gl: false, t0: 0, a: 0, rad: 0, vok: false, dom: false };
    items.push(it);
    // Reproductores de YouTube e interactivos: se quedan en HTML (los estira el filtro)
    if (!P || box.matches('.m--bare') || box.querySelector('iframe, [data-yt], [data-srcdoc], [data-premios]')) { it.dom = !!P; box.classList.add('is-dom'); return; }
    const src = img ? (img.currentSrc || img.src) : poster ? (poster.currentSrc || poster.src) : null;
    if (src && !isGif(src)) {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      // Se descodifica fuera del hilo principal y se sube a la GPU de una en una (sin tirones)
      im.onload = async () => {
        if (!alive) return;
        let src = im;
        try { src = await createImageBitmap(im); } catch {}
        if (!alive) return;
        queue.push(() => {
          try { gl.bindTexture(gl.TEXTURE_2D, null); it.tex = texture(gl, src, { mips: true }); it.ia = im.naturalWidth / im.naturalHeight; on(it); } catch { it.tex = null; }
          src.close?.();
        });
      };
      im.src = src;
    }
    if (vid && vid.crossOrigin === 'anonymous') {
      const ready = () => { if (!alive || it.vbad) return; it.vtex ||= texture(gl, null); on(it); };
      vid.addEventListener('loadeddata', ready);
      if (vid.readyState >= 2) ready();
    }
  };
  const on = it => {
    if (it.gl) return;
    it.gl = true;
    it.rad = parseFloat(getComputedStyle(it.box).borderTopLeftRadius) || 0;
    it.box.classList.add('is-gl');
  };
  boxes.forEach(add);

  const measure = () => dw.measure();
  const size = () => {
    W = view.clientWidth || innerWidth; H = view.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, isNarrow() ? 1.25 : 1.5);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    measure();
  };
  size();
  addEventListener('resize', size, { passive: true });
  const ro = new ResizeObserver(() => measure());
  if (view.firstElementChild) ro.observe(view.querySelector('.ptrack') || view);

  let upT = 0;
  // ¿El fotograma actual tiene imagen? (una miniatura de 8×8, cada 0,2 s)
  const probe = document.createElement('canvas');
  probe.width = probe.height = 8;
  const pctx = probe.getContext('2d', { willReadFrequently: true });
  const lit = (vd, dt, it) => {
    it.pt = (it.pt || 0) - dt;
    if (it.pt > 0) return false;
    it.pt = .2;
    if (vd.currentTime > 6) return true;
    try {
      pctx.drawImage(vd, 0, 0, 8, 8);
      const d = pctx.getImageData(0, 0, 8, 8).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
      return sum / (64 * 3) > 14;
    } catch { return true; }
  };
  // vel: velocidad normalizada del scroll (1 ≈ 2400 px/s); el eje ya no importa
  const update = (vel, axis = 'y', dt = 1 / 60) => {
    if (!alive) return;
    // En Carrete (horizontal) el estirado completo; en Página (vertical), apenas un toque
    const k = reduced ? 0 : Math.min(1, Math.abs(vel)) ** 1.2 * (axis === 'x' ? .85 : touch ? .3 : .22);
    // Textos y cajas de HTML: el mismo estirado, en el mismo fotograma
    dw.set(k);
    const vb = view.getBoundingClientRect();
    if (!P) return;
    // WebGL: cada caja en su rectángulo de pantalla
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.p);
    gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uK, k);
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U.uTex, 0);
    if (queue.length) queue.shift()();
    upT += dt;
    const upload = upT > 1 / 30;
    if (upload) upT = 0;
    for (const it of items) {
      // Al darle a play, la miniatura se cambia por el reproductor: desde ahí, caja de HTML
      if (it.play && !it.play.isConnected && !it.dom) { it.dom = true; it.gl = false; it.box.classList.remove('is-gl'); it.box.classList.add('is-dom'); dw.measure(); }
      if (it.dom) continue;
      if (!it.gl) continue;
      const r = it.box.getBoundingClientRect();
      const x = r.left - vb.left, y = r.top - vb.top;
      if (y > H + 60 || y + r.height < -60 || x > W + 60 || x + r.width < -60 || !r.width) continue;
      // Aparece cuando la página lo da por visto (misma entrada que el HTML)
      const inn = it.box.classList.contains('is-in');
      it.a = inn ? Math.min(1, it.a + dt / .9) : 0;
      if (it.a <= 0) continue;
      let tex = it.tex, ia = it.ia;
      const vd = it.vid;
      // El vídeo sustituye a su portada cuando ya enseña algo (muchos empiezan en negro)
      if (vd && it.tex && !it.lit && !vd.paused && vd.readyState >= 2 && (it.lit = lit(vd, dt, it))) it.box.classList.add('is-lit');
      // 21/12/2026: parado (vídeos con play) se queda el último fotograma; los de play enseñan el primero
      if (vd && it.vtex && (!vd.paused || it.vok || 'gate' in vd.dataset) && vd.readyState >= 2 && !it.vbad && (it.lit || !it.tex)) {
        gl.bindTexture(gl.TEXTURE_2D, it.vtex);
        if ((upload && !vd.paused) || !it.vok) {
          try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vd); it.vok = true; }
          catch { it.vbad = true; it.vok = false; if (!it.tex) { it.gl = false; it.box.classList.remove('is-gl'); } }
        }
        if (it.vok) { tex = it.vtex; ia = vd.videoWidth / vd.videoHeight; }
      }
      if (!tex) continue;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform4f(U.uR, x, y, r.width, r.height);
      gl.uniform1f(U.uIA, ia || 1); gl.uniform1f(U.uRA, r.width / r.height);
      gl.uniform1f(U.uA, it.a * it.a * (3 - 2 * it.a));
      gl.uniform2f(U.uSize, r.width, r.height); gl.uniform1f(U.uRad, it.rad);
      gl.drawArrays(gl.TRIANGLES, 0, NV);
    }
    gl.disable(gl.BLEND);
  };

  return {
    update,
    measure,
    destroy() {
      alive = false;
      removeEventListener('resize', size);
      ro.disconnect();
      dw.destroy();
      items.forEach(it => it.box.classList.remove('is-gl'));
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
