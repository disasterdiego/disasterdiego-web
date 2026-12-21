// ANALÍTICA PROPIA (21/12/2026). Sin cookies y sin guardar nada en el navegador del visitante: un
// número al azar que vive solo mientras la pestaña está abierta agrupa lo que hace en esa visita.
// Los datos van a la propia web (/api/e, una función de Cloudflare Pages) y se ven en /panel/.
// No ralentiza: arranca cuando la página ya ha cargado y manda en tandas, en segundo plano
// (sendBeacon), cada 15 s o al salir. Tus propias visitas no cuentan: ?yo=1 (o entrar al panel)
// marca tu navegador; ?yo=0 lo desmarca.
const KEY = 'dd-yo';
const qs = new URLSearchParams(location.search);
try {
  if (qs.get('yo') === '1') localStorage.setItem(KEY, '1');
  if (qs.get('yo') === '0') localStorage.removeItem(KEY);
} catch {}
const me = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();
const bot = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly|whatsapp/i.test(navigator.userAgent) || navigator.webdriver;

// En local solo cuenta con ?stats=1 (para probarla)
if (!me && !bot && (location.protocol === 'https:' || qs.has('stats'))) start();

function start() {
  const sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const q = [];
  let route = '', t0 = performance.now(), depth = 0, sent = 0, prev = '';
  const TITLED = () => / — disasterdiego$/.test(document.title);
  const now = () => Date.now();
  const push = e => { q.push({ ts: now(), r: route, ...e }); if (q.length > 40) flush(); };
  const routeOf = () => (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0].slice(0, 80);

  // Hasta dónde baja: el elemento con scroll más largo de la vista actual
  const measure = () => {
    let best = 0;
    for (const el of [document.scrollingElement, ...document.querySelectorAll('#view, #view > *, #view > * > *, .layer__view')]) {
      if (!el) continue;
      const span = el.scrollHeight - el.clientHeight;
      if (span > 40) best = Math.max(best, Math.min(1, (el.scrollTop + el.clientHeight) / el.scrollHeight));
    }
    depth = Math.max(depth, best);
  };

  const leave = () => {
    if (!route || t0 == null) return;
    measure();
    push({ t: 'leave', v: Math.round(performance.now() - t0), d: Math.round(depth * 100) });
    t0 = null;
  };
  const view = () => {
    const r = routeOf();
    if (r === route) return;
    leave();
    route = r; t0 = performance.now(); depth = 0;
    // La web cambia el título al acabar la transición: se espera a que sea el de esta ruta (hasta
    // 3 s). La Home no lleva « — disasterdiego» al final; el resto, sí. La hora es la del cambio de ruta
    // De un proyecto a otro pasa un instante por el de la sección: el título tiene que quedarse quieto
    // 0,4 s
    const ts = now(), at = performance.now(), first = !prev;
    let seen = '', since = 0;
    const ok = () => (r === 'home' ? !TITLED() : TITLED() && (first || document.title !== prev));
    const take = () => {
      if (route !== r) return;
      if (document.title !== seen) { seen = document.title; since = performance.now(); }
      if ((!ok() || performance.now() - since < 400) && performance.now() - at < 3000) return setTimeout(take, 120);
      prev = document.title;
      push({ ts, t: 'view', k: (TITLED() ? document.title.replace(/ — disasterdiego$/, '') : 'Home').slice(0, 80) });
    };
    take();
  };

  // Clics: posición en la pantalla (para el mapa de calor) y qué se tocó
  addEventListener('click', e => {
    const el = e.target.closest?.('a, button, [data-cursor-ui], figure, canvas') || e.target;
    const a = el.closest?.('a');
    const href = a?.getAttribute('href') || '';
    const out = /^(mailto:|https?:)/.test(href) && !href.includes(location.host);
    // Qué se tocó, como lo ve la gente: la etiqueta que sigue al cursor (los proyectos del reel, el
    // cilindro…), el texto del botón o enlace, o su nombre accesible. Si no hay nada legible, solo
    // cuenta para el mapa de calor
    const lab = document.body.classList.contains('cursor-label') && document.querySelector('.cursor__label')?.textContent;
    const ui = el.closest?.('a, button, [role="button"]');
    let k = (lab || ui?.getAttribute('aria-label') || ui?.getAttribute('title') || ui?.textContent || '').replace(/\s+/g, ' ').replace(/\s*↗$/, '').trim().slice(0, 50);
    if (out) k = href.startsWith('mailto:') ? 'Mail' : new URL(href).hostname.replace(/^www\./, '');
    push({ t: out ? 'out' : 'click', k, x: +(e.clientX / innerWidth).toFixed(4), y: +(e.clientY / innerHeight).toFixed(4) });
  }, { capture: true, passive: true });

  // Vídeos que se ven con sonido (los bucles mudos de fondo no cuentan)
  const seenV = new Set();
  const onPlay = e => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement) || v.muted || v.paused) return;
    const k = (v.currentSrc || v.src || '').split('/').pop().split('?')[0];
    if (!k || seenV.has(route + k)) return;
    seenV.add(route + k);
    push({ t: 'video', k: k.slice(0, 80) });
  };
  document.addEventListener('play', onPlay, true);
  document.addEventListener('volumechange', onPlay, true);

  const body = () => JSON.stringify({
    sid, ev: q.splice(0),
    // El contexto va solo en la primera tanda
    ...(sent++ ? {} : { ref: document.referrer.slice(0, 200), utm: qs.get('utm_source') || qs.get('ref') || '', lang: navigator.language, sw: screen.width, sh: screen.height, vw: innerWidth, vh: innerHeight, dark: matchMedia('(prefers-color-scheme: dark)').matches ? 1 : 0 }),
  });
  function flush(beat) {
    if (!q.length && !beat) return;
    if (beat && !q.length) q.push({ ts: now(), r: route, t: 'hb' });
    const b = body();
    if (!(navigator.sendBeacon && navigator.sendBeacon('/api/e', new Blob([b], { type: 'application/json' })))) {
      fetch('/api/e', { method: 'POST', body: b, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {});
    }
  }

  const go = () => {
    view();
    addEventListener('hashchange', view);
    setInterval(measure, 2000);
    // Latido cada 15 s mientras la pestaña se ve: así el panel sabe quién está dentro ahora
    setInterval(() => { if (document.visibilityState === 'visible') flush(true); }, 15000);
    // Al irse a otra pestaña se apunta el tiempo que lleva; al volver sigue contando en la misma página
    addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { leave(); flush(); } else t0 = performance.now(); });
    // Al cerrar: «me voy», para que el panel la quite de «Ahora mismo» al momento
    addEventListener('pagehide', () => { leave(); push({ t: 'bye' }); flush(); });
    setTimeout(() => flush(true), 1500);
  };
  if (document.readyState === 'complete') setTimeout(go, 300);
  else addEventListener('load', () => setTimeout(go, 300), { once: true });
}
