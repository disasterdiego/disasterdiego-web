// 14/12/2026 · Arranque del 3D de JMM. Si el navegador lo permite (Chrome, Edge, Firefox,
// Safari 17+), el 3D se monta y se pinta en su propio hilo (w3d.js): la página no se para
// nunca, ni al cargarlo ni al girarlo. Si no, se monta como antes, en la propia página.
const FREE = !!(window.OffscreenCanvas && window.Worker && HTMLCanvasElement.prototype.transferControlToOffscreen) && !/[?&]hilo=no/.test(location.search);
window.RUN3D = (el, kind, { ready, turn, label }) => {
  const dpr = Math.min(devicePixelRatio, 1.5);
  const fail = () => { const c = el.querySelector('.cue'); if (c) c.textContent = 'Tu navegador no puede mostrar el 3D'; };
  const inPage = () => {
    const s = document.createElement('script');
    s.src = 'v2/trofeo3d.js';
    s.onload = () => { const o = { base: 'v2/', dpr }; if (turn) o.turn = turn; (kind === 'caja' ? JMM3D.caja(el, o) : JMM3D.mount(el, o)).then(ready).catch(fail); };
    s.onerror = fail;
    document.head.append(s);
  };
  if (!FREE) return inPage();
  const c = document.createElement('canvas');
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
  c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', label);
  let w, off;
  try { off = c.transferControlToOffscreen(); w = new Worker('w3d.js'); } catch { return inPage(); }
  el.append(c);
  let dead = false;
  const back = () => { if (dead) return; dead = true; w.terminate(); c.remove(); inPage(); };
  w.onmessage = ({ data: d }) => {
    if (d.ready) ready();
    else if (d.cursor) c.style.cursor = d.cursor;
    else if (d.turn != null) turn && turn(d.turn);
    else if (d.error) back();
  };
  w.onerror = back;
  w.postMessage({ init: 1, kind, canvas: off, w: el.clientWidth, h: el.clientHeight, dpr, reduced: matchMedia('(prefers-reduced-motion:reduce)').matches }, [off]);
  new ResizeObserver(() => w.postMessage({ size: 1, w: el.clientWidth, h: el.clientHeight })).observe(el);
  new IntersectionObserver(([e]) => w.postMessage({ vis: e.isIntersecting })).observe(el);
  // El ratón y el dedo se quedan aquí y se le pasan al hilo del 3D
  let down = false;
  const fwd = e => { const r = c.getBoundingClientRect(); w.postMessage({ ev: { type: e.type, clientX: e.clientX - r.left, clientY: e.clientY - r.top, pointerId: e.pointerId, pointerType: e.pointerType, button: e.button } }); };
  c.addEventListener('pointerdown', e => { down = true; try { c.setPointerCapture(e.pointerId); } catch {} fwd(e); });
  c.addEventListener('pointermove', e => { if (down) fwd(e); });
  for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, e => { down = false; fwd(e); });
  c.addEventListener('keydown', e => { if (/^Arrow/.test(e.key)) { e.preventDefault(); w.postMessage({ ev: { type: 'keydown', key: e.key } }); } });
};
// En su propio hilo no molesta: se monta solo, sin esperar a que pases el ratón por encima
window.RUN3D.free = FREE;
