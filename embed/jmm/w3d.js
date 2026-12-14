// 14/12/2026 · El 3D de JMM (trofeo y caja) en su propio hilo.
// Antes trofeo3d.js se montaba en el mismo hilo que la web: leer la geometría, subir las
// texturas y preparar sombras y materiales bloqueaba el scroll en tramos de 100-500 ms.
// Aquí corre en un Web Worker que pinta en un OffscreenCanvas: la página no espera nunca.
// El archivo del 3D es el mismo (trofeo3d.js); solo se le dan unos «sustitutos» de lo que
// en un worker no existe (document, tamaño del contenedor, observadores, eventos de ratón).
let canvas = null, reduced = false;
const box = { clientWidth: 0, clientHeight: 0, append() {} };
const ros = [], ios = [];
self.window = self;
self.ResizeObserver = class { constructor(cb) { this.cb = cb; ros.push(this); } observe() {} unobserve() {} disconnect() {} };
self.IntersectionObserver = class { constructor(cb) { this.cb = cb; ios.push(this); } observe() {} unobserve() {} disconnect() {} };
self.matchMedia = () => ({ matches: reduced, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
if (!self.requestAnimationFrame) { self.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16); self.cancelAnimationFrame = clearTimeout; }
let taken = false;
self.document = {
  hidden: false,
  // el primer lienzo que pide el 3D es el de la página (ya transferido); el resto, lienzos de dibujo
  createElement: t => (t === 'canvas' ? (!taken && canvas ? ((taken = true), canvas) : new OffscreenCanvas(300, 150)) : {}),
  createElementNS: (ns, t) => self.document.createElement(t),
  addEventListener() {}, removeEventListener() {},
};
// Texturas: en un worker no hay <img>; se decodifican aquí mismo con createImageBitmap
self.__TL = class {
  async loadAsync(u) {
    const blob = await (await fetch(u)).blob();
    const bm = await createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const t = new JMM3D.T.Texture(bm);
    t.flipY = false; t.needsUpdate = true;
    return t;
  }
};

function dress(c) {
  c.style = new Proxy({}, { set(o, k, v) { o[k] = v; if (k === 'cursor') postMessage({ cursor: v }); return true; } });
  c.tabIndex = 0;
  c.setAttribute = c.removeAttribute = c.focus = c.setPointerCapture = c.releasePointerCapture = () => {};
  c.getBoundingClientRect = () => ({ left: 0, top: 0, x: 0, y: 0, width: box.clientWidth, height: box.clientHeight, right: box.clientWidth, bottom: box.clientHeight });
}

async function bundle() {
  const src = await (await fetch('v2/trofeo3d.js')).text();
  const swaps = [['new ds().loadAsync(', 'new self.__TL().loadAsync('], ['a=new ds,o=async', 'a=new self.__TL,o=async'], ['return Wm(dM);})()', 'return Object.assign(Wm(dM),{T:Gd});})()']];
  let s = src;
  for (const [a, b] of swaps) { if (s.split(a).length !== 2) throw new Error('trofeo3d.js ha cambiado: ' + a); s = s.replace(a, b); }
  (0, eval)(s + '\n;self.JMM3D=JMM3D;');
}

self.onmessage = async ({ data: d }) => {
  try {
    if (d.init) {
      canvas = d.canvas; reduced = d.reduced; self.devicePixelRatio = d.dpr;
      box.clientWidth = d.w; box.clientHeight = d.h;
      dress(canvas);
      await bundle();
      const o = { base: 'v2/', dpr: d.dpr };
      if (d.kind === 'caja') o.turn = y => postMessage({ turn: y });
      await (d.kind === 'caja' ? JMM3D.caja(box, o) : JMM3D.mount(box, o));
      requestAnimationFrame(() => requestAnimationFrame(() => postMessage({ ready: 1 })));
    } else if (d.size) {
      box.clientWidth = d.w; box.clientHeight = d.h;
      ros.forEach(r => r.cb([]));
    } else if (d.vis != null) {
      ios.forEach(o => o.cb([{ isIntersecting: d.vis }]));
    } else if (d.ev && canvas) {
      const { type, ...rest } = d.ev, e = new Event(type, { cancelable: true });
      Object.assign(e, rest);
      canvas.dispatchEvent(e);
    }
  } catch (err) {
    postMessage({ error: String(err && err.message || err) });
  }
};
