// ABOUT: una sola página que se lee como una lente enfocando. Cada sección es una
// distancia del anillo de enfoque (∞ → 0,7 m): cuanto más bajas, más cerca de mí.
// 01 Enfoque: la bio se lee a través de una lente que amplía las palabras.
// 02 Marcas: cada marca se gira y enseña los proyectos hechos con ella.
// 03 Recorrido: un anillo que se arrastra; lo que queda en el centro está enfocado.
// 04 Premios. 05 Contacto.
import { ABOUT, PROJECTS, SOCIALS } from '../data.js';
import { fitLogo as fitBrand } from '../logofit.js';
import { tr, L } from '../i18n.js';
import { esc, ticker, damp, clamp, isNarrow, reduced, finePointer, getGL, program, fullscreenQuad, VS_FULL, texture, loadImage } from '../lib.js';

// Tu foto limpia: el retrato entero, con aire blanco alrededor
const IMG = 'assets/home/clean.webp';
const ZOOM = 1.02, FACE = [.5, .5];
const pad = n => String(n).padStart(2, '0');
const SECTIONS = [
  { id: 'enfoque', name: 'Enfoque', name_en: 'Focus', dist: '∞' },
  { id: 'marcas', name: 'Marcas', name_en: 'Brands', dist: '10 m' },
  { id: 'recorrido', name: 'Recorrido', name_en: 'Career', dist: '3 m' },
  { id: 'premios', name: 'Premios', name_en: 'Awards', dist: '1 m' },
  { id: 'contacto', name: 'Contacto', name_en: 'Contact', dist: '0,7 m', dist_en: '0.7 m' },
];

