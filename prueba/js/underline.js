// Prueba v3 · ronda 3. Subrayado azul neón que va «subrayando por donde pasa» el ratón, en
// cualquier texto de la web (menús, botones, titulares, párrafos, etiquetas…).
// · Texto normal: la línea que tienes debajo del cursor se subraya desde donde entraste hasta
//   donde llegas; al irte, el trazo se apaga solo.
// · Enlaces y botones: se subraya la etiqueta entera, dibujándose de izquierda a derecha, y se
//   recoge al salir.
// Solo con ratón (en el móvil no hay «pasar por encima»). No toca el HTML de la página: los
// trazos van en una capa aparte por encima de todo, sin capturar clics.
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (fine) {
  const layer = document.createElement('div');
  layer.className = 'ul';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  const SKIP = 'input, textarea, select, [contenteditable], .ul, canvas, svg, .ld, script, style';
  const LINKS = 'a, button, [role="button"], label, summary, .nav__link, [data-cursor-ui]';
  // Altura del subrayado dentro de la caja de cada línea (Syne Mono: base al 77 % de la caja; un
  // pelo por debajo de la base)
  const Y = .885;

  let px = -1, py = -1, raf = 0;
  const free = new Map();      // trazos sueltos por línea de texto
  let link = null;             // { el, bars: [] } del enlace o botón bajo el cursor

  const caret = (x, y) => {
    if (document.caretPositionFromPoint) {
      const c = document.caretPositionFromPoint(x, y);
      return c && { node: c.offsetNode, off: c.offset };
    }
    const r = document.caretRangeFromPoint?.(x, y);
    return r && { node: r.startContainer, off: r.startOffset };
  };
  const visible = el => {
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && +cs.opacity > .15;
  };
  // El carácter que hay justo debajo del cursor (o nada si estás entre líneas o en un hueco)
  const charAt = (x, y) => {
    const c = caret(x, y);
    if (!c || c.node?.nodeType !== 3 || !c.node.data.trim()) return null;
    const el = c.node.parentElement;
    if (!el || el.closest(SKIP)) return null;
    const rg = document.createRange();
    for (const o of [c.off, c.off - 1]) {
      if (o < 0 || o >= c.node.data.length || !c.node.data[o].trim()) continue;
      rg.setStart(c.node, o); rg.setEnd(c.node, o + 1);
      const r = rg.getBoundingClientRect();
      if (r.width && x >= r.left - 3 && x <= r.right + 3 && y >= r.top - 1 && y <= r.bottom + 1) return { node: c.node, el, r };
    }
    return null;
  };

  const bar = cls => { const b = document.createElement('i'); b.className = cls; layer.append(b); return b; };
  const place = (b, l, y, w) => { b.style.transform = `translate3d(${l.toFixed(1)}px,${y.toFixed(1)}px,0)`; b.style.width = `${Math.max(0, w).toFixed(1)}px`; };

  // Enlaces y botones: la etiqueta entera, línea a línea
  const linkLines = el => {
    const rg = document.createRange();
    rg.selectNodeContents(el);
    const lines = [];
    for (const r of rg.getClientRects()) {
      if (r.width < 2 || r.height < 4) continue;
      const k = lines.find(L => Math.abs(L.bottom - r.bottom) < 4);
      if (k) { k.left = Math.min(k.left, r.left); k.right = Math.max(k.right, r.right); k.top = Math.min(k.top, r.top); }
      else lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    }
    return lines;
  };
  const dropLink = () => {
    if (!link) return;
    link.bars.forEach(b => { b.classList.add('is-out'); setTimeout(() => b.remove(), 500); });
    link = null;
  };
  const setLink = el => {
    if (link?.el === el) return;
    dropLink();
    const lines = linkLines(el);
    if (!lines.length) return;
    link = { el, bars: lines.map((L, i) => {
      const b = bar('ul__b ul__b--link');
      place(b, L.left, L.top + (L.bottom - L.top) * Y, L.right - L.left);
      b.style.transitionDelay = `${i * 60}ms`;
      requestAnimationFrame(() => b.classList.add('is-on'));
      return b;
    }) };
  };

  // Texto suelto: un trazo por línea que crece por donde pasas
  const touch = h => {
    const key = h.node;
    const lineY = h.r.top + h.r.height * Y;
    let s = free.get(key);
    if (s && Math.abs(s.y - lineY) > 2) { fade(s); s = null; }
    if (!s) {
      s = { b: bar('ul__b'), x0: h.r.left, x1: h.r.right, y: lineY };
      free.set(key, s);
      if (!reduced) s.b.style.transition = 'none';
      place(s.b, s.x0, s.y, s.x1 - s.x0);
      requestAnimationFrame(() => { s.b.style.transition = ''; s.b.classList.add('is-on'); });
    } else {
      s.x0 = Math.min(s.x0, h.r.left); s.x1 = Math.max(s.x1, h.r.right);
      place(s.b, s.x0, s.y, s.x1 - s.x0);
    }
    clearTimeout(s.t);
    s.t = setTimeout(() => fade(s), 900);
  };
  const fade = s => {
    clearTimeout(s.t);
    for (const [k, v] of free) if (v === s) free.delete(k);
    s.b.classList.add('is-fade');
    setTimeout(() => s.b.remove(), 700);
  };
  const clearAll = () => { [...free.values()].forEach(fade); dropLink(); };

  const run = () => {
    raf = 0;
    if (px < 0) return;
    const over = document.elementFromPoint(px, py);
    const lk = over?.closest?.(LINKS);
    if (lk && !lk.closest(SKIP) && visible(lk) && lk.textContent.trim()) {
      setLink(lk);
      return;
    }
    dropLink();
    const h = charAt(px, py);
    if (h && visible(h.el)) touch(h);
  };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(run);
  }, { passive: true });
  // Al hacer scroll o cambiar de página los trazos ya no casan con el texto: fuera
  addEventListener('scroll', clearAll, { passive: true, capture: true });
  addEventListener('wheel', clearAll, { passive: true });
  addEventListener('hashchange', clearAll);
  document.addEventListener('pointerleave', () => { px = -1; clearAll(); });
}
