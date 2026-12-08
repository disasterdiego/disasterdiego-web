// Base de las diez vistas de Advertising del Lab: la lista de campañas con lo que cada
// vista necesita (portada, fotogramas, vídeo si es propio), el rótulo común y la apertura
// del proyecto con la portada viajando.
import { PROJECTS } from '../../data.js';
import { carryTo } from '../../main.js';
import { opt, loadImage, texture, esc } from '../../lib.js';
import { pad, posterOf } from './kit.js';

const isVid = u => /\.mp4($|\?)/i.test(u || '');
const MONTHS = { JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5, JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11 };
export const ADS = PROJECTS.advertising.map((p, i) => {
  const urls = [];
  const add = m => { if (m?.url && !m.url.startsWith('EMBED') && !/youtu/.test(m.url)) urls.push(m.url); };
  add(p.hero);
  for (const b of p.blocks || []) { if (b.k === 'media') add(b); else if (b.k === 'grid') b.items.forEach(add); else if (b.k === 'print') add(b.media); }
  const [mm, yy] = (p.date || '').split(' ');
  return {
    p, i, n: pad(i + 1), id: p.id, title: p.title, cat: p.cat || '', date: p.date || '', client: p.client || '',
    when: (+yy || 2026) * 12 + (MONTHS[mm] ?? 0),
    cover: opt(p.cover, 1400), mid: opt(p.cover, 760), href: `#/p/${p.id}`,
    // Solo es «spot» el vídeo propio alojado en Cloudinary; el resto de vídeos son de relleno
    video: isVid(p.hero?.url) && p.hero.url.includes('cloudinary') ? p.hero.url : null,
    frames: [...new Set(urls.filter(u => !/\.gif$/i.test(u)).map(u => (isVid(u) ? (u.includes('cloudinary') ? posterOf(u, 700) : null) : opt(u, 700))).filter(Boolean))].slice(0, 12),
  };
});
export const N = ADS.length;

export const metaHTML = (cls = '') => `<div class="av__meta ${cls}" id="av-meta">
  <p class="av__n"><b id="av-n">01</b><i>/ ${pad(N)}</i></p>
  <h2 class="av__t display" id="av-t"></h2>
  <p class="av__d"><span id="av-c"></span><span id="av-w"></span><a id="av-go" href="#/advertising" data-cursor-ui>Abrir →</a></p>
</div>`;
export function meta(el) {
  const g = s => el.querySelector(s), n = g('#av-n'), t = g('#av-t'), c = g('#av-c'), w = g('#av-w'), go = g('#av-go'), box = g('#av-meta');
  let cur = -1;
  return { box, set(i) { if (i === cur || !ADS[i]) return; cur = i; const a = ADS[i]; n.textContent = a.n; t.textContent = a.title; c.textContent = a.cat; w.textContent = a.date; go.href = a.href; }, get i() { return cur; } };
}
export const open = (a, rect) => { if (rect && rect.width > 20) carryTo(a.href, rect, a.cover); else location.hash = a.href; };

// Una textura por portada; `ready` cuenta las cargadas
export function covers(gl, { size = 'cover', mips = true, onLoad } = {}) {
  const list = ADS.map(() => ({ tex: null, a: 1.6, img: null }));
  let alive = true, ready = 0;
  const blank = texture(gl, null); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([214, 212, 205, 255]));
  ADS.forEach((a, i) => loadImage(a[size]).then(im => { if (!alive) return; list[i] = { tex: texture(gl, im, { mips }), a: im.naturalWidth / im.naturalHeight, img: im }; ready++; onLoad?.(i, im); }).catch(() => {}));
  return { get: i => list[i].tex || blank, a: i => list[i].a, img: i => list[i].img, get ready() { return ready; }, stop() { alive = false; } };
}
export { esc, pad };
