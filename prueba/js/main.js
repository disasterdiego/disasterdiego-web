import { SOCIALS, WORLDS, PROJECTS, DESIGN, CONTENT, findProject } from './data.js';
import { ticker, lerp, damp, finePointer, reduced, esc, opt } from './lib.js';
import { initFx, fxHide } from './fx.js';
import { runIntro } from './intro.js';
import { runBoxIntro } from './boxhead.js'; // Prueba v3
import { introPolvo, introDesastre, introEnfoque } from './intros.js'; // Prueba v3
import { mountHead3 } from './head3.js'; // Prueba v3
import { mountTestbar } from './testbar.js'; // Prueba v3
import { initScan } from './scan.js';
import { sound } from './sound.js';
import { onCursorChange, glassMap } from './cursor-mode.js';
import { initDisaster } from './disaster2.js';
import { mountHome } from './views/home.js';
import { mountAdvertising } from './views/advertising.js';
import { mountDesign } from './views/design.js';
import { mountContent } from './views/content.js';
import { mountAbout } from './views/about.js';
import { mountProject } from './views/project.js';
import { mountLab } from './views/lab.js';
import { mountPoints } from './views/points.js';
import { mountCabeza } from './views/cabeza.js';
import { mountFoco } from './views/foco.js';
import { pulse } from './flow.js';
import { tr, getLang, setLang, onLang } from './i18n.js';
import { smoothScroll } from './smooth.js';
import './lq.js';

const $ = id => document.getElementById(id);
const view = $('view');
initScan();
const COUNTS = { advertising: PROJECTS.advertising.length, design: DESIGN.length, content: CONTENT.length };

// ---------- Contacto ----------
const external = s => (s.key === 'mail' ? '' : ' target="_blank" rel="noopener noreferrer"');
$('socials').innerHTML = SOCIALS.map(s =>
  `<a href="${s.href}"${external(s)} aria-label="${s.label}" data-cursor-ui><span class="long">${s.label}</span><span class="short">${s.short}</span></a>`).join('')
  + `<button type="button" class="social__sound" id="sound-toggle" data-cursor-ui aria-pressed="true" aria-label="Sonido"><i></i><i></i><i></i></button>`;

const soundBtn = $('sound-toggle');
const syncSound = () => {
  soundBtn.setAttribute('aria-pressed', sound.on);
  soundBtn.classList.toggle('is-off', !sound.on);
};
soundBtn.addEventListener('click', () => { sound.toggle(); syncSound(); });
syncSound();

// Acceso al Lab (solo durante la revisión de la v2)
// Ronda 14: fuera el botón del Lab (sigue en #/lab para quien tenga el enlace)

// ---------- Menú: las cuatro secciones siempre a la vista ----------
$('nav-links').innerHTML = WORLDS.map((w, i) => `
  <a class="nav__link" href="#/${w.id}" data-world="${w.id}" style="--i:${i}" data-cursor-ui>
    <span class="nav__n">0${i + 1}</span><span class="nav__t">${esc(w.label)}</span>
  </a>`).join('');

// Móvil: el menú se despliega abajo, cerca del dedo, y las secciones de arriba se van
const THUMB = { advertising: PROJECTS.advertising[0].cover, design: DESIGN[0].slides[0].replace(/\.mp4$/i, '.jpg'), content: PROJECTS.advertising[2].cover, about: '../assets/home/top.webp' };
const navPanel = $('nav-panel'), menuBtn = $('menu-toggle');
navPanel.innerHTML = WORLDS.map((w, i) => `
  <a class="nav__row" href="#/${w.id}" data-world="${w.id}" style="--i:${i}">
    <span class="nav__n">0${i + 1}</span><span class="nav__thumb"><img src="${THUMB[w.id].startsWith('http') ? opt(THUMB[w.id], 160) : THUMB[w.id]}" alt="" loading="lazy"></span>
    <span class="nav__big">${esc(w.label)}</span><span class="nav__n">${COUNTS[w.id] ? String(COUNTS[w.id]).padStart(2, '0') : ''}</span>
  </a>`).join('');
