// SUAVE: el scroll vertical de siempre (proyecto, About, Lab) con la inercia del resto de
// la web. La rueda no mueve la página a saltos: empuja un destino y la posición lo persigue.
// El scroll sigue siendo nativo (barra, teclado, anclas y lectores funcionan igual).
import { ticker, damp, clamp, reduced, finePointer } from './lib.js';

export function smoothScroll(el, { stiffness = 9.5 } = {}) {
  if (reduced || !finePointer) return () => {};
  let target = el.scrollTop, pos = target, on = false, wrote = -1;
  const max = () => el.scrollHeight - el.clientHeight;
  const onWheel = e => {
    if (e.ctrlKey || e.defaultPrevented || el.dataset.layout === 'carrete') return;
    // Un iframe o una zona con su propio scroll se quedan con la rueda
    if (e.target.closest?.('iframe, [data-own-scroll]')) return;
    e.preventDefault();
    if (!on) { target = pos = el.scrollTop; on = true; }
    target = clamp(target + e.deltaY * (e.deltaMode === 1 ? 32 : 1), 0, max());
  };
  // Si algo más mueve la página (teclado, barra, un salto), se respeta
  const onScroll = () => { if (Math.abs(el.scrollTop - wrote) > 2) { on = false; target = pos = el.scrollTop; } };
  el.addEventListener('wheel', onWheel, { passive: false });
  el.addEventListener('scroll', onScroll, { passive: true });
  const stop = ticker.add(dt => {
    if (!on) return;
    pos = damp(pos, target, stiffness, dt);
    if (Math.abs(target - pos) < .35) { pos = target; on = false; }
    el.scrollTop = pos;
    wrote = el.scrollTop;
  });
  return {
    to(y) { target = clamp(y, 0, max()); if (!on) { pos = el.scrollTop; on = true; } },
    destroy() { stop(); el.removeEventListener('wheel', onWheel); el.removeEventListener('scroll', onScroll); },
  };
}
