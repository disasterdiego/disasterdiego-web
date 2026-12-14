// CONTENT · Cilindro: todo el contenido de un vistazo. Estás dentro de un tambor forrado
// de piezas, cada una con su encuadre original (verticales y horizontales, enteras y con
// las esquinas apenas redondeadas). Las filas giran solas, cada una a su ritmo y en su
// sentido; con el ratón encima todas van más despacio, pero ninguna se para (tampoco la
// pieza señalada). La rueda o el arrastre giran todo el tambor y, con la velocidad, lo que
// llega a los bordes se estira hacia las esquinas. Al pasar por encima, la pieza crece con
// suavidad y se reproduce; clic, en grande.
import { CONTENT as ALL } from '../data.js';
import { setCursorLabel } from '../main.js';
import { getGL, program, texture, loadImage, ticker, damp, clamp, mod, wrap, opt, isNarrow, reduced, finePointer, EDGE, queueUpload } from '../lib.js';
import { edgeAmt, unwarpN } from '../warp.js';
import { createFlow } from '../flow.js';
import { tr, L } from '../i18n.js';

const isVideo = u => u.endsWith('.mp4') || u.includes('/video/upload/');
const ratioOf = r => { const [a, b] = String(r).split('/').map(Number); return a / b; };
const poster = u => (isVideo(u) ? u.replace('/video/upload/', '/video/upload/c_limit,w_720,so_4/').replace(/\.mp4$/i, '.jpg') : opt(u, 900));

const VS = `precision highp float;
attribute vec2 aPos;
uniform mat4 uProj; uniform float uR, uA0, uA1, uY, uH, uPop, uScale, uK, uCam;
varying vec2 vUv; varying float vSide;
${EDGE}
void main(){
  vUv = aPos + .5;
  float ac = (uA0+uA1)*.5, hw = (uA1-uA0)*.5;
  // La pieza crece desde su centro y se acerca un poco, sin aplanarse
  float th = ac + aPos.x*2.*hw*uScale;
  float r = uR - uPop;
  vec3 p = vec3(r*sin(th), uY + aPos.y*uH*uScale, -r*cos(th) - uCam);
  vSide = abs(th);
  vec4 c = uProj*vec4(p, 1.);
  c.xy = edgeWarp(c.xy/c.w, uK)*c.w;
  gl_Position = c;
}`;
const FS = `precision highp float;
varying vec2 vUv; varying float vSide;
uniform sampler2D uTex; uniform vec2 uSize, uCrop; uniform float uRad, uDim, uReady, uHover;
uniform vec3 uPaper;
void main(){
  // Reencuadre: la imagen se recorta un poco (igual en todas) para cerrar cada vuelta sin huecos
  vec2 uv = (vec2(vUv.x, 1.-vUv.y)-.5)*uCrop+.5;
  vec3 c = texture2D(uTex, uv).rgb;
  c = mix(uPaper*.9, c, uReady);
  // Esquinas redondeadas con borde suave (en píxeles de la pieza)
  vec2 q = abs(vUv-.5)*uSize - uSize*.5 + uRad;
  float d = length(max(q,0.)) + min(max(q.x,q.y),0.) - uRad;
  float a = 1. - smoothstep(-1., 1., d);
  // Hacia los lados del tambor la pared se funde con el papel
  c = mix(c, uPaper, uDim*(1.-uHover));
  gl_FragColor = vec4(c*a, a);
}`;

