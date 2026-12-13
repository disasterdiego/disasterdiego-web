// HOME · Reel a mando. El reel es la home y el scroll es el mando: mueve el tiempo en
// los dos sentidos. Quieto, se reproduce nítido; al moverlo, cada fila de la imagen
// viene de un instante distinto (slit-scan) y el color se separa en el tiempo.
// Los capítulos son las secciones.
// El reel es provisional: está montado con piezas reales (film y reel de Monidero,
// identidad, retratos) hasta que haya showreel propio. Se cambia en assets/reel/.
import { getGL, ticker, damp, clamp, mod, reduced, isNarrow, loadImage, texture } from '../../lib.js';
import { createFlow, pulse } from '../../flow.js';
import { shell, stage, prog, quad, VS, bindTex, videoSource, SECTIONS, GL_COMMON, pad } from './kit.js';

const D = 34.584, FPS = 8, FRAMES = 277, ATLAS = 5, PXS = 150; // duración, fps del atlas, px de scroll por segundo
const CH = [0, 11, 19.75, 27.75].map((t, i) => ({ t, end: [11, 19.75, 27.75, D][i], sec: SECTIONS[i] }));

const FS = `precision highp float; varying vec2 vUv;
uniform sampler2D uV, uT0, uT1, uT2, uT3, uT4;
uniform vec2 uRes; uniform float uVA, uTime, uVel, uSharp, uT;
${GL_COMMON}
vec3 tile(float idx, vec2 uv){
  idx = mod(idx, ${FRAMES}.);
  float a = floor(idx/64.), k = idx-a*64.;
  vec2 p = (vec2(mod(k,8.), floor(k/8.)) + clamp(uv, vec2(.006,.01), vec2(.994,.99)))/8.;
  // Dos muestras en diagonal: funden los bloques de compresión del fotograma pequeño
  vec2 o = vec2(.55/2304., .55/1296.);
  if(a < .5) return (texture2D(uT0, p+o).rgb+texture2D(uT0, p-o).rgb)*.5;
  if(a < 1.5) return (texture2D(uT1, p+o).rgb+texture2D(uT1, p-o).rgb)*.5;
  if(a < 2.5) return (texture2D(uT2, p+o).rgb+texture2D(uT2, p-o).rgb)*.5;
  if(a < 3.5) return (texture2D(uT3, p+o).rgb+texture2D(uT3, p-o).rgb)*.5;
  return (texture2D(uT4, p+o).rgb+texture2D(uT4, p-o).rgb)*.5;
}
vec3 at(float t, vec2 uv){ float f = t*${FPS}.; float i = floor(f); return mix(tile(i, uv), tile(i+1., uv), smoothstep(0.,1.,f-i)); }
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  float v = uVel, av = abs(v);
  vec2 iu = cover(uv, uVA, 16./9., vec2(.5));
  // Con velocidad la imagen cede: se estrecha un punto y se comba como una cinta
  float amt = smoothstep(0., 6., av);
  iu.x = (iu.x-.5)*(1.+amt*.05*cos((iu.y-.5)*3.14159))+.5;
  // Cada fila viene de un instante distinto
  float spread = v*.045;
  float t = uTime + spread*(iu.y-.5);
  float d = v*.012;
  vec3 scrub = vec3(at(t+d, iu).r, at(t, iu).g, at(t-d, iu).b);
  // Rastro de cinta al rebobinar: bandas finas que tiemblan
  float band = vn(vec2(iu.y*40.+uT*30.*sign(v), floor(uT*24.)))*amt;
  scrub += (band-.5*amt)*.06;
  vec3 col = scrub;
  if(uSharp > .001) col = mix(scrub, texture2D(uV, iu).rgb, uSharp);
  col *= 1.-.22*smoothstep(.45,1.1,length((uv-.5)*vec2(uVA,1.)))*(.5+amt*.5);
  gl_FragColor = vec4(col, 1.);
}`;