const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uMouse, uFit, uFace;
uniform float uZoom;
uniform float uAspect, uR, uAmt;
float M(vec2 uv){ return smoothstep(uR, uR*.86, length((uv-uMouse)*vec2(uAspect,1.))); }
void main(){
  vec2 uv = vec2(vUv.x, 1.-vUv.y);
  float m = M(uv);
  vec2 e = vec2(.003);
  vec2 g = vec2(M(uv+vec2(e.x,0.))-M(uv-vec2(e.x,0.)), M(uv+vec2(0.,e.y))-M(uv-vec2(0.,e.y)));
  float rim = clamp(1.-abs(m*2.2-1.1),0.,1.);
  vec2 q = uv - (uv-uMouse)*m*.18*uAmt - g*.05*rim*uAmt;
  vec2 d = g*.06*rim*uAmt + (uv-uMouse)*m*.012*uAmt;
  vec2 f = (q-.5)*uFit/uZoom+uFace, fd = d*uFit/uZoom;
  vec3 c = texture2D(uTex,f+fd*.4).rgb;
  c += rim*.05*uAmt + m*.025*uAmt;
  gl_FragColor = vec4(c,1.);
}`;

// Proyectos de cada marca, buscados en el portfolio
const KEYS = { "McDonald's": 'mcdonald', Monopoly: 'monopoly', Doritos: 'doritos', PepsiCo: 'doritos|cheetos', 'Formula 1': 'f1', Cheetos: 'cheetos', 'Marvel Studios': 'avengers', 'Club de Creativos': 'c de c|club de creativos' };
const workFor = b => {
  if (ABOUT.soon?.includes(b)) return []; // Pepsi y Dragon Ball: próximamente
  const re = new RegExp(KEYS[b] || b.toLowerCase(), 'i');
  return PROJECTS.advertising.filter(p => re.test(`${p.title} ${p.headerTitle || ''} ${p.client || ''} ${p.id}`));
};

// Logos de un solo color que en gris quedaban casi blancos: van en silueta
const SIL = new Set(); // (14/12/2026: ya todos vienen en silueta, ver ABOUT.logos)
// Mismo peso óptico para todos: a igual área, los alargados salen más bajos y los cuadrados más altos
const fitLogo = im => fitBrand(im, { area: 1700, min: 16, max: 40 }); // mismo peso visual (js/logofit.js)

const head = (i, extra = '') => `<header class="ap__head"><span class="ap__n">${pad(i + 1)}</span><h2>${L(SECTIONS[i], 'name')}</h2><span class="ap__d">◎ ${L(SECTIONS[i], 'dist')}</span>${extra}</header>`;

export function mountAbout(root) {
  // Texto letra a letra para la lente de capas (bio y «¿Hablamos?»)
  const lensText = txt => txt.split(/\s+/).map(w => `<span class="ap__w">${[...w].map(ch => `<span class="ap__l">${esc(ch)}</span>`).join('')}</span>`).join(' ');
  // 14/12/2026: el titular es solo la primera frase de la bio; el resto va en texto pequeño
  const bioAll = L(ABOUT, 'bio'), cut = bioAll.search(/[.!?](\s|$)/);
  const lead = cut > 0 ? bioAll.slice(0, cut + 1) : bioAll, rest = cut > 0 ? bioAll.slice(cut + 1).trim() : '';
  const words = lensText(lead);
  const brands = ABOUT.brands.map((b, i) => {
    const work = workFor(b);
    const face = ABOUT.logos?.[b] ? `<img src="${ABOUT.logos[b]}" alt=""${SIL.has(b) ? ' class="is-sil"' : ''} draggable="false">` : `<b>${esc(b)}</b>`;
    return `<li class="ap__brand" style="--i:${i}">
      <button type="button" data-cursor-ui aria-expanded="false" aria-label="${esc(b)}: ${work.length} ${tr('proyectos', 'projects')}">
        <span class="ap__front">${face}<small>${esc(b)}</small></span>
        <span class="ap__back"><small>${pad(work.length)} ${work.length === 1 ? tr('proyecto', 'project') : tr('proyectos', 'projects')}</small>${work.length
          ? work.map(p => `<a href="#/p/${p.id}" data-cursor-ui>${esc(p.title)} →</a>`).join('')
          : `<em>${tr('Próximamente', 'Coming soon')}</em>`}</span>
      </button></li>`;
  }).join('');
  const career = ABOUT.career.map((r, i) => `<li class="ap__stop" data-i="${i}"><span>${esc(L(r, 'when'))}</span><b>${esc(L(r, 'what'))}</b><em>${esc(L(r, 'where'))}</em>${r.desc ? `<p>${esc(L(r, 'desc'))}</p>` : ''}</li>`).join('');
  const awards = ABOUT.awards.map((r, i) => `<li><span class="ap__an">${pad(i + 1)}</span><b>${esc(L(r, 'what'))}</b><span>${esc(L(r, 'where'))}</span><span>${esc(L(r, 'when'))}</span></li>`).join('');
  const mail = SOCIALS.find(s => s.key === 'mail');
  const nets = SOCIALS.filter(s => s.key !== 'mail').map(s => `<a href="${s.href}" target="_blank" rel="noopener noreferrer" data-cursor-ui>${esc(s.label)} ↗</a>`).join('');

  root.innerHTML = `
    <div class="ap">
      <aside class="ap__ring ap__barrel" id="ap-ring" aria-label="${tr('Secciones', 'Sections')}">
        <p class="ap__bk">${tr('Enfoque', 'Focus')}</p>
        <div class="ap__bbody">
          <i class="ap__bscale" id="ap-ticks" aria-hidden="true"></i>
          <ol>${SECTIONS.map((s, i) => `<li><a href="#a-${s.id}" data-s="${i}" data-cursor-ui><em>${L(s, 'dist')}</em><span>${L(s, 'name')}</span></a></li>`).join('')}</ol>
          <i class="ap__needle" id="ap-needle" aria-hidden="true"></i>
        </div>
        <p class="ap__bk" id="ap-dist">∞</p>
      </aside>

      <section class="ap__s ap__hero is-seen" id="a-enfoque" data-s="0">
        ${head(0)}
        <div class="ap__heroin">
          <div class="ap__htxt">
            <h1 class="ap__bio" id="ap-bio" aria-label="${esc(lead)}">${words}</h1>
            ${rest ? rest.split(/\n\s*\n/).map(t => `<p class="ap__rest">${esc(t.trim())}</p>`).join('') : ''}
            <div class="ap__row">
              <p class="ap__now"><span>${tr('Ahora', 'Now')}</span><b>${esc(L(ABOUT.now, 'what'))}</b><em>${esc(L(ABOUT.now, 'where'))}</em></p>
              <p class="ap__more">${tr('Baja para enfocar', 'Scroll to focus')} ↓</p>
            </div>
          </div>
          <figure class="ap__eye" id="fig"><canvas id="agl" aria-hidden="true"></canvas><img class="ap__flat" src="${IMG}" alt="Diego" hidden style="object-position:50% 30%"><i class="ap__cross" aria-hidden="true"></i></figure>
        </div>
      </section>

      <section class="ap__s" id="a-marcas" data-s="1">
        ${head(1, `<p class="ap__tip">${finePointer ? tr('Pasa por una marca para ver qué hicimos juntos', 'Hover a brand to see what we made together') : tr('Toca una marca para ver qué hicimos juntos', 'Tap a brand to see what we made together')}</p>`)}
        <ul class="ap__brands" id="ap-brands">${brands}</ul>
      </section>

      <section class="ap__s" id="a-recorrido" data-s="2">
        ${head(2, `<p class="ap__tip">${tr('Arrastra el anillo', 'Drag the ring')} ↔</p>`)}
        <div class="ap__dial" id="ap-dial">
          <div class="ap__scale" aria-hidden="true"></div>
          <ol class="ap__track" id="ap-track">${career}</ol>
          <i class="ap__mark" aria-hidden="true"></i>
        </div>
      </section>

      <section class="ap__s" id="a-premios" data-s="3">
        ${head(3)}
        <ol class="ap__awards">${awards}</ol>
      </section>

      <section class="ap__s ap__contact" id="a-contacto" data-s="4">
        ${head(4)}
        <a class="ap__mail" href="${mail?.href || '#'}" data-cursor-ui><span aria-label="${tr('¿Hablamos?', 'Shall we talk?')}">${lensText(tr('¿Hablamos?', 'Shall we talk?'))}</span><small>${esc((mail?.href || '').replace('mailto:', ''))} →</small></a>
        <p class="ap__nets">${nets}</p>
        <p class="copy">${tr('© 2026 Disasterdiego. Todos los derechos reservados.', '© 2026 Disasterdiego. All rights reserved.')}</p>
      </section>
    </div>`;

  const $ = s => root.querySelector(s);
  const offs = [];
  const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); offs.push(() => el.removeEventListener(ev, fn, o)); };

  // ---------- Índice en anillo: gira con el scroll y dice a qué distancia estás ----------
  const secs = [...root.querySelectorAll('.ap__s')], ringLinks = [...root.querySelectorAll('#ap-ring a')];
  const ticks = $('#ap-ticks'), dist = $('#ap-dist'), needle = $('#ap-needle');
  let active = -1;
  on(root.querySelector('#ap-ring'), 'click', e => {
    const a = e.target.closest('a[data-s]');
    if (!a) return;
    e.preventDefault();
    secs[+a.dataset.s].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const i = +e.target.dataset.s;
    if (i === active) return;
    active = i;
    ringLinks.forEach((a, k) => a.classList.toggle('is-on', k === i));
    dist.textContent = L(SECTIONS[i], 'dist');
    dist.animate?.([{ filter: 'blur(4px)', opacity: .2 }, { filter: 'none', opacity: 1 }], 420);
  }), { root, rootMargin: '-45% 0px -45% 0px' });
  secs.forEach(s => io.observe(s));
  // Cada sección aparece en cuanto asoma un buen trozo (antes tenía que pasar por el centro de la
  // pantalla, y en el móvil «¿Hablamos?», la última, nunca llegaba: se quedaba invisible)
  const seenIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || e.target.classList.contains('is-seen')) return;
    e.target.classList.add('is-seen'); seenIO.unobserve(e.target);
    if (e.target.id === 'a-contacto') setTimeout(measure, 1200);
  }), { root, rootMargin: '0px 0px -18% 0px' });
  secs.forEach(s => seenIO.observe(s));

  root.querySelectorAll('.ap__front img').forEach(fitLogo);

  // ---------- 02 Marcas: se giran ----------
  on($('#ap-brands'), 'click', e => {
    if (e.target.closest('a')) return;
    const b = e.target.closest('.ap__brand button');
    if (!b) return;
    const was = b.getAttribute('aria-expanded') === 'true';
    root.querySelectorAll('.ap__brand button[aria-expanded="true"]').forEach(x => x.setAttribute('aria-expanded', 'false'));
    b.setAttribute('aria-expanded', String(!was));
  });
  if (finePointer) {
    // Con un pequeño retardo: al pasar rápido por encima no se gira ninguna a medias
    let hov = null, hT = 0;
    const flipTo = b => root.querySelectorAll('.ap__brand button').forEach(x => x.setAttribute('aria-expanded', String(x === b)));
    on($('#ap-brands'), 'pointerover', e => {
      const b = e.target.closest('.ap__brand button');
      if (b === hov) return;
      hov = b; clearTimeout(hT);
      hT = setTimeout(() => flipTo(hov), 140);
    });
    on($('#ap-brands'), 'pointerleave', () => { hov = null; clearTimeout(hT); hT = setTimeout(() => flipTo(null), 140); });
  }

  // ---------- 03 Recorrido: anillo arrastrable ----------
  const dial = $('#ap-dial'), track = $('#ap-track'), stops = [...track.children], scale = dial.querySelector('.ap__scale');
  let pos = 0, tpos = 0, drag = null;
  const maxPos = () => Math.max(0, stops.length - 1);
  on(dial, 'pointerdown', e => { drag = { x: e.clientX, p: tpos }; dial.setPointerCapture?.(e.pointerId); dial.classList.add('is-drag'); });
  on(dial, 'pointermove', e => { if (drag) tpos = clamp(drag.p - (e.clientX - drag.x) / (stops[0]?.offsetWidth || 240), -.3, maxPos() + .3); });
  const release = () => { if (!drag) return; drag = null; tpos = clamp(Math.round(tpos), 0, maxPos()); dial.classList.remove('is-drag'); };
  on(dial, 'pointerup', release); on(dial, 'pointercancel', release);
  on(dial, 'click', e => { const s = e.target.closest('.ap__stop'); if (s && Math.abs(tpos - Math.round(tpos)) < .05) tpos = +s.dataset.i; });
  on(dial, 'wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); tpos = clamp(tpos + e.deltaX / 300, 0, maxPos()); clearTimeout(dial._t); dial._t = setTimeout(() => { tpos = Math.round(tpos); }, 140); } }, { passive: false });

  // ---------- 01 Enfoque: lente sobre las palabras ----------
  // La misma lente de capas en la bio y en «¿Hablamos?»
  const bio = $('#ap-bio'), wordEls = [...bio.querySelectorAll('.ap__l'), ...root.querySelectorAll('.ap__mail .ap__l')];
  let wc = [];
  // Cada letra guarda su centro y, en el titular grande, un radio a su escala
  // 14/12/2026: se mide en coordenadas del documento (sumando el scroll) y solo al cargar, al
  // cambiar de tamaño y al revelarse el contacto. Antes se medían todas las letras en cada
  // evento de scroll, y eso trababa el recorrido por la página
  const measure = () => { const sc = root.scrollTop; wc = wordEls.map(w => { const r = w.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 + sc, w.closest('.ap__mail') ? r.height * 1.25 : 0]; }); };
  let px = -1e4, py = -1e4, lx = -1e4, ly = -1e4, pointerT = 0;
  on(root, 'pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; pointerT = 2; } }, { passive: true });
  on(window, 'resize', measure, { passive: true });
  requestAnimationFrame(measure);
  const remeasure = setTimeout(measure, 900);
  offs.push(() => clearTimeout(remeasure));
  document.fonts?.ready.then(() => { if (root.isConnected) measure(); });
  // La lente y el retrato solo trabajan con su sección en pantalla; el anillo, solo con el recorrido
  let heroOn = true, mailOn = false, dialOn = false;
  const vis = new IntersectionObserver(es => es.forEach(e => {
    if (e.target.id === 'a-enfoque') heroOn = e.isIntersecting;
    else if (e.target.id === 'a-contacto') mailOn = e.isIntersecting;
    else dialOn = e.isIntersecting;
  }), { root });
  ['#a-enfoque', '#a-contacto', '#ap-dial'].forEach(s => vis.observe($(s)));
  offs.push(() => vis.disconnect());

  // ---------- Retrato con cristal líquido ----------
  const fig = $('#fig'), canvas = $('#agl');
  const gl = getGL(canvas);
  let drawLens = () => {};
  let glSize = () => {};
  if (!gl) { canvas.remove(); root.querySelector('.ap__flat').hidden = false; }
  else {
    const prog = program(gl, VS_FULL, FS);
    gl.useProgram(prog.p);
    fullscreenQuad(gl, prog);
    const U = prog.u;
    gl.uniform1i(U.uTex, 0);
    gl.uniform1f(U.uZoom, ZOOM);
    gl.uniform2f(U.uFace, ...FACE);
    let tex = null, ir = 3 / 4;
    loadImage(IMG).then(img => { if (!root.isConnected) return; gl.activeTexture(gl.TEXTURE0); tex = texture(gl, img, { mips: true }); ir = img.naturalWidth / img.naturalHeight; glSize(); }).catch(() => {});
    glSize = () => {
      const W = fig.clientWidth, H = fig.clientHeight, r = Math.min(devicePixelRatio || 1, 2);
      canvas.width = W * r; canvas.height = H * r;
      gl.viewport(0, 0, canvas.width, canvas.height);
      const sr = W / H;
      gl.uniform2f(U.uFit, ...(ir > sr ? [sr / ir, 1] : [1, ir / sr]));
      gl.uniform1f(U.uAspect, sr);
    };
    glSize();
    let x = .5, y = .45;
    drawLens = (tx, ty, dt) => {
      x = damp(x, tx, 8, dt); y = damp(y, ty, 8, dt);
      if (!tex) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform2f(U.uMouse, x, y);
      gl.uniform1f(U.uR, .26);
      gl.uniform1f(U.uAmt, 1.4);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }
  on(window, 'resize', () => glSize(), { passive: true });

  let t = 0, lastSc = -1;
  const stop = ticker.add(dt => {
    t += dt;
    pointerT = Math.max(0, pointerT - dt);
    const sc = root.scrollTop;
    if (heroOn || mailOn) {
    // Sin ratón (o quieto), la lente recorre la bio sola
    const bb = bio.getBoundingClientRect();
    if (!pointerT && !reduced) {
      px = bb.left + bb.width * (.5 + Math.sin(t * .45) * .45);
      py = bb.top + bb.height * (.5 + Math.sin(t * .9 + 1) * .4);
    }
    lx = damp(lx < -1e3 ? px : lx, px, 9, dt); ly = damp(ly < -1e3 ? py : ly, py, 9, dt);
    const R = Math.max(90, bb.width * .16);
    wordEls.forEach((w, i) => {
      const c = wc[i];
      if (!c) return;
      const ddx = c[0] - lx, ddy = c[1] - sc - ly, dd = Math.hypot(ddx, ddy);
      const f = clamp(1 - dd / Math.max(R, c[2]), 0, 1);
      const v = f * f * (3 - 2 * f);
      // Capas: cada letra, en su sitio, se abre en copias desenfocadas
      if (Math.abs((w._v || 0) - v) > .004) {
        w._v = v;
        w.style.setProperty('--f', v.toFixed(3));
      }
    });
    // El retrato mira hacia donde está la lente de las palabras
    if (heroOn) {
      const fb = fig.getBoundingClientRect();
      drawLens(clamp((lx - fb.left) / Math.max(1, fb.width), .15, .85), clamp((ly - fb.top) / Math.max(1, fb.height), .2, .8), dt);
    }
    }

    // Recorrido: solo se escribe lo que cambia (antes, cada fotograma y en toda la página)
    if (dialOn || Math.abs(pos - tpos) > 1e-4) {
      // Agarrado, el anillo va pegado al cursor (antes lo seguía suavizado y se quedaba atrás);
      // al soltarlo, se acomoda con suavidad en la etapa más cercana
      pos = drag ? tpos : damp(pos, tpos, 9, dt);
      if (Math.abs(pos - tpos) < 1e-4) pos = tpos;
      if (pos !== track._p) {
        track._p = pos;
        const sw = stops[0]?.offsetWidth || 240;
        track.style.transform = `translate3d(${(-pos * sw).toFixed(1)}px,0,0)`;
        // 2.ª ronda 14/12: opacidad y escala directas en cada etapa (cada una va en su capa) y el giro
        // directo en la escala. Antes se escribían variables CSS en el anillo: el navegador recalculaba
        // todo lo de dentro y volvía a pintar un círculo de 1400 px en cada fotograma del arrastre
        stops.forEach((s, i) => { const d = Math.min(Math.abs(i - pos), 2); const k = d.toFixed(3); if (k !== s._d) { s._d = k; s.style.opacity = (1 - d * .4).toFixed(3); s.style.transform = `scale(${(1 - d * .12).toFixed(4)})`; } });
        scale.style.transform = `rotate(${(-pos * 24).toFixed(2)}deg)`;
      }
    }
    // Como el anillo de un objetivo: la escala corre y la aguja marca a qué distancia estás
    if (sc !== lastSc) {
      lastSc = sc;
      const sp = sc / Math.max(1, root.scrollHeight - root.clientHeight);
      ticks.style.backgroundPositionY = `${(-sp * 160).toFixed(1)}px`;
      needle.style.top = `${(sp * 100).toFixed(2)}%`;
    }
  });

  return () => {
    stop();
    io.disconnect(); seenIO.disconnect();
    offs.forEach(f => f());
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
