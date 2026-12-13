// IDIOMA: español e inglés al momento, como el modo noche (tecla L o la pastilla ES/EN).
// tr('texto', 'text') elige según el idioma. Los textos de contenido (data.js) se traducen
// con un diccionario español → inglés (addDict); T('texto') lo consulta y L(obj, 'campo')
// lee obj.campo_en o, si no hay, el diccionario. Al cambiar, main.js vuelve a montar la vista.
let lang = 'es';
try { const s = localStorage.getItem('dd-lang'); if (s === 'en' || s === 'es') lang = s; } catch {}
document.documentElement.lang = lang;

const DICT = new Map();
export const addDict = o => { for (const k in o) DICT.set(k, o[k]); };
const subs = new Set();
export const getLang = () => lang;
export const tr = (es, en) => (lang === 'en' && en != null ? en : es);
export const T = s => (lang === 'en' && s != null && DICT.has(s) ? DICT.get(s) : s);
export const L = (o, k) => {
  if (!o) return '';
  if (lang !== 'en') return o[k];
  return o[`${k}_en`] != null ? o[`${k}_en`] : T(o[k]);
};
export const onLang = fn => { subs.add(fn); return () => subs.delete(fn); };
export function setLang(l) {
  if (l === lang) return;
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem('dd-lang', l); } catch {}
  subs.forEach(fn => fn(l));
}