const tc = t => { const m = Math.floor(t / 60), s = Math.floor(t % 60), f = Math.floor((t % 1) * 24); return `${pad(m)}:${pad(s)}:${pad(f)}`; };

export function mountReel(root) {
  const { el, canvas, $, $$ } = shell(root, 'reel', {
    gesture: 'x',
    kicker: 'Reel provisional · montado con tus piezas',
    hint: isNarrow() ? 'Arrastra para mover el tiempo · toca para pausar' : 'Rueda o arrastra: mueves el tiempo en los dos sentidos · espacio pausa',
    html: `<div class="rl__meta" id="rl-meta">
        <p class="rl__n"><b id="rl-n">01</b><i>/ 04</i></p>
        <h2 class="rl__t display" id="rl-t">${CH[0].sec.label}</h2>
        <a class="rl__go" id="rl-go" href="#/${CH[0].sec.id}" data-cursor-ui>Entrar →</a>
      </div>
      <div class="rl__bar" id="rl-bar">
        <p class="rl__tc"><b id="rl-tc">00:00:00</b><span>/ ${tc(D)}</span><em id="rl-sp">▶ ×1.0</em></p>
        <div class="rl__track" id="rl-track">${CH.map((c, i) => `<button type="button" data-i="${i}" data-cursor-ui style="flex:${(c.end - c.t).toFixed(3)}"><i>${c.sec.n}</i><span>${c.sec.label}</span></button>`).join('')}<b class="rl__head" id="rl-head"></b></div>
      </div>`,
  });
  const gl = getGL(canvas, { alpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) { el.classList.add('is-flat'); el.insertAdjacentHTML('afterbegin', '<video class="hx__flat" src="../assets/reel/reel.mp4" muted loop autoplay playsinline></video>'); return () => {}; }
  const Q = quad(gl), P = prog(gl, VS, FS), U = P.u;
  const st = stage(el, canvas, { maxDpr: 1.5 });
  let alive = true, loaded = 0;
  const atlas = Array.from({ length: ATLAS }, () => texture(gl, null));
  atlas.forEach(t => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 20, 255])); });
  atlas.forEach((t, i) => loadImage(`../assets/reel/atlas_${i + 1}.webp`).then(im => {
    if (!alive) return;
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    if (++loaded === 1 && i === 0) el.classList.add('is-ready');
    if (loaded === ATLAS) el.classList.add('is-ready');
  }).catch(() => {}));
  const video = videoSource('../assets/reel/reel.mp4');
  const vtex = texture(gl, null);
  let vready = false, seeking = false, loops = 0, lastVt = 0;
  video.addEventListener('seeked', () => { seeking = false; });
  video.addEventListener('loadeddata', () => { vready = true; });

  let lastInput = -9, paused = false, now = 0, sharp = 0, playing = false;
  const touch = () => { lastInput = now; };
  const flow = createFlow(el, { axis: 'x', wheel: 1, drag: 1.4, stiffness: 6, step: PXS * 2, onTap: e => { if (!e.target.closest('a,button')) { paused = !paused; touch(); } } });
  el.addEventListener('wheel', touch, { passive: true });
  el.addEventListener('pointerdown', touch);
  const onKey = e => { if (e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey) return; if (e.key.startsWith('Arrow') || e.key === ' ') touch(); if (e.key === 'k' || e.key === 'K') paused = !paused; };
  addEventListener('keydown', onKey, true);
  // La barra espaciadora pausa (el motor la usaría para avanzar)
  const onSpace = e => { if (e.key === ' ' && !e.target.closest?.('input,textarea')) { e.preventDefault(); e.stopImmediatePropagation(); paused = !paused; touch(); } };
  addEventListener('keydown', onSpace, true);
  const jump = i => { const base = Math.floor(flow.pos / PXS / D) * D; flow.to((base + CH[i].t + .02) * PXS); touch(); };
  $('#rl-track').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) jump(+b.dataset.i); });

  const nEl = $('#rl-n'), tEl = $('#rl-t'), goEl = $('#rl-go'), tcEl = $('#rl-tc'), spEl = $('#rl-sp'), head = $('#rl-head'), tabs = $$('#rl-track button');
  let shown = -1, tcShown = '', spShown = '', rate = 0;
  const stop = ticker.add((dt, t) => {
    dt = Math.min(dt, .05); now = t;
    const user = t - lastInput < .45 || flow.dragging;
    // Nadie toca: el reel corre a su velocidad
    const before = flow.pos;
    if (!user && !paused && !reduced && (!playing || seeking)) flow.by(dt * PXS);
    flow.update(dt);
    let time = mod(flow.pos / PXS, D);
    const raw = (flow.pos - before) / Math.max(dt, .001) / PXS; // segundos de reel por segundo
    rate = playing && !seeking ? 1 : damp(rate, raw, 10, dt);
    const calm = !user && Math.abs(rate - (paused ? 0 : 1)) < .35;
    // En calma manda el vídeo (nítido); al moverlo, el atlas de fotogramas
    if (calm && vready && !paused && !reduced) {
      if (!playing && !seeking) { seeking = true; video.currentTime = time; video.play().catch(() => {}); playing = true; lastVt = time; }
      if (playing && !seeking) {
        const vt = video.currentTime;
        if (vt < lastVt - 1) loops++;
        lastVt = vt;
        const base = Math.floor(flow.pos / PXS / D + (vt < 1 && time > D - 1 ? 1 : 0)) * D;
        flow.to((base + vt) * PXS, true);
        time = vt;
      }
    } else if (playing) { playing = false; video.pause(); }
    const canSharp = playing && !seeking && video.readyState >= 2;
    sharp = damp(sharp, canSharp ? 1 : 0, canSharp ? 9 : 22, dt);
    if (canSharp || sharp > .01) { gl.bindTexture(gl.TEXTURE_2D, vtex); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video); } catch { sharp = 0; } }

    const ci = time >= CH[3].t ? 3 : time >= CH[2].t ? 2 : time >= CH[1].t ? 1 : 0;
    if (ci !== shown) { shown = ci; const c = CH[ci]; nEl.textContent = c.sec.n; tEl.textContent = c.sec.label; goEl.href = `#/${c.sec.id}`; tabs.forEach((b, k) => b.classList.toggle('is-on', k === ci)); }
    const s = tc(time); if (s !== tcShown) { tcShown = s; tcEl.textContent = s; }
    const shownRate = rate;
    const sp = paused && Math.abs(shownRate) < .05 ? 'Ⅱ Pausa' : `${shownRate < -.05 ? '◀' : '▶'} ×${Math.abs(shownRate).toFixed(1)}`;
    if (sp !== spShown) { spShown = sp; spEl.textContent = sp; }
    head.style.left = `${(time / D * 100).toFixed(3)}%`;
    const vel = playing ? 0 : rate - (user || paused ? 0 : 1);
    pulse.v = clamp(vel / 8, -1.2, 1.2); pulse.raw = vel * 300;
    el.style.setProperty('--rv', Math.min(1, Math.abs(vel) / 6).toFixed(3));

    gl.viewport(0, 0, st.cw, st.ch);
    gl.useProgram(P.p);
    bindTex(gl, 0, vtex, U.uV);
    atlas.forEach((a, i) => bindTex(gl, 1 + i, a, U[`uT${i}`]));
    gl.uniform2f(U.uRes, st.cw, st.ch); gl.uniform1f(U.uVA, st.W / st.H);
    gl.uniform1f(U.uTime, time + D); gl.uniform1f(U.uVel, reduced ? 0 : vel); gl.uniform1f(U.uSharp, sharp); gl.uniform1f(U.uT, t);
    Q.draw();
  });
  return () => {
    alive = false; stop(); st.destroy(); flow.destroy();
    removeEventListener('keydown', onKey, true); removeEventListener('keydown', onSpace, true);
    video.pause(); video.removeAttribute('src'); video.load();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
