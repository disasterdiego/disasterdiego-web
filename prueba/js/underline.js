// Prueba v3 · ronda 4. Marcador azul: un bloque que pasa por detrás de la palabra que tienes
// debajo del ratón (como el marcador amarillo del laboratorio de tipos, ahora en azul), en
// cualquier texto de la web. En enlaces, botones y menús marca la etiqueta entera.
// · Se dibuja de izquierda a derecha letra a letra y, al irte, se recoge hacia la derecha.
// · Va con la API de resaltado del navegador (::highlight): pinta detrás del texto, en su
//   sitio, sin tocar el HTML y sin moverse al hacer scroll.
// Solo con ratón (en el móvil no hay «pasar por encima»).
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (fine && window.CSS?.highlights && window.Highlight) {
  const HL = new Highlight();
  CSS.highlights.set('dd-mark', HL);

  const SKIP = 'input, textarea, select, [contenteditable], canvas, svg, .ld, script, style, .cursor';
  const LINKS = 'a, button, [role="button"], label, summary, [data-cursor-ui]';
  const WORD = /[\p{L}\p{N}'’&@#.\-]/u;

  let px = -1, py = -1, raf = 0, loop = 0;
  let cur = null;          // { key, nodes, n, a, b, out }
  const leaving = [];      // los que se están recogiendo

  const caret = (x, y) => {
    if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); return c && { node: c.offsetNode, off: c.offset }; }
    const r = document.caretRangeFromPoint?.(x, y);
    return r && { node: r.startContainer, off: r.startOffset };
  };
  const visible = el => { const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && +cs.opacity > .15; };
  const textNodes = el => {
    const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t = w.nextNode(); t; t = w.nextNode()) if (t.data.trim() && t.parentElement && !t.parentElement.closest(SKIP)) out.push({ node: t, from: 0, to: t.data.length });
    return out;
  };
  // La palabra bajo el cursor (o nada si estás en un hueco)
  const wordAt = (x, y) => {
    const c = caret(x, y);
    if (!c || c.node?.nodeType !== 3) return null;
    const t = c.node, s = t.data;
    if (!t.parentElement || t.parentElement.closest(SKIP)) return null;
    let i = Math.min(c.off, s.length - 1);
    if (i < 0) return null;
    if (!WORD.test(s[i]) && i > 0 && WORD.test(s[i - 1])) i--;
    if (!WORD.test(s[i])) return null;
    let a = i, b = i + 1;
    while (a > 0 && WORD.test(s[a - 1])) a--;
    while (b < s.length && WORD.test(s[b])) b++;
    const rg = document.createRange(); rg.setStart(t, a); rg.setEnd(t, b);
    const r = rg.getBoundingClientRect();
    if (!(x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 1 && y <= r.bottom + 1)) return null;
    return { key: `${a}`, owner: t, nodes: [{ node: t, from: a, to: b }] };
  };
  // Rango desde el carácter a hasta el b contando a lo largo de varios nodos de texto
  const sub = (nodes, a, b) => {
    const rg = document.createRange();
    let acc = 0, started = false;
    for (const N of nodes) {
      const len = N.to - N.from;
      if (!started && a <= acc + len) { rg.setStart(N.node, N.from + (a - acc)); started = true; }
      if (started && b <= acc + len) { rg.setEnd(N.node, N.from + (b - acc)); return rg; }
      acc += len;
    }
    const L = nodes[nodes.length - 1]; rg.setEnd(L.node, L.to);
    return rg;
  };
  const make = (owner, key, nodes) => ({ owner, key, nodes, n: nodes.reduce((s, N) => s + N.to - N.from, 0), a: 0, b: reduced ? 1e9 : 0 });
  const same = (e, owner, key) => e && e.owner === owner && e.key === key;
  const release = () => { if (cur) { leaving.push(cur); cur = null; } };

  const tick = () => {
    loop = 0;
    HL.clear();
    // Velocidad: cada palabra tarda lo mismo en marcarse (más o menos), aunque sea larga
    if (cur) {
      cur.b = Math.min(cur.n, cur.b + Math.max(1.2, cur.n / 9));
      HL.add(sub(cur.nodes, 0, cur.b));
    }
    for (let i = leaving.length - 1; i >= 0; i--) {
      const e = leaving[i];
      e.b = Math.min(e.n, e.b);
      e.a = Math.min(e.b, e.a + Math.max(1.4, e.n / 7));
      if (e.a >= e.b || reduced) { leaving.splice(i, 1); continue; }
      HL.add(sub(e.nodes, e.a, e.b));
    }
    if ((cur && cur.b < cur.n) || leaving.length) loop = requestAnimationFrame(tick);
  };
  const kick = () => { if (!loop) loop = requestAnimationFrame(tick); };

  const run = () => {
    raf = 0;
    if (px < 0) return;
    const over = document.elementFromPoint(px, py);
    const lk = over?.closest?.(LINKS);
    if (lk && !lk.closest(SKIP) && visible(lk) && lk.textContent.trim()) {
      if (!same(cur, lk, 'link')) { const nodes = textNodes(lk); if (nodes.length) { release(); cur = make(lk, 'link', nodes); } }
      kick(); return;
    }
    const w = wordAt(px, py);
    if (w && visible(w.owner.parentElement)) {
      if (!same(cur, w.owner, w.key)) { release(); cur = make(w.owner, w.key, w.nodes); }
    } else release();
    kick();
  };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(run);
  }, { passive: true });
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(run); }, { passive: true, capture: true });
  addEventListener('hashchange', () => { cur = null; leaving.length = 0; HL.clear(); });
  document.addEventListener('pointerleave', () => { px = -1; release(); kick(); });
}
