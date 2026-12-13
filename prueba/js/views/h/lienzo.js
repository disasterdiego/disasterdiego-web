// PROYECTO · Lienzo continuo. Todas las piezas del caso viven en un único lienzo WebGL.
// Al entrar, la portada (una tarjeta, como en la lista) crece hasta ser la cabecera sin
// ningún corte. Al hacer scroll, el lienzo entero se comba y estira con la velocidad y
// el color se separa; quieto, todo queda recto. Los textos van encima, en HTML.
import { getGL, ticker, damp, clamp, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, prog, GL_COMMON, night } from './kit.js';
import { withProject, esc, pad } from './proj.js';

const VSQ = `attribute vec2 aPos; uniform vec4 uR; uniform vec2 uRes; uniform float uScroll, uVel;
varying vec2 vUv; varying float vV;
void main(){
  vec2 p = uR.xy + aPos*uR.zw; p.y -= uScroll;
  vec2 n = p/uRes*2.-1.;
  // El lienzo se comba: los lados se retrasan respecto al centro, y todo se estira un punto
  n.y += uVel*(n.x*n.x-.3)*.2;
  n.y *= 1.+abs(uVel)*.05;
  vUv = aPos; vV = uVel;
  gl_Position = vec4(n.x, -n.y, 0., 1.);
}`;
const FSQ = `precision highp float; varying vec2 vUv; varying float vV;
uniform sampler2D uTex; uniform float uIA, uRA, uA, uNight, uHas; uniform vec2 uPx;
${GL_COMMON}
vec3 t(vec2 uv){ vec2 s = uRA > uIA ? vec2(1., uIA/uRA) : vec2(uRA/uIA, 1.); return texture2D(uTex, (uv-.5)*s/(1.+abs(vV)*.04)+.5).rgb; }
void main(){
  float k = vV*.012;
  vec3 c = uHas > .5 ? vec3(t(vUv+vec2(0.,k)).r, t(vUv).g, t(vUv-vec2(0.,k)).b) : mix(vec3(.87,.865,.845), vec3(.14), uNight);
  vec2 e = min(vUv, 1.-vUv)/uPx; float a = smoothstep(0., 1.5, min(e.x, e.y))*uA;
  gl_FragColor = vec4(c*a, a);
}`;

