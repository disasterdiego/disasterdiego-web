// PRUEBA v3 · Panel para comparar versiones (solo en la copia de prueba).
// Abajo a la izquierda: «Prueba». Dentro, qué home ver (la de siempre, tu cara 3D o tu Boxhead
// 3D) y qué intro (cada botón recarga la página y la reproduce entera).
import { tr } from './i18n.js';

const QS = new URLSearchParams(location.search);
const HOMES = [['', tr('Original', 'Original')], ['cara', tr('Cara 3D', 'Face 3D')], ['boxhead', 'Boxhead 3D']];
const INTROS = [['nueva', tr('Nueva', 'New')], ['original', tr('Antes', 'Before')]];

// Ronda 5: el HUD vuelve a ser redondo (pastilla); la opción de 7 px se quitó
try { localStorage.removeItem('dd-esq'); } catch {}

export function mountTestbar(current) {
  const home = QS.get('home') || '';
  const el = document.createElement('div');
  el.className = 'tbar';
  const btn = (k, v, l, on) => `<button type="button" data-${k}="${v}" class="${on ? 'is-on' : ''}" data-cursor-ui>${l}</button>`;
  el.innerHTML = `<button type="button" class="tbar__pill" data-cursor-ui aria-expanded="false"><b>P</b><span>${tr('Prueba', 'Test')}</span></button>
    <div class="tbar__box">
      <p>Home</p><div>${HOMES.map(([v, l]) => btn('home', v, l, v === home)).join('')}</div>
      <p>Intro <small>${tr('(recarga y la ves entera)', '(reloads and plays it)')}</small></p><div>${INTROS.map(([v, l]) => btn('intro', v, l, v === current)).join('')}</div>
    </div>`;
  document.body.append(el);
  const pill = el.querySelector('.tbar__pill');
  pill.addEventListener('click', () => { const on = el.classList.toggle('is-open'); pill.setAttribute('aria-expanded', on); });
  addEventListener('pointerdown', e => { if (!el.contains(e.target)) el.classList.remove('is-open'); }, { passive: true });
  const go = (k, v) => {
    const q = new URLSearchParams(location.search);
    if (v) q.set(k, v); else q.delete(k);
    if (k === 'home') q.delete('intro');
    const s = q.toString(), url = `${location.pathname}${s ? `?${s}` : ''}`;
    if (url === location.pathname + location.search) location.reload();
    else location.href = `${url}#/`;
  };
  el.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', () => go('home', b.dataset.home)));
  el.querySelectorAll('[data-intro]').forEach(b => b.addEventListener('click', () => go('intro', b.dataset.intro)));
}
