// HOME · Fotocopiadora. La pantalla es el cristal: debajo, tu cara y la copia de un
// proyecto. La barra de luz barre de izquierda a derecha y lo que deja atrás ya es
// fotocopia. Cada columna se copia en el instante en que pasa la luz, así que si mueves
// el cursor durante el barrido la copia sale estirada. Cada pasada expulsa una hoja.
import { PROJECTS } from '../../data.js';
import { getGL, ticker, damp, clamp, reduced, isNarrow, opt, loadImage, texture, esc } from '../../lib.js';
import { pulse } from '../../flow.js';
import { sound } from '../../sound.js';
import { shell, stage, pointer, target, prog, quad, VS, bindTex, imageTex, GL_COMMON, night, pad } from './kit.js';

const LIST = PROJECTS.advertising;
// Lo que hay sobre el cristal: retrato + copia del proyecto, con su sombra de contacto
const SCENE = `
uniform sampler2D uFaceT, uCardT;
uniform vec2 uFace, uCard, uCardS; uniform float uVA, uIA, uCardR, uCardA, uZoom;
${GL_COMMON}
vec3 scene(vec2 uv){
  vec2 iu = cover(uv, uVA, uIA, vec2(.5,.42));
  iu = (iu-vec2(.5,.42))/uZoom+vec2(.5,.42) - uFace;
  vec3 c = texture2D(uFaceT, clamp(iu, .002, .998)).rgb;
  // Copia del proyecto apoyada en el cristal
  vec2 q = (uv-uCard)*vec2(uVA,1.);
  float cs = cos(uCardR), sn = sin(uCardR);
  q = vec2(q.x*cs+q.y*sn, -q.x*sn+q.y*cs);
  vec2 h = uCardS*.5;
  vec2 d = abs(q)-h;
  float sd = length(max(d,0.))+min(max(d.x,d.y),0.);
  vec2 qs = q-vec2(.006,.009);
  vec2 ds = abs(qs)-h;
  float sh = length(max(ds,0.))+min(max(ds.x,ds.y),0.);
  c *= 1.-.34*(1.-smoothstep(-.004,.03,sh))*uCardA;
  vec3 card = texture2D(uCardT, q/uCardS+.5).rgb;
  c = mix(c, card, (1.-smoothstep(-.0012,.0012,sd))*uCardA);
  return c;
}`;
const FS_COPY = `precision highp float; varying vec2 vUv; ${SCENE}
void main(){ gl_FragColor = vec4(scene(vec2(vUv.x, 1.-vUv.y)), 1.); }`;
const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uCopy; uniform vec2 uRes; uniform float uBar, uOn, uT, uNight, uAll;
${SCENE}
// Tóner: contraste duro, grano y las rayas del tambor
vec3 toner(vec3 src, vec2 uv){
  float l = lum(src);
  vec2 p = uv*uRes;
  float g = h21(floor(p*.9)+floor(uT*0.)*7.)*.5 + vn(p*.42)*.5;
  float streak = vn(vec2(p.y*.55, 3.))*.06 + vn(vec2(p.y*.05, 9.))*.05;
  float v = smoothstep(.3, .66, l + (g-.5)*.34 + streak - .03);
  // Los negros llenos pierden tóner a rodales
  v = max(v, (1.-smoothstep(.0,.22,l))*smoothstep(.72,.95,vn(p*.06+4.))*.2);
  return mix(vec3(.075,.072,.07), vec3(.965,.96,.945), v);
}
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  float dx = (uv.x-uBar)*uRes.x;
  vec3 live = scene(uv);
  // Cristal: algo más frío, con el reflejo del fluorescente y polvo
  float sheen = smoothstep(.0,.5,1.-abs((uv.x*uVA*.6+uv.y)-.85)*2.2)*.035;
  live = live*vec3(.965,.985,.975) + sheen;
  live *= 1.-.1*smoothstep(.55,1.,length((uv-.5)*vec2(1.,.9))*1.25);
  float amb = mix(1., .16, uNight);
  // La lámpara ilumina lo que tiene cerca y lo quema justo delante
  float halo = exp(-abs(dx)/(uRes.x*.085))*uOn;
  float near = exp(-max(dx,0.)/(uRes.x*.03))*uOn;
  live = live*(amb + halo*(1.2-amb+.25)) + vec3(.86,1.,.93)*near*.38;
  vec3 copy = toner(texture2D(uCopy, vUv).rgb, uv);
  float side = smoothstep(1.5, -1.5, dx);
  side = max(side, uAll);
  vec3 col = mix(live, copy, side);
  // Barra de luz
  float core = exp(-dx*dx/26.)*uOn;
  float glow = exp(-abs(dx)/22.)*uOn;
  col = mix(col, vec3(1.), clamp(core+glow*.35, 0., 1.));
  col += vec3(.7,1.,.85)*exp(-abs(dx)/90.)*.12*uOn;
  gl_FragColor = vec4(col, 1.);
}`;

// Copia del proyecto: papel fotográfico con la portada y el pie mecanografiado
function cardCanvas(img, p, i) {
  const c = document.createElement('canvas'), W = 900, H = 720;
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, W, H);
  const m = 34, iw = W - m * 2, ih = 520;
  if (img) {
    const s = Math.max(iw / img.naturalWidth, ih / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    x.save(); x.beginPath(); x.rect(m, m, iw, ih); x.clip();
    x.drawImage(img, m + (iw - dw) / 2, m + (ih - dh) / 2, dw, dh);
    x.restore();
  } else { x.fillStyle = '#d9d7d0'; x.fillRect(m, m, iw, ih); }
  x.fillStyle = '#111';
  x.textBaseline = 'alphabetic';
  x.font = "400 64px 'Syne Mono', monospace";
  let t = p.title.toUpperCase();
  while (x.measureText(t).width > iw - 150 && t.length > 4) t = t.slice(0, -2) + '…';
  x.fillText(t, m, m + ih + 82);
  x.font = "400 22px 'Syne Mono', monospace";
  x.fillStyle = 'rgba(17,17,17,.6)';
  x.fillText(`${(p.cat || '').toUpperCase()} · ${p.date || ''}`, m, m + ih + 122);
  x.textAlign = 'right'; x.fillStyle = '#111'; x.font = "400 64px 'Syne Mono', monospace";
  x.fillText(pad(i + 1), W - m, m + ih + 82);
  return c;
}

export function mountCopia(root) {
  const { el, canvas, $ } = shell(root, 'copia', {
    kicker: 'Fotocopiadora · original sobre el cristal',
    hint: isNarrow() ? 'Toca para copiar · mueve el dedo mientras pasa la luz' : 'Clic o espacio: copiar · mueve el cursor mientras pasa la luz y la copia sale movida',
    html: `<div class="cp__panel" aria-live="polite">
        <span class="cp__lab" id="cp-lab">Listo</span>
        <b class="cp__n display" id="cp-n">00</b>
        <span class="cp__spec">Copias · A3 · 600 ppp · B/N</span>
      </div>
      <div class="cp__tray" id="cp-tray" aria-label="Copias hechas"></div>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat'); el.insertAdjacentHTML('afterbegin', '<img class="hx__flat" src="../assets/home/top.webp" alt="Retrato de Diego">'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), PC = prog(gl, VS, FS_COPY);
  let copy = null, cw = 0, ch = 0, alive = true, face = null;
  const cardTex = texture(gl, cardCanvas(null, LIST[0], 0));
  const imgs = new Map();
  const st = stage(el, canvas, { maxDpr: 1.5, onResize: s => {
    const w = Math.min(1600, s.cw), h = Math.max(2, Math.round(w * s.H / s.W));
    if (w !== cw || h !== ch) { copy?.free(); copy = target(gl, w, h); cw = w; ch = h; }
  } });
  const ptr = pointer(el);
  imageTex(gl, '../assets/home/top.webp', { mips: true }).then(t => { if (!alive || !t) return; face = t; el.classList.add('is-ready'); });

  let idx = 0, made = 0;
  const setCard = i => {
    idx = ((i % LIST.length) + LIST.length) % LIST.length;
    const p = LIST[idx], put = im => { if (!alive) return; gl.bindTexture(gl.TEXTURE_2D, cardTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cardCanvas(im, p, idx)); };
    put(imgs.get(idx) || null);
    if (!imgs.has(idx)) loadImage(opt(p.cover, 900)).then(im => { imgs.set(idx, im); if (idx === LIST.indexOf(p)) put(im); }).catch(() => {});
  };
  document.fonts?.load("400 64px 'Syne Mono'").then(() => setCard(idx)).catch(() => {});
  setCard(0);

  const lab = $('#cp-lab'), nEl = $('#cp-n'), tray = $('#cp-tray');
  // Estado del barrido
  let bar = -1, last = -1, scanning = false, manual = false, manualIdle = 0, on = 0, all = 0, hold = 0, cardIn = reduced ? 1 : 0, cardV = 0, auto = 1.1;
  let fx = 0, fy = 0;
  const start = (byHand = false) => {
    if (scanning || hold > 0 || !face) return;
    scanning = true; manual = byHand; manualIdle = 0; bar = -.02; last = -.02; all = 0;
    lab.textContent = 'Copiando';
    sound.copier?.();
  };
  const onTap = e => { if (e.target.closest('a,button')) return; start(false); };
  el.addEventListener('click', onTap);
  const onKey = e => { if (e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start(false); } };
  addEventListener('keydown', onKey);
  // La rueda mueve la barra a mano
  const onWheel = e => {
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!scanning) { if (d > 0) start(true); return; }
    if (!manual) return;
    bar = clamp(bar + Math.max(d, 0) / 1500, -.02, 1.04); manualIdle = 0;
    pulse.raw = d * 20;
  };
  el.addEventListener('wheel', onWheel, { passive: false });

  // La hoja sale del cristal y cae en la bandeja
  const eject = () => {
    made++;
    const p = LIST[idx], a = document.createElement('a');
    a.className = 'cp__sheet'; a.href = `#/p/${p.id}`; a.dataset.cursorUi = '';
    a.setAttribute('aria-label', `Copia ${made}: ${p.title}`);
    const c = document.createElement('canvas'), w = 520;
    c.width = w; c.height = Math.round(w * st.H / st.W);
    c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
    a.append(c);
    a.insertAdjacentHTML('beforeend', `<span><i>${pad(made)}</i>${esc(p.title)}</span>`);
    const rot = (Math.random() - .5) * 9, off = (Math.random() - .5) * 14;
    a.style.setProperty('--r', `${rot.toFixed(2)}deg`); a.style.setProperty('--o', `${off.toFixed(1)}px`);
    tray.append(a);
    const all_ = [...tray.children];
    all_.forEach((s, i) => s.style.setProperty('--k', all_.length - 1 - i));
    while (tray.children.length > 5) tray.firstElementChild.remove();
    if (!reduced) {
      const b = a.getBoundingClientRect(), e = el.getBoundingClientRect();
      const sx = e.width / b.width, sy = e.height / b.height;
      const dx = e.left + e.width / 2 - (b.left + b.width / 2), dy = e.top + e.height / 2 - (b.top + b.height / 2);
      a.animate([
        { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy}) rotate(0deg)`, boxShadow: '0 0 0 rgb(0 0 0 / 0)' },
        { transform: `translate(${dx * .5}px,${dy * .4 - 30}px) scale(${1 + (sx - 1) * .3},${1 + (sy - 1) * .3}) rotate(${rot * -.6}deg)`, offset: .55 },
        { transform: `translate(${off}px,0) rotate(${rot}deg)` },
      ], { duration: 1050, easing: 'cubic-bezier(.3,.7,.2,1)' });
    }
    nEl.textContent = pad(made);
  };

  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05);
    if (!face || !copy) return;
    const p = ptr.update(dt, 9), { W, H } = st;
    const seen = p.has && (p.type === 'mouse' ? p.seen > 0 : p.down);
    // La cara resbala sobre el cristal siguiendo al cursor (con el dedo, al arrastrar)
    const tx = seen ? (p.x / W - .5) * .15 : Math.sin(t * .6) * .012, ty = seen ? (p.y / H - .5) * .08 : Math.cos(t * .5) * .008;
    fx = damp(fx, tx, 7, dt); fy = damp(fy, ty, 7, dt);
    if (auto > 0 && !scanning) { auto -= dt; if (auto <= 0) start(false); }
    if (hold > 0) {
      hold -= dt;
      if (hold <= 0) { eject(); all = 0; bar = -1; last = -1; lab.textContent = 'Listo'; setCard(idx + 1); cardIn = reduced ? 1 : 0; cardV = 0; }
    }
    // La copia siguiente entra desde el borde con un muelle
    cardV += ((1 - cardIn) * 70 - cardV * 13) * dt; cardIn += cardV * dt;
    const narrow = st.narrow, va = W / H;
    const cx = (narrow ? .42 : .79) + (1 - cardIn) * .5, cy = narrow ? .6 : .44, cwid = narrow ? .6 * va : Math.min(.31 * va, .58), chei = cwid * .8;
    const setScene = U => {
      bindTex(gl, 0, face.tex, U.uFaceT); bindTex(gl, 1, cardTex, U.uCardT);
      gl.uniform2f(U.uFace, fx, fy); gl.uniform2f(U.uCard, cx, cy); gl.uniform2f(U.uCardS, cwid, chei);
      gl.uniform1f(U.uVA, va); gl.uniform1f(U.uIA, face.w / face.h); gl.uniform1f(U.uCardR, (narrow ? -.05 : -.085) + (1 - cardIn) * .5); gl.uniform1f(U.uCardA, 1);
      gl.uniform1f(U.uZoom, narrow ? 1.1 : 1.12);
    };
    if (scanning) {
      if (!manual) bar += dt / 2.7;
      else { manualIdle += dt; if (manualIdle > 2.2) manual = false; }
      // Solo se copia la franja que la luz acaba de cruzar
      const x0 = Math.max(0, Math.floor(clamp(last, 0, 1) * cw)), x1 = Math.min(cw, Math.ceil(clamp(bar, 0, 1) * cw) + 1);
      if (x1 > x0) {
        gl.useProgram(PC.p); setScene(PC.u);
        gl.bindFramebuffer(gl.FRAMEBUFFER, copy.f); gl.viewport(0, 0, cw, ch);
        gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, 0, x1 - x0, ch);
        Q.draw();
        gl.disable(gl.SCISSOR_TEST);
        last = bar;
      }
      if (bar >= 1.03) { scanning = false; all = 1; hold = .55; lab.textContent = 'Imprimiendo'; }
      pulse.v = .5; pulse.raw = 900;
    } else { pulse.v = 0; pulse.raw = 0; }
    on = damp(on, scanning ? 1 : 0, scanning ? 14 : 6, dt);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, st.cw, st.ch);
    gl.useProgram(P.p); setScene(P.u);
    bindTex(gl, 2, copy.t, P.u.uCopy);
    gl.uniform2f(P.u.uRes, st.cw, st.ch); gl.uniform1f(P.u.uBar, bar); gl.uniform1f(P.u.uOn, on); gl.uniform1f(P.u.uT, t);
    gl.uniform1f(P.u.uNight, night() ? 1 : 0); gl.uniform1f(P.u.uAll, all);
    Q.draw();
  });

  return () => {
    alive = false; stop(); st.destroy(); ptr.destroy();
    el.removeEventListener('click', onTap); el.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey);
    pulse.v = 0; pulse.raw = 0;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
