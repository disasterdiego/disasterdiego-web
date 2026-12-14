// Advertising en WebGL. Wall: pared infinita. Row: fila infinita.
// Todo recto: ninguna tarjeta gira ni se inclina. Lo que cae en las esquinas de la pantalla
// se estira hacia fuera (un poco en reposo, mucho más al moverse): js/warp.js.
// Al pasar el ratón, la foto se desenfoca y se mueve como un líquido justo bajo el cursor.
import { PROJECTS } from '../data.js';
import { setCursorLabel, carryTo } from '../main.js';
import { getGL, program, texture, loadImage, ticker, damp, wrap, clamp, dpr, opt, esc, seeded, isNarrow, bindDrag, reduced, EDGE, NOISE, queueUpload } from '../lib.js';
import { edgeAmt, unwarpN } from '../warp.js';

const VS = `precision highp float;
attribute vec2 aPos; varying vec2 vUv;
uniform vec2 uRes, uCenter, uSize; uniform float uScale, uK;
${EDGE}
void main(){
  vUv = aPos;
  vec2 p = (aPos-.5)*uSize*uScale + uCenter;
  vec2 n = edgeWarp(p/(uRes*.5), uK);
  gl_Position = vec4(n.x,-n.y,0.,1.);
}`;

const FS = `precision highp float;
varying vec2 vUv; uniform sampler2D uTex;
uniform vec2 uCover, uSize, uMouse, uDrift; uniform vec3 uPaper; uniform float uWash, uRadius, uReady, uLens, uIn, uHover, uV, uT;
${NOISE}
void main(){
  // Desenfoque líquido bajo el cursor: una mancha con borde vivo que arrastra la imagen
  vec2 asp = vec2(uSize.x/uSize.y, 1.);
  vec2 mp = (vUv-uMouse)*asp;
  float nz = fbm(vUv*asp*3.2 + vec2(uT*.18, -uT*.12));
  float f = uHover*smoothstep(.62, .04, length(mp) + (nz-.5)*.3);
  // Capas: la foto se levanta en cuatro copias desenfocadas que se separan en el sentido
  // del movimiento, sobre un fondo que se ondula (sin separar el color)
  vec2 wv = vec2(fbm(vUv*asp*2.4 + vec2(uT*.4, 1.7)), fbm(vUv*asp*2.4 + vec2(5.2, -uT*.35))) - .5;
  vec2 dir = length(uDrift) > .02 ? normalize(uDrift) : normalize(vec2(.8, .6));
  vec2 per = vec2(-dir.y, dir.x);
  float sp = clamp(length(uDrift), 0., 1.);
  vec2 t = (vUv-.5) - uDrift*f*.08 + mp*f*.04 + wv*f*.1;
  float blur = uLens*((1.-uIn)*5. + uV*1.5);
  vec4 c = vec4(0.); float ws = 0.;
  for(int L = 0; L < 4; L++){
    float fl = float(L);
    vec2 off = (dir*fl*(.032 + sp*.045) + per*sin(fl*2.3 + uT*1.7)*fl*.012)*f;
    float w = 1./(1.+fl*.75);
    c += texture2D(uTex, (t + off/asp)*uCover + .5, blur + f*uLens*(1.6 + fl*1.4))*w; ws += w;
  }
  c /= ws;
  float l = dot(c.rgb, vec3(.299,.587,.114));
  c.rgb = mix(c.rgb, vec3(l), f*.14);
  c.rgb = mix(c.rgb, c.rgb*.9 + .1, f*.35) + f*.03;
  c = mix(vec4(uPaper*.92,1.), c, uReady);
  vec2 q = abs(vUv-.5)*uSize - uSize*.5 + uRadius;
  float a = uRadius>0. ? 1.-smoothstep(-.7,.7,length(max(q,0.))+min(max(q.x,q.y),0.)-uRadius) : 1.;
  vec3 paper = uPaper*c.a;
  gl_FragColor = vec4(mix(c.rgb,paper,uWash),c.a)*a;
}`;