export const mountLienzo = withProject((root, c, sw) => {
  const { el, canvas, $ } = shell(root, 'lienzo', {
    gesture: 'y',
    hint: isNarrow() ? 'Desliza: el lienzo cede con la velocidad' : 'Rueda o arrastra: el lienzo entero cede con la velocidad · al final, sigue para el siguiente caso',
    html: '<div class="lz__dom" id="lz-dom"></div><i class="lz__bar"><i id="lz-bar"></i></i>',
  });
  const gl = getGL(canvas, { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat', 'is-ready'); return () => {}; }
  const P = prog(gl, VSQ, FSQ), U = P.u, NX = 18, v = [];
  for (let i = 0; i < NX; i++) { const a = i / NX, b = (i + 1) / NX; v.push(a, 0, b, 0, a, 1, a, 1, b, 0, b, 1); }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const dom = $('#lz-dom'), bar = $('#lz-bar');
  let quads = [], total = 1, alive = true;
  // Maquetación: cabecera, y luego filas de 2, 1 y 3 piezas; los textos entran entre capítulos
  const layout = s => {
    const W = s.W, H = s.H, g = s.narrow ? 10 : Math.max(18, W * .016), gap = s.narrow ? 8 : 14, cw = W - g * 2;
    let y = s.narrow ? 190 : H * .27, html = '';
    const text = (k, big) => { const b = c.blocks[k]; if (!b) return; const h = s.narrow ? 230 : H * .42; html += `<section class="lz__t" style="top:${y}px;height:${h}px"><p>${pad(k + 1)}</p><h3 class="display">${esc(b[0])}</h3><p class="lz__p">${esc(b[1])}</p></section>`; y += h; };
    quads = [];
    html += `<header class="lz__h" style="top:${y - (s.narrow ? 96 : H * .155)}px"><p>${esc(c.client || c.cat)} · ${esc(c.date)}</p><h2 class="display">${esc(c.head)}</h2></header>`;
    const M = c.medias, hero = M[0], hh = Math.min(cw / hero.ratio, H * .68);
    quads.push({ m: hero, x: g, y, w: cw, h: hh, hero: true }); y += hh + gap;
    text(0); let ti = 1, i = 1, row = 0;
    while (i < M.length) {
      if (c.chapters.some(ch => ch.at === i && ch.at > 0)) { const ch = c.chapters.find(x => x.at === i); html += `<p class="lz__c display" style="top:${y + 30}px">${esc(ch.title)}</p>`; y += s.narrow ? 90 : 150; }
      const n = Math.min(M.length - i, s.narrow ? [1, 2][row % 2] : [2, 1, 3][row % 3]), list = M.slice(i, i + n), sum = list.reduce((a, m) => a + m.ratio, 0), h = Math.min((cw - gap * (n - 1)) / sum, H * .82);
      let x = g + (cw - (h * sum + gap * (n - 1))) / 2;
      for (const m of list) { quads.push({ m, x, y, w: h * m.ratio, h }); x += h * m.ratio + gap; }
      y += h + gap; i += n; row++;
      if (row % 2 === 0 && ti < c.blocks.length) text(ti++);
    }
    while (ti < c.blocks.length) text(ti++);
    html += `<footer class="lz__f" style="top:${y + 40}px"><p>Siguiente caso</p><h2 class="display">${esc(c.next.title)}</h2><p>Sigue bajando</p></footer>`;
    total = y + H * .62; dom.innerHTML = html; dom.style.height = `${total}px`;
  };
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => { const keep = quads; layout(s); quads.forEach((q, i) => { if (keep[i]) Object.assign(q, { tex: keep[i].tex, ia: keep[i].ia, video: keep[i].video, req: keep[i].req }); }); flow?.setBounds(0, Math.max(0, total - s.H)); } });
  let over = 0;
  var flow = createFlow(el, { axis: 'y', stiffness: 6.5, step: 420, min: 0, max: Math.max(0, total - st.H), onOver: d => { if (d > 0) { over += d; if (over > 600) { over = -1e9; sw.next(); } } } });
  el.classList.add('is-ready');
  const need = q => {
    if (q.req) return; q.req = true;
    if (q.m.kind === 'video' && !reduced) { const vd = document.createElement('video'); vd.crossOrigin = 'anonymous'; vd.muted = true; vd.loop = true; vd.playsInline = true; vd.src = q.m.url; vd.addEventListener('loadeddata', () => { if (!alive) return; q.video = vd; q.vtex = texture(gl, null); q.ia = vd.videoWidth / vd.videoHeight; }); }
    loadImage(q.m.src).then(im => { if (!alive) return; q.tex = texture(gl, im, { mips: true }); if (!q.video) q.ia = im.naturalWidth / im.naturalHeight; }).catch(() => {});
  };
  let intro = reduced ? 1 : 0, t0 = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), s = st, sc = flow.pos; over = Math.max(0, over - dt * 300);
    if (!t0) t0 = t; intro = reduced ? 1 : clamp((t - t0 - .25) / 1.15, 0, 1);
    const e = 1 - (1 - intro) ** 4, nt = night(), paper = nt ? [.067, .067, .065] : [.953, .949, .933];
    gl.viewport(0, 0, s.cw, s.ch); gl.clearColor(paper[0], paper[1], paper[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(P.p);
    gl.uniform2f(U.uRes, s.W, s.H); gl.uniform1f(U.uScroll, sc); gl.uniform1f(U.uVel, reduced ? 0 : clamp(vel, -1.2, 1.2)); gl.uniform1f(U.uNight, nt ? 1 : 0); gl.uniform1i(U.uTex, 0); gl.activeTexture(gl.TEXTURE0);
    for (const q of quads) {
      const near = q.y - sc < s.H * 2.2 && q.y + q.h - sc > -s.H * 1.2, vis = q.y - sc < s.H + 80 && q.y + q.h - sc > -80;
      if (near) need(q);
      if (q.video) { if (vis) { if (q.video.paused) q.video.play().catch(() => {}); if (q.video.readyState >= 2) { gl.bindTexture(gl.TEXTURE_2D, q.vtex); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, q.video); q.vok = true; } catch {} } } else if (!q.video.paused) q.video.pause(); }
      if (!vis) continue;
      let { x, y, w, h } = q, a = e;
      if (q.hero && intro < 1) { // De tarjeta de lista a cabecera
        const cw0 = s.narrow ? s.W * .6 : 340, ch0 = cw0 / 1.6, x0 = (s.W - cw0) / 2, y0 = s.H * .56 - ch0 / 2 + sc;
        x = x0 + (x - x0) * e; y = y0 + (y - y0) * e; w = cw0 + (w - cw0) * e; h = ch0 + (h - ch0) * e; a = 1;
      }
      const tx = q.vok ? q.vtex : q.tex;
      if (tx) gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.uniform1f(U.uHas, tx ? 1 : 0); gl.uniform4f(U.uR, x, y, w, h); gl.uniform1f(U.uIA, q.ia || q.m.ratio); gl.uniform1f(U.uRA, w / h); gl.uniform1f(U.uA, a); gl.uniform2f(U.uPx, 1 / w, 1 / h);
      gl.drawArrays(gl.TRIANGLES, 0, NX * 6);
    }
    gl.disable(gl.BLEND);
    dom.style.transform = `translate3d(0,${(-sc).toFixed(2)}px,0) skewY(${(reduced ? 0 : vel * -.5).toFixed(3)}deg)`; dom.style.opacity = e.toFixed(3);
    bar.style.transform = `scaleY(${clamp(sc / Math.max(1, total - s.H), 0, 1).toFixed(4)})`;
    pulse.v = vel;
  });
  return () => { alive = false; stop(); st.destroy(); flow.destroy(); quads.forEach(q => { if (q.video) { q.video.pause(); q.video.removeAttribute('src'); q.video.load(); } }); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
});
