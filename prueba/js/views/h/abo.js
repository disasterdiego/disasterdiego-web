// Base de las diez vistas de About del Lab. Solo se usa lo que la web ya dice de Diego:
// bio, frase corta, marcas y contacto. El recorrido y los premios siguen entre corchetes
// en data.js y así se enseñan, para que se vea dónde van; no se rellena nada.
import { ABOUT, SOCIALS, PROJECTS, DESIGN, CONTENT, WORLDS } from '../../data.js';
import { esc } from '../../lib.js';
import { pad } from './kit.js';
export const A = ABOUT, BRANDS = ABOUT.brands, LOGOS = ABOUT.logos || {};
export const LINES = [ABOUT.bio, ABOUT.short].flatMap(t => t.split(/(?<=[.:])\s+/)).map(s => s.trim()).filter(Boolean);
export const DISC = [{ t: 'Advertising', n: PROJECTS.advertising.length }, { t: 'Design', n: DESIGN.length }, { t: 'Content', n: CONTENT.length }];
export const MAIL = (SOCIALS.find(s => s.key === 'mail')?.href || '').replace('mailto:', '');
export const todo = s => /^\[.*\]$/.test(String(s || '').trim());
export const madrid = (o = {}) => new Date().toLocaleTimeString('es-ES', { hour12: false, timeZone: 'Europe/Madrid', ...o });
export const hoy = () => new Date().toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric' });
export { SOCIALS, esc, pad };
