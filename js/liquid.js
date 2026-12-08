// LÍQUIDO: simulación de fluido en GPU (fluidos estables de Stam) para el trazo de la lente.
// Velocidad y tinte viven en texturas de media precisión; cada fotograma se inyecta el
// movimiento del cursor, se resuelve la presión y todo se arrastra a sí mismo. El tinte
// es la altura del líquido: al umbralizarlo sale una masa con cuello, cola y remolinos.
// Si el equipo no puede pintar en coma flotante devuelve null y la home usa el trazo antiguo.

const VS = `attribute vec2 aPos; varying vec2 vUv, vL, vR, vT, vB; uniform vec2 uTexel;
void main(){ vUv = aPos*.5+.5; vL = vUv-vec2(uTexel.x,0.); vR = vUv+vec2(uTexel.x,0.); vT = vUv+vec2(0.,uTexel.y); vB = vUv-vec2(0.,uTexel.y); gl_Position = vec4(aPos,0.,1.); }`;
const H = 'precision highp float; varying vec2 vUv, vL, vR, vT, vB;';
const FS = {
  // Cápsula entre dos puntos: el trazo no deja huecos aunque el cursor vaya rápido
  splat: `${H} uniform sampler2D uTarget; uniform vec2 uA, uB; uniform vec3 uValue; uniform float uAspect, uR, uMax;
    void main(){
      vec2 p = vUv*vec2(uAspect,1.), a = uA*vec2(uAspect,1.), b = uB*vec2(uAspect,1.);
      vec2 pa = p-a, ba = b-a; float h = clamp(dot(pa,ba)/max(dot(ba,ba),1e-8),0.,1.);
      float d = length(pa-ba*h), g = exp(-d*d/(uR*uR));
      vec3 base = texture2D(uTarget, vUv).rgb;
      gl_FragColor = vec4(mix(base+uValue*g, max(base, uValue*g), uMax), 1.);
    }`,
  // uSoft difumina un poco lo arrastrado: hace de tensión superficial y redondea las puntas
  advect: `${H} uniform sampler2D uVel, uSrc; uniform vec2 uTexel, uPx; uniform float uDt, uKeep, uSoft;
    void main(){
      vec2 c = vUv - uDt*texture2D(uVel, vUv).xy*uTexel;
      vec3 v = texture2D(uSrc, c).rgb;
      if(uSoft > 0.){ vec3 a = texture2D(uSrc, c+vec2(uPx.x,0.)).rgb+texture2D(uSrc, c-vec2(uPx.x,0.)).rgb+texture2D(uSrc, c+vec2(0.,uPx.y)).rgb+texture2D(uSrc, c-vec2(0.,uPx.y)).rgb; v = mix(v, a*.25, uSoft); }
      gl_FragColor = vec4(v*uKeep, 1.);
    }`,
  curl: `${H} uniform sampler2D uVel;
    void main(){ float c = texture2D(uVel,vR).y-texture2D(uVel,vL).y-texture2D(uVel,vT).x+texture2D(uVel,vB).x; gl_FragColor = vec4(.5*c,0.,0.,1.); }`,
  vort: `${H} uniform sampler2D uVel, uCurl; uniform float uDt, uK;
    void main(){
      float L = texture2D(uCurl,vL).x, R = texture2D(uCurl,vR).x, T = texture2D(uCurl,vT).x, B = texture2D(uCurl,vB).x, C = texture2D(uCurl,vUv).x;
      vec2 f = .5*vec2(abs(T)-abs(B), abs(R)-abs(L)); f /= length(f)+1e-4; f *= uK*C; f.y *= -1.;
      gl_FragColor = vec4(texture2D(uVel,vUv).xy + f*uDt, 0., 1.);
    }`,
  div: `${H} uniform sampler2D uVel;
    void main(){
      float L = texture2D(uVel,vL).x, R = texture2D(uVel,vR).x, T = texture2D(uVel,vT).y, B = texture2D(uVel,vB).y; vec2 C = texture2D(uVel,vUv).xy;
      if(vL.x < 0.) L = -C.x; if(vR.x > 1.) R = -C.x; if(vT.y > 1.) T = -C.y; if(vB.y < 0.) B = -C.y;
      gl_FragColor = vec4(.5*(R-L+T-B),0.,0.,1.);
    }`,
  press: `${H} uniform sampler2D uP, uDiv;
    void main(){ gl_FragColor = vec4((texture2D(uP,vL).x+texture2D(uP,vR).x+texture2D(uP,vT).x+texture2D(uP,vB).x-texture2D(uDiv,vUv).x)*.25,0.,0.,1.); }`,
  grad: `${H} uniform sampler2D uP, uVel;
    void main(){ gl_FragColor = vec4(texture2D(uVel,vUv).xy - vec2(texture2D(uP,vR).x-texture2D(uP,vL).x, texture2D(uP,vT).x-texture2D(uP,vB).x), 0., 1.); }`,
  clear: `${H} uniform sampler2D uSrc; uniform float uKeep; void main(){ gl_FragColor = texture2D(uSrc,vUv)*uKeep; }`,
};

