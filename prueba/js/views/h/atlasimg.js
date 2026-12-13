// Atlas de portadas (4×2) en una sola textura: lo usan las vistas que pintan muchas a la vez
import { texture, loadImage } from '../../lib.js';
import { ADS } from './adv.js';
export const TW = 640, TH = 400, COLS = 4;
export function coverAtlas(gl, onFirst) {
  const c = document.createElement('canvas'); c.width = TW * COLS; c.height = TH * 2;
  const x = c.getContext('2d'); x.fillStyle = '#d6d4cd'; x.fillRect(0, 0, c.width, c.height);
  const tex = texture(gl, c);
  let alive = true, n = 0;
  ADS.forEach((a, i) => loadImage(a.mid).then(im => {
    if (!alive) return;
    const s = Math.max(TW / im.naturalWidth, TH / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s, X = (i % COLS) * TW, Y = Math.floor(i / COLS) * TH;
    x.save(); x.beginPath(); x.rect(X, Y, TW, TH); x.clip(); x.drawImage(im, X + (TW - w) / 2, Y + (TH - h) / 2, w, h); x.restore();
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    if (!n++) onFirst?.();
  }).catch(() => {}));
  return { tex, stop() { alive = false; } };
}
export const ATLAS_GLSL = `
vec3 atlas(sampler2D t, float idx, vec2 uv){
  vec2 c = vec2(mod(idx, ${COLS}.), floor(idx/${COLS}.));
  return texture2D(t, (c+clamp(uv, vec2(.004,.006), vec2(.996,.994)))/vec2(${COLS}., 2.)).rgb;
}`;
