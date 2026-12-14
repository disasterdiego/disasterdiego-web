// Base de las diez vistas de Content del Lab: los clips de data.js. Solo dos son vídeos
// propios (el reel y el film de Monidero); el resto son imágenes de relleno y se tratan
// como tales: no se les inventa vídeo, cifras ni comentarios.
import { CONTENT } from '../../data.js';
import { opt, esc, isOwnVideo } from '../../lib.js';
import { pad, posterOf } from './kit.js';

const isVid = u => /\.mp4($|\?)/i.test(u || '');
const R = r => { const [a, b] = String(r || '9/16').split('/').map(Number); return a && b ? a / b : 9 / 16; };
export const CLIPS = CONTENT.map((c, i) => { const v = isOwnVideo(c.src); return { i, n: pad(i + 1), title: c.title, desc: c.desc || '', ratio: R(c.ratio), tall: R(c.ratio) < 1,
  video: v ? c.src : null, poster: v ? posterOf(c.src, 1000) : opt(c.src, 1000), thumb: v ? posterOf(c.src, 440) : opt(c.src, 440) }; });
export const NC = CLIPS.length, REAL = CLIPS.filter(c => c.video);
// Fotogramas ya extraídos de los dos vídeos propios: 60 por clip, en rejilla de 10 × 6
const MONI = k => REAL.find(c => c.video.includes(`monidero_${k}`)) || REAL[0];
export const BARS = [{ clip: MONI('reel'), src: 'assets/content/bar_0.webp', fw: 180, fh: 320, dur: 24.76 }, { clip: MONI('film'), src: 'assets/content/bar_1.webp', fw: 320, fh: 180, dur: 37.92 }];
export const media = (c, cls = '') => (c.video ? `<video class="${cls}" src="${c.video}" poster="${c.poster}" muted loop playsinline preload="metadata" crossorigin="anonymous"></video>` : `<img class="${cls}" src="${c.poster}" alt="" draggable="false" loading="lazy">`);
export const mm = s => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
export { esc, pad };