export function createLiquid(gl, { sim = 144, dye = 720, vorticity = 4, velLife = .5, dyeLife = .95, pressure = .8, iters = 16, tension = .55, viscosity = .35 } = {}) {
  const gl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  if (!gl2 || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const vs = sh(gl.VERTEX_SHADER, VS);
  const P = {};
  for (const k in FS) {
    const p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS[k]));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
    P[k] = { p, u };
  }

  const target = (w, h) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  };
  const pair = (w, h) => { let a = target(w, h), b = target(w, h); return { get r() { return a; }, get w() { return b; }, swap() { [a, b] = [b, a]; }, free() { for (const x of [a, b]) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } } }; };

  let vel, dyeT, prs, divT, curlT, sw = 0, shh = 0, dw = 0, dh = 0, aspect = 1, ok = true;
  const free = () => { [vel, dyeT, prs].forEach(p => p?.free()); [divT, curlT].forEach(x => { if (x) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } }); };
  const resize = (W, Hh) => {
    aspect = W / Math.max(Hh, 1);
    const fit = base => (aspect > 1 ? [Math.round(base * aspect), base] : [base, Math.round(base / aspect)]);
    const [a, b] = fit(sim), [c, d] = fit(Math.round(dye / Math.max(aspect, 1 / aspect)));
    if (a === sw && b === shh && c === dw && d === dh) return;
    free();
    sw = a; shh = b; dw = c; dh = d;
    vel = pair(sw, shh); prs = pair(sw, shh); divT = target(sw, shh); curlT = target(sw, shh); dyeT = pair(dw, dh);
    ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  const use = (k, dst) => {
    const pr = P[k];
    gl.useProgram(pr.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
    gl.viewport(0, 0, dst.w, dst.h);
    if (pr.u.uTexel) gl.uniform2f(pr.u.uTexel, 1 / dst.w, 1 / dst.h);
    return pr.u;
  };
  const tex = (u, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(u, unit); };
  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  // Trazo de a → b en coordenadas de pantalla normalizadas (0..1, y hacia abajo).
  // dx, dy: desplazamiento en px/s; r: radio como fracción del alto; amount: altura del líquido
  const splat = (ax, ay, bx, by, vx, vy, r, amount, W) => {
    if (!ok) return;
    let u = use('splat', vel.w);
    tex(u.uTarget, 0, vel.r);
    gl.uniform2f(u.uA, ax, 1 - ay); gl.uniform2f(u.uB, bx, 1 - by);
    gl.uniform1f(u.uAspect, aspect); gl.uniform1f(u.uR, r * 1.15); gl.uniform1f(u.uMax, 0);
    const k = sw / Math.max(W, 1);
    gl.uniform3f(u.uValue, vx * k, -vy * k, 0);
    draw(); vel.swap();
    if (amount > 0) {
      u = use('splat', dyeT.w);
      tex(u.uTarget, 0, dyeT.r);
      gl.uniform2f(u.uA, ax, 1 - ay); gl.uniform2f(u.uB, bx, 1 - by);
      gl.uniform1f(u.uAspect, aspect); gl.uniform1f(u.uR, r); gl.uniform1f(u.uMax, 1);
      gl.uniform3f(u.uValue, amount, 0, 0);
      draw(); dyeT.swap();
    }
  };

  const step = dt => {
    if (!ok) return;
    dt = Math.min(dt, 1 / 30);
    gl.disable(gl.BLEND);
    let u = use('curl', curlT); tex(u.uVel, 0, vel.r); draw();
    u = use('vort', vel.w); tex(u.uVel, 0, vel.r); tex(u.uCurl, 1, curlT); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uK, vorticity); draw(); vel.swap();
    u = use('div', divT); tex(u.uVel, 0, vel.r); draw();
    u = use('clear', prs.w); tex(u.uSrc, 0, prs.r); gl.uniform1f(u.uKeep, pressure); draw(); prs.swap();
    u = use('press', prs.w); tex(u.uDiv, 1, divT);
    for (let i = 0; i < iters; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, prs.w.f); tex(u.uP, 0, prs.r); draw(); prs.swap(); }
    u = use('grad', vel.w); tex(u.uP, 0, prs.r); tex(u.uVel, 1, vel.r); draw(); vel.swap();
    u = use('advect', vel.w); tex(u.uVel, 0, vel.r); tex(u.uSrc, 1, vel.r); gl.uniform2f(u.uTexel, 1 / sw, 1 / shh); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uKeep, Math.exp(-dt / velLife)); gl.uniform2f(u.uPx, 1.5 / sw, 1.5 / shh); gl.uniform1f(u.uSoft, viscosity); draw(); vel.swap();
    u = use('advect', dyeT.w); tex(u.uVel, 0, vel.r); tex(u.uSrc, 1, dyeT.r); gl.uniform2f(u.uTexel, 1 / sw, 1 / shh); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uKeep, Math.exp(-dt / dyeLife)); gl.uniform2f(u.uPx, 1.5 / dw, 1.5 / dh); gl.uniform1f(u.uSoft, tension); draw(); dyeT.swap();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  return {
    resize, splat, step,
    get ok() { return ok; },
    get dye() { return dyeT.r.t; },
    get vel() { return vel.r.t; },
    get dyeSize() { return [dw, dh]; },
    get simSize() { return [sw, shh]; },
    destroy() { free(); for (const k in P) gl.deleteProgram(P[k].p); },
  };
}
