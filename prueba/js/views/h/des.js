// Base de las diez vistas de Design del Lab: los posts de data.js con sus láminas (4:5)
// y un atlas con todas ellas para las vistas que las pintan a la vez. Los posts de
// relleno siguen siéndolo: aquí no se inventa ninguno.
import { DESIGN } from '../../data.js';
import { opt, loadImage, texture, esc } from '../../lib.js';
import { pad, posterOf } from './kit.js';

const isVid = u => /\.mp4($|\?)/i.test(u || '');
const img = (u, w) => (isVid(u) ? posterOf(u, w) : /^(\.\.\/)?assets/.test(u) ? u : opt(u, w));
export const POSTS = DESIGN.map((d, i) => ({ i, n: pad(i + 1), title: d.title, tag: d.tag || '', desc: d.desc || '',
  slides: d.slides.map((u, k) => ({ url: u, video: isVid(u), src: img(u, 1000), thumb: img(u, 440), k })) }));
POSTS.forEach(p => p.slides.forEach(s => { s.post = p; }));
export const ALL = POSTS.flatMap(p => p.slides);
ALL.forEach((s, g) => { s.g = g; });
export const NP = POSTS.length;
// Atlas de todas las láminas: 8 columnas de 256×320
export const AC = 8, AR = Math.ceil(ALL.length / AC), AW = 256, AH = 320;
export function slideAtlas(gl, onFirst) {
  const c = document.createElement('canvas'); c.width = AW * AC; c.height = AH * AR;
  const x = c.getContext('2d'); x.fillStyle = '#d9d7d0'; x.fillRect(0, 0, c.width, c.height);
  const tex = texture(gl, c); let alive = true, n = 0, t = 0;
  const up = () => { if (!alive) return; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
  ALL.forEach(s => loadImage(s.thumb).then(im => {
    if (!alive) return;
    const k = Math.max(AW / im.naturalWidth, AH / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k, X = (s.g % AC) * AW, Y = Math.floor(s.g / AC) * AH;
    x.save(); x.beginPath(); x.rect(X, Y, AW, AH); x.clip(); x.drawImage(im, X + (AW - w) / 2, Y + (AH - h) / 2, w, h); x.restore();
    clearTimeout(t); t = setTimeout(up, 60); if (!n++) onFirst?.();
  }).catch(() => {}));
  return { tex, stop() { alive = false; clearTimeout(t); } };
}
export const ATLAS = `
vec3 slide(sampler2D t, float g, vec2 uv){
  vec2 c = vec2(mod(g, ${AC}.), floor(g/${AC}.));
  return texture2D(t, (c+clamp(uv, vec2(.006), vec2(.994)))/vec2(${AC}., ${AR}.)).rgb;
}`;
// Selector de post, común a las vistas que enseñan uno cada vez
export const postTabs = () => `<ol class="ds__posts" id="ds-posts">${POSTS.map(p => `<li><button type="button" data-p="${p.i}" data-cursor-ui><i>${p.n}</i><span>${esc(p.title)}</span><small>${pad(p.slides.length)}</small></button></li>`).join('')}</ol>`;
export function tabs(el, onPick, start = 0) {
  const b = [...el.querySelectorAll('#ds-posts button')]; let cur = -1;
  const set = i => { i = ((i % NP) + NP) % NP; if (i === cur) return; cur = i; b.forEach((n, k) => n.classList.toggle('is-on', k === i)); onPick(POSTS[i]); };
  el.querySelector('#ds-posts').addEventListener('click', e => { const n = e.target.closest('[data-p]'); if (n) { e.stopPropagation(); set(+n.dataset.p); } });
  set(start);
  return { set, get i() { return cur; } };
}
export { esc, pad };