export function mountDrum(host, { index, open, items }) {
  // 14/12/2026: las piezas llegan ya en su orden (grupos intercalados, js/views/content.js)
  const CONTENT = items || ALL;
  const N = CONTENT.length;
  host.innerHTML = `<div class="drum2" id="drum2" data-gesture="x"><canvas id="drum-gl" aria-hidden="true"></canvas><i class="drum2__ghost" id="drum-ghost"></i>
    <div class="dguide" aria-hidden="true"><span class="dguide__g is-x"><i><b></b></i><small>${isNarrow() ? tr('Desliza para girar', 'Swipe to spin') : tr('Rueda o arrastra', 'Scroll or drag')}</small></span><span class="dguide__g is-t"><i><b></b></i><small>${finePointer ? tr('Pasa por encima', 'Hover to play') : tr('Toca una pieza', 'Tap a piece')}</small></span></div></div>`;
  const el = host.querySelector('#drum2'), canvas = el.querySelector('canvas'), ghost = el.querySelector('#drum-ghost');
  const gl = getGL(canvas, { antialias: true });
  if (!gl) {
    el.innerHTML = `<div class="drum2__flat">${CONTENT.map((c, i) => `<button type="button" data-i="${i}" style="--ar:${ratioOf(c.ratio)}"><img src="${poster(c.src)}" alt=""></button>`).join('')}</div>`;
    const onC = e => { const b = e.target.closest('[data-i]'); if (b) open(+b.dataset.i, b); };
    el.addEventListener('click', onC);
    return { off() { el.removeEventListener('click', onC); } };
  }
  const P = program(gl, VS, FS), U = P.u;
  gl.useProgram(P.p);
  const NX = 24, NY = 8, verts = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = i / NX - .5, b = (i + 1) / NX - .5, c = j / NY - .5, d = (j + 1) / NY - .5;
    verts.push(a, c, b, c, a, d, a, d, b, c, b, d);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(P.p, 'aPos');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);

  // Texturas: póster de cada pieza; los vídeos propios se reproducen al pasar por encima
  let alive = true;
  const blank = texture(gl, null);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([224, 222, 217, 255]));
  // v3: con poco material, el tambor se rellenaba con huecos «Próximamente». 14/12/2026: con
  // doce piezas o más ya no hay huecos; cada fila lleva solo contenido real
  const TOTAL = N >= 12 ? N : Math.max(18, N + 4), PH_R = ['4/5', '9/16', '1/1', '16/9', '9/16', '4/5', '1/1', '9/16'];
  const realAt = new Map(CONTENT.map((_, k) => [Math.round(k * TOTAL / N), k]));
  const SLOTS = Array.from({ length: TOTAL }, (_, s) => (realAt.has(s) ? { i: realAt.get(s), ratio: CONTENT[realAt.get(s)].ratio } : { i: -1, ph: s, ratio: PH_R[s % PH_R.length] }));
  const night0 = document.documentElement.classList.contains('is-night');
  const phTex = (sl, k) => {
    const r = ratioOf(sl.ratio), h = 512, w = Math.round(h * r), c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.fillStyle = night0 ? '#1b1b1a' : '#e6e4df'; x.fillRect(0, 0, w, h);
    x.strokeStyle = night0 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.14)'; x.lineWidth = 2;
    x.setLineDash([8, 8]); x.strokeRect(14, 14, w - 28, h - 28); x.setLineDash([]);
    x.fillStyle = night0 ? 'rgba(255,255,255,.42)' : 'rgba(0,0,0,.4)';
    x.font = `${Math.round(h * .045)}px "Syne Mono", monospace`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(tr('PRÓXIMAMENTE', 'COMING SOON'), w / 2, h / 2 + h * .06);
    x.font = `${Math.round(h * .09)}px "Syne Mono", monospace`;
    x.fillText('+', w / 2, h / 2 - h * .04);
    x.font = `${Math.round(h * .036)}px "Syne Mono", monospace`; x.textAlign = 'left';
    x.fillText(`${String(k + 1).padStart(2, '0')}/${String(TOTAL).padStart(2, '0')}`, 30, 44);
    const t = texture(gl, c, { mips: true });
    return t;
  };
  const T = SLOTS.map((sl, k) => {
    if (sl.i < 0) return { tex: phTex(sl, k), ready: 1, ratio: ratioOf(sl.ratio), video: null, vtex: null, vok: false, ph: true };
    const c = CONTENT[sl.i];
    const t = { tex: blank, ready: 0, ratio: ratioOf(c.ratio), video: null, vtex: null, vok: false };
    loadImage(poster(c.src)).then(img => { if (alive) queueUpload(() => { if (!alive) return; t.tex = texture(gl, img, { mips: true }); t.ready = 1; }); }).catch(() => {});
    if (isVideo(c.src)) {
      const v = document.createElement('video');
      v.crossOrigin = 'anonymous'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.src = c.src;
      t.video = v;
    }
    return t;
  });

  // Geometría del tambor: filas con el contenido en distinto orden; cada fila da la vuelta
  // completa con un número entero de repeticiones y el hueco justo
  const narrow = isNarrow();
  const FOV = (narrow ? 64 : 46) * Math.PI / 180, F0 = 1 / Math.tan(FOV / 2), CAM = narrow ? .4 : 1.3;
  // 14/12/2026: cuatro filas (antes cinco) y algo más de zoom. El alto de fila ya no sale del
  // número de piezas: las cuatro filas llenan el alto de la pantalla en la pared del fondo (un
  // poco más, para que la de arriba y la de abajo asomen cortadas). Cada fila da la vuelta con
  // las piezas justas (REP) y, para cerrarla sin huecos, todas se reencuadran lo mismo (CROP)
  const R = 3.4, GAP = .07, ROWS = 4, NS = SLOTS.length, FILL = narrow ? .92 : 1.04;
  const sumR = SLOTS.reduce((a, c) => a + ratioOf(c.ratio), 0);
  const H = (2 * (R + CAM) / F0 * FILL - GAP * 1.6 * (ROWS - 1)) / ROWS;
  const CIRC = 2 * Math.PI * R, REP = Math.max(1, Math.round(CIRC / (H * sumR + GAP * NS)));
  const CROP = (CIRC / REP - GAP * NS) / (H * sumR);
  const rows = Array.from({ length: ROWS }, (_, r) => {
    // Cada fila empieza en un punto distinto de la lista (repartidos por la proporción áurea)
    // y van en sentidos alternos: la misma pieza no coincide con su copia de la fila de al lado
    const shift = Math.round(3 + r * NS * .382) % NS, rev = r % 2 === 1;
    const seq = Array.from({ length: NS }, (_, k) => mod(rev ? shift - k : shift + k, NS));
    const items = [];
    let a = 0;
    for (let rep = 0; rep < REP; rep++) for (const sidx of seq) {
      const w = H * ratioOf(SLOTS[sidx].ratio) * CROP, da = w / R;
      items.push({ i: SLOTS[sidx].i, s: sidx, a0: a, a1: a + da, hov: 0, pop: 0, w });
      a += da + GAP / R;
    }
    return { y: ((ROWS - 1) / 2 - r) * (H + GAP * 1.6), items, off: 0, speed: [.045, -.032, .055, -.04, .036][r] * (narrow ? 1.3 : 1), k: [.86, 1, 1.12, .94, 1.06][r] };
  });

  let W = 1, Hh = 1;
  const proj = new Float32Array(16);
  let f = F0, aspect = 1;
  const cam = CAM;
  const size = () => {
    W = el.clientWidth; Hh = el.clientHeight;
    const r = Math.min(devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(W * r); canvas.height = Math.round(Hh * r);
    canvas.style.width = `${W}px`; canvas.style.height = `${Hh}px`;
    aspect = W / Hh;
    const near = .1, far = 30;
    proj.fill(0); proj[0] = f / aspect; proj[5] = f; proj[10] = (far + near) / (near - far); proj[11] = -1; proj[14] = 2 * far * near / (near - far);
  };
  size();
  addEventListener('resize', size, { passive: true });

  const STEP = 520;
  const flow = createFlow(el, { axis: 'x', stiffness: 5, step: STEP, onTap: () => { if (hov && hov.it.i >= 0) { opened = hov.it; open(hov.it.i, place(hov)); } } });
  // Zoom out al desplazarse: mientras se arrastra o se mueve la rueda o el trackpad, el tambor
  // se aleja un poco (se abre el campo de visión) y vuelve al soltar. El resto, igual
  let wheelAt = 0, fish = 0;
  const onWheelZ = () => { wheelAt = performance.now(); };
  el.addEventListener('wheel', onWheelZ, { passive: true });
  // Rayo del ratón contra la pared del tambor: ¿qué pieza hay debajo?
  let mx = -1, my = -1, hov = null, focusI = -1, opened = null, focusSet = null;
  const onMove = e => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') { const b = el.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; } };
  const onLeave = () => { mx = -1; };
  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerleave', onLeave);
  // En táctil, el toque decide la pieza
  el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { const b = el.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; } });
  const pickAt = (x, y, turn) => {
    if (x < 0) return null;
    const [nx, ny] = unwarpN((x / W) * 2 - 1, 1 - (y / Hh) * 2, kNow);
    const dx = nx * aspect / f, dy = ny / f, dz = -1;
    // Origen en la cámara; el tambor tiene el eje en (0, y, -cam)
    const A = dx * dx + dz * dz, B = 2 * dz * cam, C = cam * cam - R * R;
    const t = (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
    const px = dx * t, py = dy * t, pz = dz * t + cam;
    const th = Math.atan2(px, -pz);
    for (const row of rows) {
      if (Math.abs(py - row.y) > H / 2) continue;
      for (const it of row.items) {
        const a0 = wrapA(it.a0 - rowAng(row, turn)), a1 = a0 + (it.a1 - it.a0);
        if (th >= a0 && th <= a1) return { row, it };
      }
    }
    return null;
  };
  const wrapA = a => mod(a + Math.PI, Math.PI * 2) - Math.PI;
  const rowAng = (row, turn) => row.off + turn * row.k;
  // Rectángulo en pantalla de una pieza (para que el visor salga de ella)
  const place = h => {
    if (!h) return null;
    const turn = flow.pos / STEP * .5;
    const a0 = wrapA(h.it.a0 - rowAng(h.row, turn)), a1 = a0 + (h.it.a1 - h.it.a0), s = 1 + .16 * h.it.pop, ac = (a0 + a1) / 2, hw = (a1 - a0) / 2 * s;
    const r = R - .32 * h.it.pop, pts = [[ac - hw, -1], [ac + hw, -1], [ac - hw, 1], [ac + hw, 1]].map(([th, sy]) => {
      const x = r * Math.sin(th), y = h.row.y + sy * H * s / 2, z = -r * Math.cos(th) - cam;
      return [(x * f / aspect / -z * .5 + .5) * W, (.5 - y * f / -z * .5) * Hh];
    });
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), b = el.getBoundingClientRect();
    Object.assign(ghost.style, { left: `${Math.min(...xs) + b.left}px`, top: `${Math.min(...ys) + b.top}px`, width: `${Math.max(...xs) - Math.min(...xs)}px`, height: `${Math.max(...ys) - Math.min(...ys)}px` });
    return ghost;
  };

  // Índice: pasar por un nombre lleva esa pieza al frente de la fila central y apaga el resto.
  // Con un grupo (lista de piezas), se señalan todas las suyas y la más cercana viene al frente
  const bring = v => {
    focusSet = Array.isArray(v) ? new Set(v) : null;
    focusI = focusSet ? -1 : v;
    if (!focusSet && v < 0) return;
    const row = rows[Math.floor((ROWS - 1) / 2)], turn = flow.target / STEP * .5;
    let best = null, bd = 1e9;
    for (const it of row.items) if (focusSet ? focusSet.has(it.i) : it.i === v) { const d = wrapA((it.a0 + it.a1) / 2 - rowAng(row, turn)); if (Math.abs(d) < Math.abs(bd)) { bd = d; best = it; } }
    if (best) flow.to(flow.target + bd / row.k / .5 * STEP);
  };

  let playing = null, lastLabel = '', shownI = -2, autoK = 1, kNow = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    const vel = flow.update(dt), turn = flow.pos / STEP * .5;
    const busy = !reduced && (flow.dragging || performance.now() - wheelAt < 220);
    fish = damp(fish, busy ? 1 : 0, busy ? 6 : 3.2, dt);
    f = F0 * (1 - (narrow ? .06 : .09) * fish);
    proj[0] = f / aspect; proj[5] = f;
    // Con el ratón encima, todas las filas aflojan (ninguna se para); con el índice o
    // arrastrando, quietas para poder elegir
    autoK = damp(autoK, reduced || focusI >= 0 || focusSet || flow.dragging ? 0 : mx >= 0 ? .3 : 1, 3, dt);
    for (const row of rows) row.off += row.speed * dt * autoK;
    const h = mx >= 0 && !flow.dragging ? pickAt(mx, my, turn) : null;
    const hi = h ? h.it : null;
    if ((h && h.it) !== (hov && hov.it)) {
      hov = h;
      const label = h ? (h.it.i >= 0 ? `${L(CONTENT[h.it.i], 'title')} ↗` : tr('Próximamente', 'Coming soon')) : '';
      if (label !== lastLabel) { lastLabel = label; setCursorLabel(label); }
      el.classList.toggle('is-hover', !!h);
    }
    // Solo el vídeo de la pieza señalada se reproduce
    const want = hov ? T[hov.it.s] : null;
    if (want?.video !== playing?.video) {
      if (playing?.video) playing.video.pause();
      playing = want?.video ? want : null;
      if (playing) playing.video.play().catch(() => {});
    }

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(U.uProj, false, proj);
    gl.uniform1f(U.uR, R); gl.uniform1f(U.uCam, cam); gl.uniform1f(U.uH, H);
    gl.uniform2f(U.uCrop, Math.min(1, CROP), Math.min(1, 1 / CROP));
    kNow = edgeAmt(vel, 0, .95);
    gl.uniform1f(U.uK, kNow);
    const nt = document.documentElement.classList.contains('is-night');
    if (nt) gl.uniform3f(U.uPaper, .067, .067, .065); else gl.uniform3f(U.uPaper, .878, .875, .863); // #e0dfdc, el fondo
    gl.activeTexture(gl.TEXTURE0); gl.uniform1i(U.uTex, 0);
    // Las piezas que crecen se pintan al final, la más grande encima
    // La pieza que viaja al visor no se queda pintada debajo (nada de copias)
    if (opened) { const lb = document.querySelector('.lb'); if (!lb || lb.hidden) opened = null; }
    const up = [], mid = rows[Math.floor((ROWS - 1) / 2)];
    let frontI = -1, fd = 9;
    for (const row of rows) {
      const base = rowAng(row, turn);
      for (const it of row.items) {
        it.hov = damp(it.hov, it === hi ? 1 : 0, 7, dt);
        // Grupo del índice: sus piezas se quedan nítidas (también hacia los lados) y el resto se apaga
        const inSet = focusSet ? focusSet.has(it.i) : false;
        it.sel = damp(it.sel || 0, inSet ? 1 : 0, 8, dt);
        it.wsh = damp(it.wsh || 0, focusSet ? (inSet ? 0 : .6) : focusI >= 0 && it.i !== focusI ? .55 : 0, 8, dt);
        it.pop = damp(it.pop, it === hi ? 1 : 0, it === hi ? 6 : 8, dt);
        const a0 = wrapA(it.a0 - base), a1 = a0 + (it.a1 - it.a0);
        if (row === mid && it.i >= 0 && Math.abs((a0 + a1) / 2) < fd) { fd = Math.abs((a0 + a1) / 2); frontI = it.i; }
        if (a1 < -1.9 || a0 > 1.9 || it === opened) continue;
        if (it === hi || it.pop > .01) { up.push({ it, row, a0, a1 }); continue; }
        draw(it, row, a0, a1);
      }
    }
    up.sort((a, b) => a.it.pop - b.it.pop).forEach(u => draw(u.it, u.row, u.a0, u.a1));
    gl.disable(gl.BLEND);
    const act = hov && hov.it.i >= 0 ? hov.it.i : focusI >= 0 ? focusI : frontI;
    if (act !== shownI) { shownI = act; index?.setActive(act); }

    function draw(it, row, a0, a1) {
      const tx = T[it.s];
      let tex = tx.tex;
      if (tx.video && playing === tx && tx.video.readyState >= 2) {
        tx.vtex ||= texture(gl, null);
        gl.bindTexture(gl.TEXTURE_2D, tx.vtex);
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tx.video); tx.vok = true; } catch {}
      }
      if (tx.vok && tx.vtex) tex = tx.vtex;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const ease = it.pop * it.pop * (3 - 2 * it.pop);
      gl.uniform1f(U.uA0, a0); gl.uniform1f(U.uA1, a1); gl.uniform1f(U.uY, row.y);
      gl.uniform1f(U.uScale, 1 + .16 * ease); gl.uniform1f(U.uPop, .32 * ease);
      const ac = Math.abs((a0 + a1) / 2);
      gl.uniform1f(U.uDim, clamp(Math.max(0, ac - .35) * .55 + it.wsh, 0, .9));
      gl.uniform1f(U.uHover, Math.max(it.hov, it.sel * .9));
      gl.uniform1f(U.uReady, tx.ready);
      // Tamaño aproximado en px para el radio de las esquinas
      const pxH = H * f / (R + cam) * Hh * .5;
      gl.uniform2f(U.uSize, pxH * it.w / H, pxH); gl.uniform1f(U.uRad, Math.min(7, pxH * .025));
      gl.drawArrays(gl.TRIANGLES, 0, NX * NY * 6);
    }
  });

  return {
    enter: v => bring(v),
    leave: () => { focusI = -1; focusSet = null; },
    pick: v => { bring(v); },
    off() {
      alive = false; stop(); flow.destroy(); setCursorLabel('');
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); el.removeEventListener('wheel', onWheelZ);
      removeEventListener('resize', size);
      T.forEach(t => { if (t.video) { t.video.pause(); t.video.removeAttribute('src'); t.video.load(); } });
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