const setMenu = open => {
  document.body.classList.toggle('menu-open', open);
  menuBtn.setAttribute('aria-expanded', open);
  navPanel.inert = !open;
  $('menu-label').textContent = open ? tr('Cerrar', 'Close') : tr('Menú', 'Menu');
};
menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
navPanel.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('pointerdown', e => { if (document.body.classList.contains('menu-open') && !e.target.closest('#bar')) setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
addEventListener('hashchange', () => setMenu(false));

// Tipografía única: Syne Mono para todo (títulos, textos y pies)
{
  const fam = "'Syne Mono', 'Space Mono', ui-monospace, monospace";
  document.documentElement.style.setProperty('--pixel', fam);
  document.documentElement.style.setProperty('--mono', fam);
  document.documentElement.style.setProperty('--ds', .7);
  document.documentElement.dataset.font = 'Syne Mono';
  document.fonts?.load("400 20px 'Syne Mono'").then(() => dispatchEvent(new Event('fontchange'))).catch(() => {});
}

// La barra aloja el control de cada página: así no flota nada encima de los textos
export function setBarSlot(html) {
  const slot = $('bar-slot');
  slot.innerHTML = html || '';
  $('bar').classList.toggle('has-slot', !!html);
  return slot;
}

// ---------- Cursor ----------
const cursor = $('cursor');
cursor.innerHTML = '<span class="cursor__label"></span>';
// El punto negro va suelto, pegado al ratón; la gota de cristal le sigue con un muelle
// (un pelín por detrás y con algo de rebote): así se ve siempre y se nota fluido
const pin = document.createElement('i');
pin.className = 'cpin';
pin.setAttribute('aria-hidden', 'true');
document.body.append(pin);
const cLabel = cursor.querySelector('.cursor__label');
// Pista de gesto: flechas y una palabra junto a la gota. Aparece al entrar en una página
// y se va sola a los pocos segundos o en cuanto se hace el gesto; vuelve al regresar.
const hint = document.createElement('div');
hint.className = 'chint';
hint.setAttribute('aria-hidden', 'true');
hint.innerHTML = '<b></b><b></b><b></b><b></b><em></em>';
document.body.append(hint);
const hWord = hint.querySelector('em');
export function setCursorLabel(html) {
  cLabel.innerHTML = html || '';
  document.body.classList.toggle('cursor-label', !!html);
}
// Home del Lab con cursor propio: la gota se queda en punto, como en la home
const HXDOT = { revelado: 1, volumen: 1, objetivo: 1, copia: 1, mesa: 1, cromo: 1, tipo: 1, visor: 1, zoom: 1, reel: 1, cilindro: 1, tela: 1, pila: 1, tira: 1, mosaico: 1, lista: 1, vallas: 1, proyector: 1, lienzo: 1, capas: 1, maqueta: 1, trailer: 1 };
const GESTURE = { advertising: 'xy', design: 'xy', content: 'y', about: 'y', project: 'y', lab: 'y' };
const WORD = () => ({ x: tr('Desliza', 'Swipe'), y: 'Scroll', xy: tr('Arrastra', 'Drag'), z: tr('Avanza', 'Move in') });
let hintOn = false, hintT = 0;
const hintOff = () => { hintOn = false; clearTimeout(hintT); hint.classList.remove('is-on'); };
function resetHint() {
  hintOn = true;
  clearTimeout(hintT);
  hintT = setTimeout(hintOff, 4500);
}
if (finePointer) {
  document.documentElement.classList.add('has-cursor');
  // Cristal líquido: en Chrome refracta de verdad lo que hay debajo (filtro #lg), sin
  // separar el color; en el resto de navegadores, cristal saturado
  const liquid = !!window.chrome && CSS.supports('backdrop-filter', 'url(#lg)');
  document.documentElement.classList.toggle('has-liquid', liquid);
  const lgMap = $('lg-map');
  const maps = new Map();
  let cfg = null, lens = '';
  const setLens = (w, h, r, glass) => {
    const key = `${w}x${h}x${r}`;
    if (!liquid || key === lens) return;
    lens = key;
    if (!maps.has(key)) maps.set(key, glassMap(w, h, r));
    lgMap.setAttribute('href', maps.get(key));
    lgMap.setAttribute('width', w); lgMap.setAttribute('height', h);
    document.querySelectorAll('#lg feDisplacementMap').forEach((d, k) => d.setAttribute('scale', (glass * [1, .86, .72][k]).toFixed(1)));
  };
  onCursorChange(c => { cfg = c; setLens(c.w, c.h, c.r, c.glass); });

  let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty, s = 0, a = 0, k = 1, sz = 26, g = '', ui = null, lastUi = null, dx0 = 0, dy0 = 0;
  let svx = 0, svy = 0, px1 = tx, py1 = ty;
  addEventListener('pointermove', e => {
    tx = e.clientX; ty = e.clientY;
    // Si ya arrastra, la pista sobra
    if (hintOn && document.body.classList.contains('cursor-down') && Math.hypot(tx - dx0, ty - dy0) > 40) hintOff();
  }, { passive: true });
  addEventListener('wheel', e => { if (hintOn && Math.abs(e.deltaX) + Math.abs(e.deltaY) > 30) hintOff(); }, { passive: true });
  document.addEventListener('pointerover', e => {
    const t = e.target, zone = t.closest?.('[data-gesture]');
    let u = t.closest?.('a,button,[data-cursor-ui]') || null;
    if (u && zone && zone.contains(u) && !u.hasAttribute('data-cursor-ui')) u = null;
    ui = u;
    g = ui ? '' : zone ? zone.dataset.gesture : GESTURE[document.body.dataset.route] || '';
    document.body.classList.toggle('cursor-ui', !!ui);
    if (ui && ui !== lastUi) sound.tick();
    lastUi = ui;
  });
  addEventListener('pointerdown', e => { dx0 = e.clientX; dy0 = e.clientY; document.body.classList.add('cursor-down'); });
  addEventListener('pointerup', () => document.body.classList.remove('cursor-down'));
  ticker.add(dt => {
    const home = (document.body.dataset.route === 'home' || document.body.dataset.route in HXDOT) && !document.body.classList.contains('menu-open');
    const down = document.body.classList.contains('cursor-down');
    // El mismo cursor en toda la web (también en la home): la gota crece junto a los botones
    const dot = false;
    const want = ui ? 40 : cfg.w;
    const px = x, py = y;
    // Muelle con poco amortiguamiento: la gota llega, se pasa un poco y vuelve
    const st = Math.min(dt, 1 / 30);
    svx += ((tx - x) * 240 - svx * 21) * st; svy += ((ty - y) * 240 - svy * 21) * st;
    x += svx * st; y += svy * st;
    px1 = damp(px1, tx, 38, dt); py1 = damp(py1, ty, 38, dt);
    pin.style.transform = `translate3d(${px1.toFixed(1)}px,${py1.toFixed(1)}px,0)`;
    const ux = (x - px) / Math.max(dt, .001), uy = (y - py) / Math.max(dt, .001), sp = Math.hypot(ux, uy);
    s = damp(s, dot ? 0 : Math.min(sp / 2600, .45), 10, dt);
    if (sp > 40) a = Math.atan2(uy, ux);
    k = damp(k, down ? .82 : 1, 14, dt);
    sz = damp(sz, want, 14, dt);
    if (!dot) setLens(Math.round(want), Math.round(want), Math.round(want / 2), cfg.glass);
    cursor.classList.toggle('is-dot', dot);
    cursor.style.setProperty('--cw', `${sz.toFixed(1)}px`);
    cursor.style.setProperty('--ch', `${sz.toFixed(1)}px`);
    cursor.style.setProperty('--cr', `${(sz / 2).toFixed(1)}px`);
    // Con texto, la pastilla va recta; sin texto, la gota se estira con la velocidad
    const label = document.body.classList.contains('cursor-label');
    cursor.style.transform = label
      ? `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%)`
      : `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${a.toFixed(3)}rad) scale(${((1 + s) * k).toFixed(3)},${((1 - s * .45) * k).toFixed(3)})`;
    cursor.style.setProperty('--ca', `${(1.5 + s * 9).toFixed(1)}px`);
    const show = hintOn && !!g && !ui && !home && !document.body.classList.contains('cursor-label');
    hint.classList.toggle('is-on', show);
    if (show) {
      if (hint.dataset.g !== g) { hint.dataset.g = g; hWord.textContent = WORD()[g] || ''; }
      hint.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
  }, { always: true });
}
document.addEventListener('click', e => { if (e.target.closest?.('a,button')) sound.click(); }, true);

// ---------- Router (hash: funciona en cualquier hosting estático) ----------
// Pruebas del Lab con página propia
const LABS = { puntos: 'Puntos', cabeza: 'Cabeza', foco: 'Foco', revelado: 'Revelado', volumen: 'Volumen', objetivo: 'Objetivo', copia: 'Fotocopiadora', mesa: 'Mesa de luz', cromo: 'Cromo', tipo: 'Tipografía líquida', visor: 'Visor', zoom: 'Zoom infinito', reel: 'Reel a mando', cilindro: 'Cilindro', tela: 'Tela', pila: 'Pila de copias', tira: 'Tira de película', mosaico: 'Mosaico vivo', lista: 'Lista con ventana', vallas: 'Vallas', atlas: 'Atlas', proyector: 'Proyector', montaje: 'Línea de montaje', pelicula: 'Película', moviola: 'Mesa de montaje', lienzo: 'Lienzo continuo', minuto: 'Caso en 60 segundos', capas: 'Capas', maqueta: 'Maqueta', tablero: 'Tablero', lectura: 'Lectura dividida', trailer: 'Tráiler del siguiente', presentacion: 'Modo presentación' };
// Las diez home de la tercera ronda se cargan solo al entrar en cada una
const ADV = new Set(['cilindro', 'tela', 'pila', 'tira', 'mosaico', 'lista', 'vallas', 'atlas', 'proyector', 'montaje', 'pelicula', 'moviola', 'lienzo', 'minuto', 'capas', 'maqueta', 'tablero', 'lectura', 'trailer', 'presentacion']);
const lazy = (file, fn) => (root, route) => {
  let off = null, dead = false;
  import(`./views/h/${file}.js`).then(m => { if (!dead) off = m[fn](root, route); }).catch(err => console.error(err));
  return () => { dead = true; off?.(); };
};
const HX = { revelado: 'mountRevelado', volumen: 'mountVolumen', objetivo: 'mountObjetivo', copia: 'mountCopia', mesa: 'mountMesa', cromo: 'mountCromo', tipo: 'mountTipo', visor: 'mountVisor', zoom: 'mountZoom', reel: 'mountReel',
  cilindro: 'mountCilindro', tela: 'mountTela', pila: 'mountPila', tira: 'mountTira', mosaico: 'mountMosaico', lista: 'mountLista', vallas: 'mountVallas', atlas: 'mountAtlas', proyector: 'mountProyector', montaje: 'mountMontaje',
  pelicula: 'mountPelicula', moviola: 'mountMoviola', lienzo: 'mountLienzo', minuto: 'mountMinuto', capas: 'mountCapas', maqueta: 'mountMaqueta', tablero: 'mountTablero', lectura: 'mountLectura', trailer: 'mountTrailer', presentacion: 'mountPresentacion' };
function parse() {
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (a === 'p' && findProject(b)) return { name: 'project', id: b, key: `p/${b}`, title: findProject(b).title, label: findProject(b).title };
  if (a === 'lab') return LABS[b] ? { name: b, key: `lab/${b}`, title: `${LABS[b]} — Lab`, label: 'Lab' } : { name: 'lab', key: 'lab', title: 'Lab', label: 'Lab' };
  const i = WORLDS.findIndex(w => w.id === a);
  if (i >= 0) return { name: a, key: a, title: WORLDS[i].label, label: `0${i + 1} ${WORLDS[i].label}` };
  return { name: 'home', key: '', title: '', label: 'disasterdiego' };
}

const MOUNT = { home: mountHome, advertising: mountAdvertising, design: mountDesign, content: mountContent, about: mountAbout, project: mountProject, lab: mountLab, puntos: mountPoints, cabeza: mountCabeza, foco: mountFoco };
// Prueba v3: home secundaria con tu cabeza o tu Boxhead en 3D (?home=cara | ?home=boxhead)
const QS3 = new URLSearchParams(location.search);
const HOME3 = ['cara', 'boxhead'].includes(QS3.get('home')) ? QS3.get('home') : '';
if (HOME3) MOUNT.home = root => {
  const off = mountHome(root, { hero: el => { el.className = 'h3'; const h = mountHead3(el, { model: HOME3 }); return () => h.destroy(); } });
  const g = root.querySelector('.dguide--home small');
  if (g) g.textContent = tr('Pasa el ratón por encima', 'Move the cursor over it');
  return off;
};
// Design, Content y About del Lab: nombre de ruta → título; la función se llama mount + Nombre
const R5 = {
  design: { fuelle: 'Fuelle', taco: 'Taco de pósters', pegada: 'Muro de pegada', riso: 'Risografía', globo: 'Globo', rejilla: 'Rejilla elástica', folio: 'Folioscopio', orbita2: 'Órbita 2', corte: 'Mesa de corte', feed: 'Feed que estalla' },
  content: { pantallas: 'Pared de pantallas', movil: 'Móvil 3D', cascada: 'Cascada', zapping: 'Zapping', comentarios: 'Comentarios vivos', ritmo: 'Curva de ritmo', moviles: 'Carrusel de móviles', barras: 'Código de barras', proyeccion: 'Proyección', cubo: 'Cubo de historias' },
  about: { entrevista: 'Entrevista', ficha: 'Ficha de objetivo', documento: 'Documento', helice: 'Hélice', gravedad: 'Marcas con gravedad', retrato: 'Retrato en capas', ticket: 'CV que se imprime', exif: 'EXIF', manifiesto: 'Manifiesto', disparo: 'Disparo' },
};
const WORLD_OF = {};
for (const w in R5) for (const k in R5[w]) { LABS[k] = R5[w][k]; HX[k] = `mount${k[0].toUpperCase()}${k.slice(1)}`; WORLD_OF[k] = w; }
for (const k of ['pegada', 'riso', 'zapping', 'proyeccion', 'retrato', 'manifiesto', 'movil']) HXDOT[k] = 1;
for (const k in HX) MOUNT[k] = lazy(k, HX[k]);
let destroy = null, currentKey = null, busy = false, queued = false;

function swap(route) {
  destroy?.();
  destroy = null;
  fxHide();
  setCursorLabel('');
  setBarSlot('');
  view.innerHTML = '';
  view.className = `view view--${route.name}`;
  view.scrollTop = 0;
  document.body.dataset.route = route.name;
  document.title = route.title ? `${route.title} — disasterdiego` : 'disasterdiego — art direction, design, content';
  const active = route.name === 'project' || ADV.has(route.name) ? 'advertising' : WORLD_OF[route.name] || route.name;
  document.querySelectorAll('[data-world]').forEach(n => n.classList.toggle('is-active', n.dataset.world === active));
  destroy = MOUNT[route.name](view, route);
  // Las páginas largas (About, Lab) heredan el scroll suave; el proyecto monta el suyo
  if (route.name === 'about' || route.name === 'lab') { const sm = smoothScroll(view), d0 = destroy; destroy = () => { sm.destroy?.(); d0?.(); }; }
  currentKey = route.key;
  try { const k = 'dd-visto', l = JSON.parse(sessionStorage.getItem(k) || '[]'), t = route.title || 'Home'; if (l[l.length - 1] !== t) { l.push(t); sessionStorage.setItem(k, JSON.stringify(l.slice(-30))); } } catch {}
  resetHint();
}

const wait = ms => new Promise(r => setTimeout(r, reduced ? 20 : ms));

// HUD de abajo a la izquierda: el sitio, la hora y las horas de luz de hoy en Madrid
// (amanecer y puesta de sol calculados aquí mismo, sin pedir nada a ningún servicio)
const hudT = $('hud-t'), hudL = $('hud-l');
const lensFor = () => '';
const hud = $('hud'), hudC = $('hud-c');
{
  let pv = 0, lastPv = -1;
  ticker.add(dt => {
    pv = damp(pv, Math.min(1, Math.abs(pulse.v)), 6, dt);
    if (Math.abs(pv - lastPv) > .004) { lastPv = pv; document.documentElement.style.setProperty('--pv', pv.toFixed(3)); }
  });
}
const sunMadrid = now => {
  const rad = Math.PI / 180, lat = 40.4168, lon = -3.7038;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).split('-').map(Number);
  const [y, m, d] = parts, day = (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5, g = 2 * Math.PI / 365 * (day - 1);
  const eqt = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad;
  const fmt = min => new Date(Date.UTC(y, m - 1, d, 0, Math.round(min))).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Madrid' });
  return `${fmt(720 - 4 * (lon + ha) - eqt)}–${fmt(720 - 4 * (lon - ha) - eqt)}`;
};
let sunDay = '', sunTxt = '';
const clock = () => {
  const now = new Date(), dk = now.toDateString();
  if (dk !== sunDay) { sunDay = dk; sunTxt = sunMadrid(now); }
  hudT.textContent = `MADRID ${now.toLocaleTimeString('es-ES', { hour12: false, timeZone: 'Europe/Madrid' })}`;
  hudL.textContent = `${tr('SOL', 'SUN')} ${sunTxt}`;
};
clock();
setInterval(clock, 1000);

// Modo nocturno: fondo negro y colores suaves; las fotos no se tocan.
// Se abre como un círculo de lente desde la pastilla
const nightBtn = $('night');
let nightOn = false;
try { nightOn = localStorage.getItem('dd-night') === '1'; } catch {}
const setNight = on => {
  nightOn = on;
  document.documentElement.classList.toggle('is-night', on);
  nightBtn.setAttribute('aria-pressed', on);
  document.querySelector('meta[name=theme-color]').content = on ? '#111110' : '#eeeeeb';
  try { localStorage.setItem('dd-night', on ? '1' : '0'); } catch {}
};
setNight(nightOn);
export function toggleNight() {
  const b = nightBtn.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  sound.copier();
  if (!document.startViewTransition || reduced) { setNight(!nightOn); return; }
  const t = document.startViewTransition(() => setNight(!nightOn));
  t.ready.then(() => {
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 900, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => {});
}
nightBtn.addEventListener('click', toggleNight);

// Idioma: ES / EN al momento. La vista actual se vuelve a montar en el sitio donde estaba
const langBtn = document.createElement('button');
langBtn.type = 'button'; langBtn.className = 'langb'; langBtn.id = 'lang';
langBtn.setAttribute('data-cursor-ui', '');
langBtn.innerHTML = '<span data-l="es">ES</span><span data-l="en">EN</span><i aria-hidden="true"></i>';
const syncLang = () => {
  const l = getLang();
  langBtn.dataset.lang = l;
  langBtn.setAttribute('aria-label', l === 'es' ? 'Switch to English' : 'Cambiar a español');
  $('menu-label').textContent = document.body.classList.contains('menu-open') ? tr('Cerrar', 'Close') : tr('Menú', 'Menu');
  document.querySelector('.skip').textContent = tr('Saltar al contenido', 'Skip to content');
  nightBtn.setAttribute('aria-label', tr('Modo noche', 'Night mode'));
  soundBtn.setAttribute('aria-label', tr('Sonido', 'Sound'));
  $('socials').setAttribute('aria-label', tr('Contacto', 'Contact'));
};
syncLang();
export function toggleLang() { sound.tick(); setLang(getLang() === 'es' ? 'en' : 'es'); }
langBtn.addEventListener('click', toggleLang);
onLang(() => {
  syncLang();
  clock();
  if (!currentKey && currentKey !== '') return;
  if (sheetOn) { const y2 = sheetView.scrollTop; sheetDestroy?.(); sheetView.innerHTML = ''; try { sheetDestroy = mountProject(sheetView, parse()); } catch (err) { console.error(err); } requestAnimationFrame(() => { sheetView.scrollTop = y2; }); return; }
  const route = parse(), y = view.scrollTop;
  try { swap(route); } catch (err) { console.error(err); }
  requestAnimationFrame(() => { view.scrollTop = y; });
  if (!reduced) view.animate([{ opacity: .25, filter: 'blur(3px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
});
// En móvil el botón vive junto a las redes
const mqNarrow = matchMedia('(max-width: 819px)');
// y las redes dentro del desplegable: abajo solo queda la pastilla centrada
// Modo Disaster: su botón va junto al sol/luna
const dzBtn = initDisaster();
const placeNight = () => {
  if (mqNarrow.matches) { $('socials').append(dzBtn, langBtn, nightBtn); $('nav-panel').append($('socials')); }
  else { hud.after(dzBtn, langBtn, nightBtn); $('bar').after($('socials')); }
};
placeNight();
mqNarrow.addEventListener?.('change', placeNight);
addEventListener('keydown', e => {
  if (e.target.closest?.('input,textarea') || e.metaKey || e.ctrlKey) return;
  if (e.key === 'n' || e.key === 'N') toggleNight();
  if (e.key === 'l' || e.key === 'L') toggleLang();
});

// Transición: la lente se cierra desenfocando de fuera hacia dentro y, al abrirse,
// ya estás en la página nueva
const lens = $('lens');
const ease = p => (p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const iris = (from, to, dur) => new Promise(done => {
  if (reduced) { done(); return; }
  const t0 = performance.now();
  const stop = ticker.add(() => {
    const p = Math.min(1, (performance.now() - t0) / dur), k = ease(p);
    const c = from + (to - from) * k; // 0 abierta, 1 cerrada
    lens.style.setProperty('--ir', `${(1 - c) * 125 - 15}%`);
    lens.style.setProperty('--lb', `${(c * 22).toFixed(1)}px`);
    lens.style.opacity = c > .001 ? 1 : 0;
    if (p >= 1) { stop(); done(); }
  });
});
// Continuidad: la portada que tocas viaja hasta ser la cabecera del proyecto
let carry = null;
export function carryTo(hash, rect, src) {
  if (reduced || busy) { location.hash = hash; return; }
  carry = { rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height }, src };
  location.hash = hash;
}
async function carryNav(route, c) {
  const el = document.createElement('div');
  el.className = 'carry';
  el.innerHTML = `<img src="${c.src}" alt="">`;
  Object.assign(el.style, { left: `${c.rect.left}px`, top: `${c.rect.top}px`, width: `${c.rect.width}px`, height: `${c.rect.height}px` });
  document.body.append(el);
  view.classList.add('is-leaving');
  await wait(170);
  try { swap(route); } catch (err) { console.error(err); }
  view.classList.remove('is-leaving');
  view.classList.add('is-carrying');
  const hero = view.querySelector('.p > .m');
  const r = hero?.getBoundingClientRect();
  if (r && r.width) {
    hero.classList.add('is-in', 'is-held');
    const a = el.animate([
      { left: `${c.rect.left}px`, top: `${c.rect.top}px`, width: `${c.rect.width}px`, height: `${c.rect.height}px` },
      { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` },
    ], { duration: 720, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
    requestAnimationFrame(() => view.classList.remove('is-carrying'));
    await a.finished.catch(() => {});
    hero.style.transition = 'none';
    hero.classList.remove('is-held');
    setTimeout(() => { hero.style.transition = ''; }, 400);
  } else view.classList.remove('is-carrying');
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then(() => el.remove()).catch(() => el.remove());
}
// ---------- Prueba v3 · el proyecto se abre en una capa encima ----------
// La página de la que vienes no se desmonta: se queda detrás, desenfocada, y al cerrar vuelves
// exactamente al mismo sitio. La ventana se abre con un zoom desde la portada que tocas (la
// portada viaja hasta ser la cabecera) y al cerrar vuelve a encogerse hasta ella. En el móvil
// también se cierra deslizando hacia abajo desde arriba del todo, como una hoja de iOS.
const sheet = document.createElement('div');
sheet.className = 'layer'; sheet.id = 'layer';
sheet.innerHTML = `<div class="layer__scrim"></div>
  <div class="layer__win">
    <div class="layer__top"><span class="layer__n"></span><b class="layer__t"></b><span class="layer__lay"><button type="button" data-l="carrete" data-cursor-ui>Carrete</button><button type="button" data-l="pagina" data-cursor-ui>Página</button></span><span class="layer__k">ESC</span><button type="button" class="layer__x" data-cursor-ui aria-label="Cerrar"><i></i><i></i></button></div>
    <main class="view view--project layer__view" tabindex="-1"></main>
  </div>`;
view.after(sheet);
const sheetView = sheet.querySelector('.layer__view'), sheetWin = sheet.querySelector('.layer__win');
let sheetOn = false, sheetDestroy = null, under = null, currentHash = location.hash;
export const backHref = world => (sheetOn && under ? under.hash || '#/' : `#/${world}`);
const activeWorld = name => (name === 'project' || ADV.has(name) ? 'advertising' : WORLD_OF[name] || name);
const markWorld = name => document.querySelectorAll('[data-world]').forEach(n => n.classList.toggle('is-active', n.dataset.world === activeWorld(name)));
const sheetHead = route => {
  const p = findProject(route.id), l = PROJECTS[p.world] || [];
  sheet.querySelector('.layer__n').textContent = `${String(l.indexOf(p) + 1).padStart(2, '0')}/${String(l.length).padStart(2, '0')}`;
  sheet.querySelector('.layer__t').textContent = p.title;
};
const EASE = 'cubic-bezier(.22,1,.36,1)';
const R = r => ({ left: r.left, top: r.top, width: r.width, height: r.height, right: r.left + r.width, bottom: r.top + r.height });
const insetOf = (r, w, rad = 12) => `inset(${(r.top - w.top).toFixed(1)}px ${(w.right - r.right).toFixed(1)}px ${(w.bottom - r.bottom).toFixed(1)}px ${(r.left - w.left).toFixed(1)}px round ${rad}px)`;
const insetMid = w => `inset(${(w.height * .1).toFixed(1)}px ${(w.width * .1).toFixed(1)}px ${(w.height * .1).toFixed(1)}px ${(w.width * .1).toFixed(1)}px round 28px)`;
// Cualquier enlace a un proyecto: se guarda su foto y su sitio al tocarlo
let linkOrigin = null;
addEventListener('pointerdown', e => {
  const a = e.target.closest?.('a[href^="#/p/"]');
  if (!a || sheetView.contains(a)) { linkOrigin = null; return; }
  const im = a.querySelector('img');
  linkOrigin = { rect: R((im || a).getBoundingClientRect()), src: im?.currentSrc || im?.src || '' };
}, { capture: true, passive: true });
// La foto que viaja entre la portada y la cabecera
const lit = el => () => !el?.querySelector('video') || el.classList.contains('is-playing') || !!el.querySelector('video.is-lit');
const until = (ok, max) => new Promise(r => { const t0 = performance.now(); const f = () => (ok() || performance.now() - t0 > max ? r() : setTimeout(f, 60)); f(); });
const fly = (src, a, b, dur, fade, ready) => {
  if (!src || !a?.width || !b?.width) return Promise.resolve();
  const el = document.createElement('div');
  el.className = 'carry carry--layer';
  el.innerHTML = `<img src="${src}" alt="">`;
  document.body.append(el);
  const k = (r, rad) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: rad });
  return el.animate([k(a, '12px'), k(b, '4px')], { duration: dur, easing: EASE, fill: 'forwards' }).finished
    .then(() => (ready ? until(ready, 1600) : null))
    .then(() => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fade, fill: 'forwards' }).finished)
    .catch(() => {}).finally(() => el.remove());
};
async function openSheet(route, c) {
  const slot = $('bar-slot');
  const o = c ? { rect: R(c.rect), src: c.src } : linkOrigin;
  linkOrigin = null;
  under = { key: currentKey, hash: currentHash, name: document.body.dataset.route, title: document.title, slot: [...slot.childNodes], hadSlot: $('bar').classList.contains('has-slot'), origin: o };
  fxHide(); setCursorLabel('');
  slot.replaceChildren();
  sheetOn = true;
  view.inert = true;
  sheetHead(route);
  sheetView.className = 'view view--project layer__view';
  sheetView.scrollTop = 0;
  document.body.dataset.route = 'project';
  document.title = `${route.title} — disasterdiego`;
  markWorld('project');
  sheet.classList.add('is-on', 'is-ready');
  try { sheetDestroy = mountProject(sheetView, route); } catch (err) { console.error(err); }
  document.body.classList.add('layer-open');
  requestAnimationFrame(() => sheet.classList.add('is-in'));
  currentKey = route.key;
  if (reduced) return;
  const w = R(sheetWin.getBoundingClientRect());
  const from = o?.rect?.width ? insetOf(o.rect, w) : insetMid(w);
  const hero = sheetView.querySelector('.p > .m');
  const hr = hero && R(hero.getBoundingClientRect());
  if (o?.src && hr?.width) hero.classList.add('is-in', 'is-held');
  sheetView.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 140, easing: 'ease-out', fill: 'backwards' });
  const zoom = sheetWin.animate([{ clipPath: from }, { clipPath: 'inset(0px 0px 0px 0px round 14px)' }], { duration: 760, easing: EASE });
  await Promise.all([zoom.finished.catch(() => {}), o?.src && hr?.width ? fly(o.src, o.rect, hr, 760, 260, lit(hero)) : null]);
  if (hero) { hero.style.transition = 'none'; hero.classList.remove('is-held'); setTimeout(() => { hero.style.transition = ''; }, 300); }
}
async function swapSheet(route) {
  if (!reduced) await sheetView.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-14px)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
  sheetDestroy?.(); sheetDestroy = null;
  sheetView.innerHTML = ''; sheetView.scrollTop = 0;
  sheetHead(route);
  document.title = `${route.title} — disasterdiego`;
  try { sheetDestroy = mountProject(sheetView, route); } catch (err) { console.error(err); }
  sheetView.getAnimations().forEach(a => a.cancel());
  if (under) under.origin = null;
  currentKey = route.key;
  if (!reduced) await sheetView.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: EASE }).finished.catch(() => {});
}
async function closeSheet(instant, how) {
  if (!instant && !reduced) {
    const w = R(sheetWin.getBoundingClientRect());
    const o = under?.origin, hero = sheetView.querySelector('.p > .m');
    const hr = hero && R(hero.getBoundingClientRect());
    const back = o?.rect?.width && sheetView.scrollTop < 40 && hr?.width;
    sheet.classList.remove('is-in');
    document.body.classList.remove('layer-open');
    if (how === 'swipe') {
      await sheetWin.animate([{ transform: sheetWin.style.transform || 'none' }, { transform: `translateY(${innerHeight}px)` }], { duration: 380, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' }).finished.catch(() => {});
    } else {
      if (back) hero.classList.add('is-held');
      sheetView.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: back ? 140 : 0, fill: 'forwards' });
      await Promise.all([
        sheetWin.animate([{ clipPath: 'inset(0px 0px 0px 0px round 14px)' }, { clipPath: back ? insetOf(o.rect, w) : insetMid(w) }], { duration: back ? 620 : 420, easing: back ? EASE : 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {}),
        back ? fly(o.src, hr, o.rect, 620, 160) : null,
        back ? null : sheetWin.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' }).finished.catch(() => {}),
      ]);
    }
  }
  sheetDestroy?.(); sheetDestroy = null;
  sheetView.innerHTML = '';
  sheetWin.getAnimations().forEach(a => a.cancel()); sheetView.getAnimations().forEach(a => a.cancel());
  sheetWin.style.transform = '';
  sheet.classList.remove('is-ready', 'is-in', 'is-on');
  document.body.classList.remove('layer-open');
  const slot = $('bar-slot');
  slot.replaceChildren(...under.slot);
  $('bar').classList.toggle('has-slot', under.hadSlot);
  document.body.dataset.route = under.name;
  document.title = under.title;
  markWorld(under.name);
  view.inert = false;
  currentKey = under.key;
  sheetOn = false; under = null;
  view.focus({ preventScroll: true });
}
// Móvil: deslizar hacia abajo desde arriba del todo cierra la hoja (como en iOS)
{
  let y0 = null, t0 = 0, dy = 0, pulling = false;
  sheetView.addEventListener('touchstart', e => { if (sheetView.scrollTop <= 0 && e.touches.length === 1) { y0 = e.touches[0].clientY; t0 = performance.now(); dy = 0; pulling = false; } else y0 = null; }, { passive: true });
  sheetView.addEventListener('touchmove', e => {
    if (y0 === null) return;
    dy = e.touches[0].clientY - y0;
    if (!pulling && dy > 8 && sheetView.scrollTop <= 0) pulling = true;
    if (!pulling) { if (dy < 0) y0 = null; return; }
    e.preventDefault();
    const d = Math.max(0, dy);
    sheetWin.style.transform = `translateY(${d}px)`;
    sheet.querySelector('.layer__scrim').style.opacity = String(1 - Math.min(1, d / 500));
  }, { passive: false });
  sheetView.addEventListener('touchend', () => {
    if (y0 === null || !pulling) { y0 = null; return; }
    const v = dy / Math.max(1, performance.now() - t0);
    sheet.querySelector('.layer__scrim').style.opacity = '';
    y0 = null; pulling = false;
    if (dy > 120 || v > .55) { closeHow = 'swipe'; location.hash = under?.hash || '#/'; }
    else sheetWin.animate([{ transform: sheetWin.style.transform }, { transform: 'translateY(0)' }], { duration: 380, easing: EASE }).finished.then(() => { sheetWin.style.transform = ''; }).catch(() => {});
  });
}
let closeHow = '';
// Carrete / Página dentro de la ventana: reenvía al conmutador del proyecto (que queda oculto)
const syncLay = () => { const on = document.querySelector('#bar-slot .switch--p .is-active')?.dataset.layout; sheet.querySelectorAll('.layer__lay button').forEach(b => b.classList.toggle('is-active', b.dataset.l === on)); };
sheet.querySelector('.layer__lay').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; document.querySelector(`#bar-slot [data-layout="${b.dataset.l}"]`)?.click(); setTimeout(syncLay, 30); });
new MutationObserver(syncLay).observe($('bar-slot'), { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
sheet.querySelector('.layer__x').addEventListener('click', () => { if (sheetOn) location.hash = under.hash || '#/'; });
sheet.querySelector('.layer__scrim').addEventListener('click', () => { if (sheetOn) location.hash = under.hash || '#/'; });
addEventListener('keydown', e => { if (e.key === 'Escape' && sheetOn && !document.body.classList.contains('lb-open')) location.hash = under.hash || '#/'; });

async function navigate() {
  const route = parse();
  if (route.key === currentKey) { currentHash = location.hash; return; }
  if (busy) { queued = true; return; }
  busy = true;
  sound.shutter();
  const done = () => { currentHash = location.hash; busy = false; if (queued) { queued = false; navigate(); } };
  // Capas: abrir, cambiar de proyecto dentro, cerrar volviendo atrás o salir a otra sección
  if (route.name === 'project' && !sheetOn && currentKey !== null && document.body.dataset.route !== 'project') {
    const c = carry; carry = null;
    await openSheet(route, c);
    done(); return;
  }
  if (sheetOn && route.name === 'project') { carry = null; await swapSheet(route); done(); return; }
  if (sheetOn && route.key === under.key) { carry = null; const h = closeHow; closeHow = ''; await closeSheet(false, h); done(); return; }
  if (sheetOn) await closeSheet(true);
  if (carry && route.name === 'project') {
    const c = carry; carry = null;
    await carryNav(route, c);
    view.focus({ preventScroll: true });
    currentHash = location.hash;
    busy = false;
    if (queued) { queued = false; navigate(); }
    return;
  }
  carry = null;
  await iris(0, 1, 300);
  try { swap(route); } catch (err) { console.error(err); }
  view.classList.add('is-entering');
  setTimeout(() => view.classList.remove('is-entering'), 520);
  await iris(1, 0, 440);
  view.focus({ preventScroll: true });
  currentHash = location.hash;
  busy = false;
  if (queued) { queued = false; navigate(); }
}
addEventListener('hashchange', navigate);

// ---------- Arranque ----------
// Carga (ronda 13, js/intro.js): la cara de puntos se construye, se va a la izquierda, se
// escribe el nombre, una rueda carga y el iris de los cambios de página abre la web.
// Si ya se vio en esta sesión, corta.
async function boot() {
  let seen = false;
  try { seen = sessionStorage.getItem('dd-seen') === '1'; sessionStorage.setItem('dd-seen', '1'); } catch {}
  // Con la fuente lista se mide bien el nombre (sin esperar más de lo justo)
  await Promise.race([document.fonts.load("400 40px 'Syne Mono'").catch(() => {}), wait(seen ? 500 : 250)]);
  // Sin cursor durante toda la carga (estropeaba la animación)
  document.body.classList.add('is-intro');
  // Prueba v3: varias intros para comparar (?intro=polvo | desastre | enfoque | original);
  // sin elegir, Polvo. Si eliges una en el panel, se ve entera siempre.
  const INTROS = { polvo: introPolvo, desastre: introDesastre, enfoque: introEnfoque, original: runIntro, boxhead: runBoxIntro };
  const iq = QS3.get('intro');
  const which = INTROS[iq] ? iq : 'polvo';
  mountTestbar(which);
  const t0 = performance.now();
  await INTROS[which]({
    quick: iq === 'quick' || (seen && !INTROS[iq]),
    model: HOME3 || 'cara',
    target: () => document.querySelector('#view .bxf')?.getBoundingClientRect(),
    ready: () => !document.querySelector('#view .rl') || document.querySelector('#view .rl.is-ready') || performance.now() - t0 > 9000,
    mount() { swap(parse()); initFx($('fx')); },
    open() {
      document.body.classList.remove('is-loading');
      document.body.classList.add('is-revealing');
      sound.shutter?.();
    },
  });
  document.body.classList.remove('is-intro');
  view.focus({ preventScroll: true });
  await wait(700);
  document.body.classList.remove('is-revealing');
}
boot();
