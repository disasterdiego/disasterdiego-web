// Logos con el mismo peso visual (14/12/2026, 4.ª ronda): a igual cantidad de tinta, no de caja.
// Un logo alargado sale más bajo, y uno de línea fina (Cheetos, Dragon Ball) algo más grande que
// uno macizo (Netflix, Monopoly). La tinta se mide una vez por logo en un lienzo pequeño.
const inkOf = new Map();
function ink(im) {
  if (inkOf.has(im.src)) return inkOf.get(im.src);
  let d = .4;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 40;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, 40, 40);
    const a = x.getImageData(0, 0, 40, 40).data;
    let s = 0; for (let i = 3; i < a.length; i += 4) s += a[i];
    d = Math.max(.08, s / 255 / 1600);
  } catch {}
  inkOf.set(im.src, d);
  return d;
}
// area: tinta que debe tener cada logo (px²); min/max: alto en px
export function fitLogo(im, { area, min, max }) {
  const go = () => {
    const ar = im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 3;
    const h = Math.sqrt(area / (ar * Math.sqrt(ink(im))));
    im.style.height = `${Math.min(max, Math.max(min, h)).toFixed(1)}px`;
  };
  im.complete && im.naturalWidth ? go() : im.addEventListener('load', go, { once: true });
}
