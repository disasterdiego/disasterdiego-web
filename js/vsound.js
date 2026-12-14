// Sonido de los vídeos (14/12/2026, 4.ª ronda): los vídeos con sonido empiezan sonando.
// El navegador solo deja arrancar con sonido si ya has hecho clic en la web (al entrar desde
// un menú, siempre). Si no lo deja (alguien abre un enlace directo a una ficha), el vídeo arranca
// en silencio y el sonido se pone solo en tu primer clic o tecla.
// Si quitas el sonido de un vídeo, los siguientes ya no empiezan sonando (hasta que lo vuelvas
// a poner). Y si el sonido de la web está apagado (botón «Sonido»), tampoco.
import { sound } from './sound.js';

let pref = null; // null: lo de la web; true/false: lo último que elegiste en un vídeo
export const wantSound = () => (pref !== null ? pref : sound.on);
export const setWantSound = on => { pref = !!on; };

// Reproduce con sonido si se puede; si el navegador no deja, en silencio. Devuelve si suena
export async function playAudible(v, on) {
  v.muted = !on;
  try { await v.play(); return !v.muted; }
  catch (e) {
    if (!on || e?.name !== 'NotAllowedError') return false;
    v.muted = true;
    try { await v.play(); } catch {}
    return false;
  }
}

// Una sola vez: al primer gesto, vuelve a intentar con sonido (fn decide qué vídeo)
export function onFirstGesture(fn) {
  const evs = ['pointerdown', 'keydown'];
  const go = e => { evs.forEach(ev => removeEventListener(ev, go, true)); fn(e); };
  evs.forEach(ev => addEventListener(ev, go, { capture: true, passive: true }));
  return () => evs.forEach(ev => removeEventListener(ev, go, true));
}
