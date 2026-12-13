// CABEZA 3D: el logotipo esculpido en Blender (malla + oclusión horneada) pintado en tiempo
// real. Los materiales son matcaps renderizados en Cycles con la misma luz de estudio, así
// que el cromo es el del render pero gira a 60 fps y con la inercia de la web.
import { getGL, program, loadImage, texture } from './lib.js';

const VS = `attribute vec3 aPos, aNor; attribute float aAo;
uniform mat3 uRot; uniform vec2 uScale, uOff; uniform float uExt, uPersp, uT, uWob;
varying vec3 vN, vP; varying float vAo;
void main(){
  vec3 p = aPos*uExt;
  // Gelatina: al girar deprisa el metal ondula un poco, como si aún estuviera blando
  p += aNor*sin(p.y*7.+p.x*3.+uT*9.)*.012*uWob;
  p = uRot*p;
  vN = uRot*aNor; vP = p; vAo = aAo;
  float w = 1.-p.z*uPersp;
  gl_Position = vec4(p.xy*uScale + uOff*w, -p.z*.5*w, w);
}`;
const FS = `precision highp float;
uniform sampler2D uA, uB; uniform float uMix, uPersp, uAo; uniform vec2 uWipe;
varying vec3 vN, vP; varying float vAo;
vec3 cap(sampler2D t, vec3 n, vec3 v){
  vec3 r = reflect(-v, n);
  vec2 uv = r.xy/(2.*sqrt(r.x*r.x+r.y*r.y+(r.z+1.)*(r.z+1.))+1e-4);
  float l = length(uv); if(l > .48) uv *= .48/l;
  return texture2D(t, vec2(uv.x+.5, .5-uv.y)).rgb;
}
void main(){
  vec3 n = normalize(vN), v = normalize(vec3(-vP.xy*uPersp, 1.));
  if(!gl_FrontFacing) n = -n;
  // El cambio de material barre la figura de abajo arriba, con un filo de color
  float k = smoothstep(-.08, .08, uMix*2.6-1.3 - vP.y*uWipe.x + n.x*.05);
  vec3 a = cap(uA, n, v), b = cap(uB, n, v);
  vec3 c = mix(a, b, k);
  float seam = k*(1.-k)*4.;
  c += seam*vec3(.0,.3,1.)*.5*step(.5,k) + seam*vec3(1.,.15,.15)*.5*(1.-step(.5,k));
  c *= mix(1., vAo, uAo);
  gl_FragColor = vec4(c, 1.);
}`;

export async function createHead(canvas, { base = '../assets/3d/', materials = ['chrome', 'ink', 'clay'] } = {}) {
  const gl = getGL(canvas, { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false });
  if (!gl) return null;
  const [meta, buf, ...imgs] = await Promise.all([
    fetch(`${base}head.json`).then(r => r.json()),
    fetch(`${base}head.bin`).then(r => r.arrayBuffer()),
    ...materials.map(m => loadImage(`${base}matcap_${m}.webp`)),
  ]);
  const prog = program(gl, VS, FS);
  gl.useProgram(prog.p);
  const U = prog.u, n = meta.verts;
  const attr = (name, data, size, type, norm) => {
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog.p, name); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, 0, 0);
  };
  attr('aPos', new Int16Array(buf, 0, n * 3), 3, gl.SHORT, true);
  attr('aNor', new Int8Array(buf, n * 6, n * 3), 3, gl.BYTE, true);
  attr('aAo', new Uint8Array(buf, n * 9, n), 1, gl.UNSIGNED_BYTE, true);
  const idx = meta.idx32 ? new Uint32Array(buf, meta.idxOffset, meta.tris * 3) : new Uint16Array(buf, meta.idxOffset, meta.tris * 3);
  if (meta.idx32 && !(gl instanceof WebGL2RenderingContext) && !gl.getExtension('OES_element_index_uint')) return null;
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const tex = imgs.map(im => texture(gl, im));
  gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);
  gl.uniform1f(U.uExt, meta.ext);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  let cur = 0, next = 0, mix = 0;
  const rot = new Float32Array(9);
  return {
    count: materials.length,
    materials,
    get material() { return next; },
    // Cambia de material con un barrido; devuelve el nombre del nuevo
    setMaterial(i) { if (i === next) return materials[next]; if (mix > 0 && mix < 1) cur = next; else cur = next; next = ((i % materials.length) + materials.length) % materials.length; mix = 0; return materials[next]; },
    resize(w, h, dpr = Math.min(devicePixelRatio || 1, 2)) {
      const cw = Math.max(2, Math.round(w * dpr)), ch = Math.max(2, Math.round(h * dpr));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      gl.viewport(0, 0, cw, ch);
    },
    // yaw/pitch/roll en radianes; size: alto de la figura como fracción del alto del lienzo
    draw({ yaw = 0, pitch = 0, roll = 0, size = .8, wobble = 0, t = 0, dt = 1 / 60, x = 0, y = 0 }) {
      if (mix < 1 && cur !== next) mix = Math.min(1, mix + dt / .9); else if (cur !== next) { cur = next; mix = 0; }
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cz = Math.cos(roll), sz = Math.sin(roll);
      // R = Rz · Rx · Ry (columnas)
      const m00 = cy, m01 = 0, m02 = -sy, m10 = sx * sy, m11 = cx, m12 = sx * cy, m20 = cx * sy, m21 = -sx, m22 = cx * cy;
      rot[0] = cz * m00 - sz * m10; rot[1] = sz * m00 + cz * m10; rot[2] = m20;
      rot[3] = cz * m01 - sz * m11; rot[4] = sz * m01 + cz * m11; rot[5] = m21;
      rot[6] = cz * m02 - sz * m12; rot[7] = sz * m02 + cz * m12; rot[8] = m22;
      gl.uniformMatrix3fv(U.uRot, false, rot);
      const asp = canvas.width / canvas.height;
      gl.uniform2f(U.uScale, size / asp, size); gl.uniform2f(U.uOff, x, y);
      gl.uniform1f(U.uPersp, .22); gl.uniform1f(U.uT, t); gl.uniform1f(U.uWob, wobble);
      gl.uniform1f(U.uMix, cur === next ? 0 : mix); gl.uniform2f(U.uWipe, 1.3, 0);
      gl.uniform1f(U.uAo, materials[next] === 'clay' ? .85 : .6);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[next]);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, meta.tris * 3, meta.idx32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
