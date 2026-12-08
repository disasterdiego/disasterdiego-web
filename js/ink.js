// TINTA: la masa líquida del cursor como capa de negativo sobre toda la vista.
// Es el mismo fluido de la home, pero aquí no enseña otra foto: se pinta en blanco con
// mezcla «difference», así que invierte lo que tenga debajo (texto, 3D, imágenes).
// El filo desplaza cada canal un par de píxeles: sale el rojo y el amarillo de la marca.
import { getGL, program, fullscreenQuad, VS_FULL, ticker, finePointer } from './lib.js';
import { createLiquid } from './liquid.js';

const FS = `precision highp float;
varying vec2 vUv; uniform sampler2D uDye; uniform vec2 uPx, uRes, uMouse; uniform float uHead, uHeadA, uAspect;
float M(vec2 uv){
  float d = length((uv-uMouse)*vec2(uAspect,1.));
  return texture2D(uDye, uv).r + 1.3*exp(-d*d/(uHead*uHead*1.047))*uHeadA;
}
void main(){
  float m = M(vUv);
  vec2 e = uPx*1.5;
  vec2 gp = vec2(M(vUv+vec2(e.x,0.))-M(vUv-vec2(e.x,0.)), M(vUv+vec2(0.,e.y))-M(vUv-vec2(0.,e.y)))/(2.*e*uRes);
  float sd = clamp((m-.5)/(length(gp)+1e-5), -40., 40.);
  float r = clamp((sd-1.6)/1.3+.5, 0., 1.), g = clamp(sd/1.3+.5, 0., 1.), b = clamp((sd+1.6)/1.3+.5, 0., 1.);
  gl_FragColor = vec4(r, g, b, max(r, max(g, b)));
}`;

export function mountInk(host, { radius = .055, life = 1.25, force = .7, splash = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ink';
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);
  const gl = getGL(canvas, { preserveDrawingBuffer: false });
  let liquid = null;
  try { liquid = gl && createLiquid(gl, { dyeLife: life, velLife: .7, vorticity: 6, tension: .5, viscosity: .3 }); } catch { liquid = null; }
  if (!liquid) { canvas.remove(); return () => {}; }
  const prog = program(gl, VS_FULL, FS);
  gl.useProgram(prog.p);
  fullscreenQuad(gl, prog);
  const U = prog.u;
  let W = 1, H = 1;
  const size = () => {
    W = host.clientWidth; H = host.clientHeight;
    const r = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(2, W * r); canvas.height = Math.max(2, H * r);
    liquid.resize(W, H);
    const [dw, dh] = liquid.dyeSize;
    gl.useProgram(prog.p);
    gl.uniform2f(U.uPx, 1 / dw, 1 / dh); gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uAspect, W / H);
  };
  size();
  addEventListener('resize', size, { passive: true });

  let tx = null, ty = null, cx = null, cy = null, lx = 0, ly = 0, headA = 0, alive = 0;
  const onMove = e => { const b = host.getBoundingClientRect(); tx = e.clientX - b.left; ty = e.clientY - b.top; alive = 3; };
  const onUp = e => { if (e.pointerType !== 'mouse') tx = null; };
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('pointerdown', onMove, { passive: true });
  addEventListener('pointerup', onUp, { passive: true });

  const stop = ticker.add(dt => {
    dt = Math.min(dt, .05);
    alive = Math.max(0, alive - dt);
    if (tx !== null) {
      if (cx === null) { cx = lx = tx; cy = ly = ty; }
      const e = 1 - Math.pow(.7, dt * 60);
      cx += (tx - cx) * e; cy += (ty - cy) * e;
      const dx = cx - lx, dy = cy - ly, dist = Math.hypot(dx, dy);
      if (dist > .4) {
        const vx = dx / dt, vy = dy / dt, sp = Math.hypot(vx, vy);
        // La masa engorda con la velocidad: despacio es un punto, deprisa una brocha
        const r = radius * (.55 + Math.min(sp / 1800, 1.1));
        liquid.splat(lx / W, ly / H, cx / W, cy / H, vx * force, vy * force, r, 1.15, W);
        if (splash && sp > 1100 && Math.random() < Math.min(.45, sp / 8000)) {
          const a = Math.atan2(vy, vx) + (Math.random() - .5) * 2.4, q = H * radius * (1.2 + Math.random() * 1.6);
          const x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q;
          liquid.splat(x / W, y / H, x / W, y / H, Math.cos(a) * sp * .6, Math.sin(a) * sp * .6, radius * (.12 + Math.random() * .2), .95, W);
        }
      }
      lx = cx; ly = cy;
    }
    liquid.step(dt);
    gl.useProgram(prog.p);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, liquid.dye); gl.uniform1i(U.uDye, 0);
    headA += ((tx !== null && (alive > 0 || !finePointer) ? 1 : 0) - headA) * Math.min(1, dt * 6);
    gl.uniform2f(U.uMouse, (cx ?? -999) / W, 1 - (cy ?? -999) / H);
    gl.uniform1f(U.uHead, radius * .42); gl.uniform1f(U.uHeadA, headA);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  });

  return () => {
    stop();
    removeEventListener('resize', size);
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerdown', onMove);
    removeEventListener('pointerup', onUp);
    liquid.destroy();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    canvas.remove();
  };
}
