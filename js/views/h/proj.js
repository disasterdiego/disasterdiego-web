// Base de las diez vistas de Proyecto del Lab: lee un caso de data.js y lo deja listo
// (piezas, capítulos, frases, ficha) para contarlo de diez maneras. Nada se inventa:
// solo se usan los textos y piezas que ya tiene el proyecto. Cada vista puede cambiar de
// caso con ‹ › sin salir.
import { PROJECTS } from '../../data.js';
import { opt, esc, isOwnVideo } from '../../lib.js';
import { pad, posterOf } from './kit.js';

const LIST = PROJECTS.advertising;
const isVid = u => /\.mp4($|\?)/i.test(u || '');
const ratio = r => { if (!r) return 16 / 9; const [a, b] = String(r).split('/').map(Number); return a && b ? a / b : 16 / 9; };
export function build(p) {
  const i = LIST.indexOf(p), medias = [], chapters = [{ title: p.title, at: 0 }], extra = [];
  const add = (m, r) => {
    const u = m?.url; if (!u || /^(EMBED|IFRAME|PREMIOS):/.test(u) || /youtu/.test(u)) return;
    const own = isOwnVideo(u);
    if (isVid(u) && !own) return;                      // vídeos de relleno: fuera
    if (medias.some(x => x.url === u)) return;
    medias.push({ url: u, kind: own ? 'video' : 'image', ratio: ratio(m.ratio || r), label: m.label || '',
      src: own ? posterOf(u, 1400) : /\.gif$/i.test(u) ? u : opt(u, 1600), thumb: own ? posterOf(u, 520) : /\.gif$/i.test(u) ? u : opt(u, 520) });
  };
  add(p.hero);
  for (const b of p.blocks || []) {
    if (b.k === 'media') add(b); else if (b.k === 'grid') b.items.forEach(m => add(m, b.ratio)); else if (b.k === 'print') add(b.media);
    else if (b.k === 'heading') chapters.push({ title: b.text, at: medias.length });
    else if (b.k === 'text') extra.push(b.a, b.b);
  }
  const blocks = [['Qué es', p.desc1], ['El reto', p.info1], ['Dirección de arte', p.desc2], ['Producción', p.info2], ...extra.filter(Boolean).map((t, k) => [chapters[chapters.length - 1]?.title || `Parte ${k + 2}`, t]), ['Notas', [p.foot1, p.foot2].filter(Boolean).join(' ')]].filter(b => b[1]);
  const sentences = blocks.flatMap(b => b[1].split(/(?<=[.!?…])\s+/)).map(s => s.trim()).filter(s => s.length > 8);
  return { p, i, n: pad(i + 1), total: pad(LIST.length), id: p.id, title: p.title, head: (p.headerTitle || p.title).replace(/<br\s*\/?>/g, ' '), cat: p.cat || '', date: p.date || '',
    client: p.client || '', role: p.role || '', medias, chapters: chapters.filter((c, k) => k === 0 || c.at < medias.length), blocks, sentences,
    videos: medias.filter(m => m.kind === 'video').length, href: `#/p/${p.id}`, next: LIST[(i + 1) % LIST.length], prev: LIST[(i - 1 + LIST.length) % LIST.length] };
}
const KEY = 'lab-proyecto';
const current = () => { let id = 'monidero'; try { id = sessionStorage.getItem(KEY) || id; } catch {} return LIST.find(p => p.id === id) || LIST[0]; };
// Envuelve una vista: monta el caso actual y la vuelve a montar al cambiar de caso
export function withProject(inner) {
  return root => {
    let off = null;
    const go = p => { try { sessionStorage.setItem(KEY, p.id); } catch {} off?.(); mount(); };
    const mount = () => {
      const c = build(current());
      off = inner(root, c, { next: () => go(c.next), prev: () => go(c.prev) });
      const host = root.querySelector('#hx');
      host?.insertAdjacentHTML('beforeend', `<p class="pk__sw"><button type="button" data-d="-1" data-cursor-ui aria-label="Caso anterior">‹</button><span><b>${c.n}</b> / ${c.total} · ${esc(c.title)}</span><button type="button" data-d="1" data-cursor-ui aria-label="Caso siguiente">›</button></p>`);
      host?.querySelector('.pk__sw').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { e.stopPropagation(); go(+b.dataset.d > 0 ? c.next : c.prev); } });
    };
    mount();
    return () => off?.();
  };
}
export const mediaTag = (m, cls = '') => (m.kind === 'video'
  ? `<video class="${cls}" src="${m.url}" poster="${m.src}" muted loop playsinline preload="metadata" crossorigin="anonymous"></video>`
  : `<img class="${cls}" src="${m.src}" alt="" draggable="false" loading="lazy" crossorigin="anonymous">`);
export { esc, pad };