export function mountWall(root, { row = false, index } = {}) {
  const list = PROJECTS.advertising;
  // En móvil, Row se recorre hacia abajo
  const vert = row && isNarrow();
  root.innerHTML = '<canvas class="stage" id="wall" aria-hidden="true"></canvas>';

  const canvas = root.querySelector('#wall');
  const gl = getGL(canvas);
  if (!gl) {
    canvas.remove();
    const g = document.createElement('div');
    g.className = 'fallback-grid';
    g.innerHTML = list.map(p => `<a href="#/p/${p.id}"><img src="${opt(p.cover, 900)}" alt="${esc(p.title)}" loading="lazy"><span>${esc(p.title)}</span></a>`).join('');
    root.append(g);
    return { destroy() {}, focus() {} };
  }

  const prog = program(gl, VS, FS);
  gl.useProgram(prog.p);
  const U = prog.u;

  const N = 20, verts = [], idx = [];
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) verts.push(x / N, y / N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = y * (N + 1) + x, b = a + 1, c = a + N + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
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
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([224, 222, 217, 255]));
  const tex = list.map(() => ({ t: blank, ready: 0, inn: 0, ratio: 16 / 9, cap: null }));
  let alive = true;
  list.forEach((p, i) => {
    loadImage(opt(p.cover, row ? 1400 : isNarrow() ? 720 : 1000)).then(img => {
      if (!alive) return;
      queueUpload(() => {
        if (!alive) return;
        tex[i].t = texture(gl, img, { mips: true });
        tex[i].ratio = img.naturalWidth / img.naturalHeight;
        tex[i].ready = 1;
      });
    }).catch(() => {});
  });
  const makeCaption = p => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 96;
    const x = c.getContext('2d');
    // El pie siempre mide 11 px en pantalla, sea cual sea el tamaño de la tarjeta
    x.font = `400 ${Math.round((11 * 1024) / base)}px ${getComputedStyle(document.documentElement).getPropertyValue('--mono')}`;
    x.fillStyle = '#111';
    x.textBaseline = 'middle';
    x.fillText(p.title, 2, 48);
    x.textAlign = 'right';
    x.fillText(p.date, 1022, 48);
    return texture(gl, c);
  };
  const captions = () => document.fonts.load(`400 24px ${getComputedStyle(document.documentElement).getPropertyValue('--mono')}`).finally(() => {
    if (alive) list.forEach((p, i) => { tex[i].cap = makeCaption(p); });
  });
  captions();
  addEventListener('fontchange', captions);

  // 14/12/2026: antes 6 × 4 celdas con los proyectos en orden: cada fila corría uno y el mismo
  // proyecto caía en la diagonal de al lado. Ahora el mosaico mide justo un periodo del reparto
  // (columnas pares por el desfase) y, para el tamaño de la pantalla, se elige el reparto que
  // deja las copias de cada proyecto lo más lejos posible, a los lados y en vertical (arrange)
  const NP = list.length;
  const COLS = NP % 2 ? NP * 2 : NP, ROWS = NP;
  const rnd = seeded(1789);
  const cells = [];
  const seedRnd = seeded(733);
  if (row) {
    list.forEach((_, i) => cells.push({ r: 0, c: i, i, size: 1, sx: 0, sy: 0, rot: 0, tiltX: 0, tiltY: 0, scale: 1, wash: 0 }));
  } else {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      cells.push({
        r, c, i: (r * COLS + c) % NP,
        size: .86 + rnd() * .26, sx: rnd() * 2 - 1, sy: rnd() * 2 - 1,
        rot: 0, _r: rnd(),
        tiltX: 0, tiltY: 0, scale: 1, wash: 0,
      });
    }
  }
  let W = 0, H = 0, base = 0, cw = 0, ch = 0, wrapX = 0, wrapY = 0;
  const size = () => {
    W = root.clientWidth; H = root.clientHeight;
    const r = dpr();
    canvas.width = W * r; canvas.height = H * r;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const narrow = isNarrow();
    if (vert) {
      base = W * .86;
      ch = base * .5625 + 54;
      wrapX = W * 8; wrapY = list.length * ch;
      cells.forEach(c => { c.x = 0; c.y = c.c * ch; });
    } else if (row) {
      base = Math.min(W * .5, H * 1.05);
      cw = base * 1.14;
      wrapX = list.length * cw; wrapY = H * 8;
      cells.forEach(c => { c.x = c.c * cw; c.y = 0; });
    } else {
      // Separación de siempre (14/12/2026: se probó con más aire y Diego la quiere igual de junta)
      base = narrow ? W * .62 : clamp(W * .21, 260, 460);
      cw = base * (narrow ? 1.28 : 1.62);
      ch = base * .5625 + base * (narrow ? .5 : .62);
      wrapX = COLS * cw; wrapY = ROWS * ch;
      cells.forEach(c => {
        c.x = c.c * cw + c.sx * base * .08;
        c.y = c.r * ch + (c.c % 2 ? ch / 2 : 0) + c.sy * base * .1;
      });
      arrange();
    }
    gl.uniform2f(U.uRes, W, H);
  };
  // Reparto en celosía: proyecto = (a·columna + b·fila) mod N. Se prueban todos los a, b y gana
  // el que hace mayor la distancia mínima entre dos copias, medida en pantallas (la mayor de
  // |dx|/ancho y |dy|/alto, dando la vuelta al mosaico): así no se ven dos iguales a la vez
  function arrange() {
    if (row || NP < 3) return;
    const pos = cells.map(c => [c.c * cw, c.r * ch + (c.c % 2 ? ch / 2 : 0)]);
    let best = null, bd = -1, bs = -1;
    for (let a = 1; a < NP; a++) for (let b = 1; b < NP; b++) {
      const lab = cells.map(c => (a * c.c + b * c.r) % NP);
      let dmin = Infinity, sum = 0;
      for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
        if (lab[i] !== lab[j]) continue;
        let dx = Math.abs(pos[i][0] - pos[j][0]) % wrapX, dy = Math.abs(pos[i][1] - pos[j][1]) % wrapY;
        dx = Math.min(dx, wrapX - dx); dy = Math.min(dy, wrapY - dy);
        const d = Math.max(dx / W, dy / H);
        if (d < dmin) dmin = d;
        sum += Math.min(d, 2);
      }
      if (dmin > bd + 1e-6 || (Math.abs(dmin - bd) < 1e-6 && sum > bs)) { bd = dmin; bs = sum; best = lab; }
    }
    if (best) cells.forEach((c, k) => { c.i = best[k]; });
  }
  cells.forEach(c => { c.seed = seedRnd(); });
  size();
  addEventListener('resize', size, { passive: true });

  let tx = 0, ty = 0, cx = 0, cy = 0, fish = 0, fishT = 0, dragging = false, wheelT = 0, vel = 0;
  let vx = 0, vy = 0, dvx = 0, dvy = 0, lastDrag = 0, mouse = null, hovered = null, sideFocus = -1, dir = -1, snapT = 0;
  const drawn = [];

  const snap = () => {
    if (!row) return;
    if (vert) { const q = ty / ch; ty = (dir < 0 ? Math.floor(q + .1) : Math.ceil(q - .1)) * ch; return; }
    const q = tx / cw;
    tx = (dir < 0 ? Math.floor(q + .1) : Math.ceil(q - .1)) * cw;
  };
  const centerOn = i => {
    let best = null, bd = Infinity;
    cells.filter(c => c.i === i).forEach(c => {
      const x = wrap(c.x + tx, wrapX), y = wrap(c.y + ty, wrapY), d = Math.hypot(x, y);
      if (d < bd) { bd = d; best = { x, y }; }
    });
    if (best) { tx -= best.x; ty -= best.y; }
  };

  // Las esquinas estiran lo que se ve: el ratón se pasa a la posición real antes de buscar
  let kNow = 0;
  const hit = (mx, my) => {
    const b = canvas.getBoundingClientRect();
    const [ux, uy] = unwarpN((mx - b.left) / (W / 2) - 1, (my - b.top) / (H / 2) - 1, kNow);
    const X = ux * W / 2, Y = uy * H / 2;
    for (let n = drawn.length - 1; n >= 0; n--) {
      const d = drawn[n];
      const dx = X - d.px, dy = Y - d.py;
      const c = Math.cos(-d.c.rot), s = Math.sin(-d.c.rot);
      const lx = dx * c - dy * s, ly = dx * s + dy * c;
      if (Math.abs(lx) < d.w / 2 && Math.abs(ly) < d.h / 2) return { c: d.c, lx: lx / (d.w / 2), ly: ly / (d.h / 2), r: { left: b.left + W / 2 + d.px - d.w / 2, top: b.top + H / 2 + d.py - d.h / 2, width: d.w, height: d.h } };
    }
    return null;
  };

  const offDrag = bindDrag(canvas, {
    onStart: () => { dvx = dvy = 0; },
    onMove: (dx, dy) => {
      dragging = true;
      // El zoom out empieza al arrastrar de verdad (un clic no lo dispara)
      if (!row) fishT = 1;
      if (vert) { ty += dy * 1.4; dvy = dy * 1.4; if (dy) dir = Math.sign(dy); }
      else { tx += dx * 1.4; dvx = dx * 1.4; if (dx) dir = Math.sign(dx); }
      if (!row) { ty += dy * 1.4; dvy = dy * 1.4; }
      lastDrag = performance.now();
    },
    onEnd: () => {
      dragging = false; fishT = 0;
      if (performance.now() - lastDrag < 80) { tx += dvx * 9; ty += dvy * 9; }
      snap();
    },
    onTap: e => {
      fishT = 0;
      const h = hit(e.clientX, e.clientY);
      // v3: la portada que tocas viaja hasta la cabecera del proyecto
      if (h) carryTo(`#/p/${list[h.c.i].id}`, h.r, opt(list[h.c.i].cover, 900));
    },
  });

  const onWheel = e => {
    e.preventDefault();
    if (vert) {
      ty -= e.deltaY * 1.2;
      if (e.deltaY) dir = -Math.sign(e.deltaY);
      snapT = .22;
    } else if (row) {
      const dv = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      tx -= dv * 1.2;
      if (dv) dir = -Math.sign(dv);
      snapT = .22;
    } else {
      tx -= e.deltaX * 1.1; ty -= e.deltaY * 1.1;
      fishT = 1; wheelT = performance.now();
    }
  };
  canvas.addEventListener('wheel', onWheel, { passive: false });
  const onPointer = e => { mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; };
  addEventListener('pointermove', onPointer, { passive: true });
  canvas.addEventListener('pointerleave', () => { mouse = null; });
  const onKey = e => {
    if (!row) return;
    if (e.key === 'ArrowRight') { dir = -1; tx = (Math.round(tx / cw) - 1) * cw; }
    if (e.key === 'ArrowLeft') { dir = 1; tx = (Math.round(tx / cw) + 1) * cw; }
  };
  addEventListener('keydown', onKey);

  const stop = ticker.add((dt, t) => {
    // Con un proyecto abierto encima (tapa casi toda la pantalla), el muro se queda quieto y no
    // se repinta: toda la GPU para el proyecto y sus interactivos 3D
    if (document.body.classList.contains('layer-open')) return;
    if (wheelT && performance.now() - wheelT > 200) { wheelT = 0; if (!dragging) fishT = 0; }
    if (snapT > 0) { snapT -= dt; if (snapT <= 0) snap(); }
    if (!row && !dragging && !wheelT && !reduced && sideFocus < 0) { const s = hovered ? .1 : 1; tx -= 8 * dt * s; ty -= 16 * dt * s; }
    const px = cx, py = cy;
    cx = damp(cx, tx, row ? 4.5 : 5.5, dt); cy = damp(cy, ty, 5.5, dt);
    const k = row ? 2600 : 3400;
    // Velocidad del contenido (px/s): positiva = hacia la derecha / hacia abajo
    vx = damp(vx, clamp((cx - px) / Math.max(dt, .001) / k, -1, 1), 7, dt);
    vy = damp(vy, clamp((cy - py) / Math.max(dt, .001) / k, -1, 1), 7, dt);
    vel = Math.hypot(vx, vy);
    // Zoom out al desplazarse (como en las primeras versiones): mientras se arrastra o se mueve
    // la rueda o el trackpad, el muro se aleja un poco hacia el centro y vuelve al soltar.
    // Las esquinas y todo lo demás siguen igual: solo cambia la escala de lo que se pinta
    fish = damp(fish, reduced ? 0 : fishT, fishT > fish ? 6 : 3.2, dt);
    const z = 1 - (isNarrow() ? .06 : .09) * fish;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    drawn.length = 0;
    let nearest = null, nd = Infinity;
    for (const c of cells) {
      const x = wrap(c.x + cx, wrapX) * z, y = wrap(c.y + cy, wrapY) * z;
      const w0 = base * c.size * z, h0 = w0 * .5625;
      if (Math.abs(x) > W / 2 + w0 || Math.abs(y) > H / 2 + h0 * 1.5) continue;
      const dist = Math.hypot(x, y);
      if (dist < nd) { nd = dist; nearest = c; }
      drawn.push({ c, x, y, w: w0, h: h0, px: x, py: y, dist });
    }
    drawn.sort((a, b) => b.dist - a.dist);

    const h = mouse && !dragging && !document.body.classList.contains('layer-open') ? hit(mouse.x, mouse.y) : null; // v3: con un proyecto encima, el muro no responde
    const next = h ? h.c : null;
    if (next !== hovered) {
      hovered = next;
      setCursorLabel(hovered ? esc(list[hovered.i].cat) : '');
    }
    const focus = hovered ? hovered.i : sideFocus;
    index?.setActive(focus >= 0 ? focus : (row || isNarrow()) && nearest ? nearest.i : -1);

    const night = document.documentElement.classList.contains('is-night');
    // Esquinas: se estiran con la velocidad; la mancha del cursor se arrastra en su sentido
    // Esquinas: estiradas ya en reposo y más con la velocidad
    kNow = edgeAmt(vel, 0, 1);
    gl.uniform1f(U.uK, kNow);
    gl.uniform1f(U.uV, Math.min(1, vel));
    gl.uniform1f(U.uT, t);
    for (const d of drawn) {
      const c = d.c, T = tex[c.i], isH = hovered === c;
      c.scale = damp(c.scale, isH ? 1.02 : 1, 8, dt);
      c.hv = damp(c.hv || 0, isH ? 1 : 0, 5, dt);
      // La mancha sigue al cursor con algo de retraso; su deriva es el sentido del movimiento
      if (isH) { const nx = h.lx * .5 + .5, ny = h.ly * .5 + .5, ox = c.mx ?? nx, oy = c.my ?? ny; c.mx = damp(ox, nx, 9, dt); c.my = damp(oy, ny, 9, dt); c.dx = damp(c.dx || 0, (nx - ox) / Math.max(dt, .001) * .05, 6, dt); c.dy = damp(c.dy || 0, (ny - oy) / Math.max(dt, .001) * .05, 6, dt); }
      gl.uniform2f(U.uMouse, c.mx ?? .5, c.my ?? .5);
      gl.uniform2f(U.uDrift, clamp(c.dx || 0, -1, 1), clamp(c.dy || 0, -1, 1));
      gl.uniform1f(U.uHover, c.hv);
      c.wash = damp(c.wash, focus >= 0 && c.i !== focus ? .62 : 0, 6, dt);
      if (T.ready) T.inn = Math.min(1, T.inn + dt * .9);

      const fr = 16 / 9, ir = T.ratio;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, T.t);
      gl.uniform2f(U.uCenter, d.x, d.y);
      gl.uniform2f(U.uSize, d.w, d.h);
      gl.uniform1f(U.uScale, c.scale);
      gl.uniform2f(U.uCover, ir > fr ? fr / ir : 1, ir > fr ? 1 : ir / fr);
      gl.uniform1f(U.uWash, c.wash);
      if (night) gl.uniform3f(U.uPaper, .075, .075, .072); else gl.uniform3f(U.uPaper, .824, .820, .808); // #d2d1ce, el fondo
      gl.uniform1f(U.uRadius, 7);
      gl.uniform1f(U.uReady, T.ready);
      gl.uniform1f(U.uLens, 1);
      gl.uniform1f(U.uIn, T.inn);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);

      if (T.cap && !isH) {
        const off = d.h / 2 + 16 * z;
        gl.bindTexture(gl.TEXTURE_2D, T.cap);
        gl.uniform2f(U.uCenter, d.x, d.y + off);
        gl.uniform2f(U.uSize, d.w, d.w * 96 / 1024);
        gl.uniform1f(U.uScale, 1);
        gl.uniform2f(U.uCover, 1, 1);
        gl.uniform1f(U.uRadius, 0);
        gl.uniform1f(U.uReady, 1);
        gl.uniform1f(U.uLens, 0);
        gl.uniform1f(U.uHover, 0);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
    }
  });

  return {
    focus(i) { sideFocus = i; if (i >= 0) centerOn(i); },
    destroy() {
      alive = false;
      stop();
      offDrag();
      setCursorLabel('');
      removeEventListener('resize', size);
      removeEventListener('pointermove', onPointer);
      removeEventListener('keydown', onKey);
      removeEventListener('fontchange', captions);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
