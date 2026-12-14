// ADVERTISING: dos formas de ver lo mismo, con el mismo índice de proyectos.
// Wall (pared infinita con ojo de pez) y Row (fila). Cinta y Marco se fueron en la ronda 9.
// Abajo en el centro, la mini guía animada de cada vista, como en Design.
import { PROJECTS } from '../data.js';
import { setBarSlot } from '../main.js';
import { createIndex } from '../index-list.js';
import { mountWall } from './wall.js';
import { mountRowList } from './rowlist.js';
import { isNarrow } from '../lib.js';
import { tr } from '../i18n.js';
import { vicon, playIcon } from '../vicons.js';

const MODES = ['wall', 'row'];

const guide = m => `<div class="dguide dguide--adv" aria-hidden="true">
  ${m === 'wall'
    ? `<span class="dguide__g is-xy"><i><b></b></i><small>${isNarrow() ? tr('Arrastra', 'Drag') : tr('Arrastra o rueda', 'Drag or scroll')}</small></span>`
    : `<span class="dguide__g is-y"><i><b></b></i><small>${isNarrow() ? tr('Desliza', 'Swipe') : tr('Rueda o arrastra', 'Scroll or drag')}</small></span>`}
  <span class="dguide__g is-t"><i><b></b></i><small>${tr('Toca para abrir', 'Tap to open')}</small></span>
</div>`;

export function mountAdvertising(root) {
  let mode = 'wall';
  try { const m = sessionStorage.getItem('adv-mode3'); if (MODES.includes(m)) mode = m; } catch {}

  root.innerHTML = '<div class="adv-stage" id="adv-stage"></div><div class="adv-guide" id="adv-guide"></div>';
  const slot = setBarSlot(`
    <div class="switch" role="group" aria-label="${tr('Vista', 'View')}">
      <button type="button" data-mode="wall" data-cursor-ui>${vicon('wall')}Wall</button>
      <button type="button" data-mode="row" data-cursor-ui>${vicon('row')}Row</button>
    </div>`);

  let view = null;
  const index = createIndex(root, PROJECTS.advertising, {
    href: p => `#/p/${p.id}`,
    onEnter: i => view?.focus(i),
    onLeave: () => view?.focus(-1),
  });

  const stage = root.querySelector('#adv-stage'), guideEl = root.querySelector('#adv-guide');
  const buttons = [...slot.querySelectorAll('[data-mode]')];
  // La guía se queda tenue en cuanto se usa el gesto
  const used = () => guideEl.classList.add('is-used');
  root.addEventListener('wheel', used, { passive: true });
  root.addEventListener('pointerdown', used);

  const show = m => {
    mode = m;
    try { sessionStorage.setItem('adv-mode3', m); } catch {}
    buttons.forEach(b => {
      b.classList.toggle('is-active', b.dataset.mode === m);
      b.setAttribute('aria-pressed', b.dataset.mode === m);
    });
    // El icono de la vista elegida se vuelve a montar (al entrar, cuando ya se ve la barra)
    playIcon(buttons.find(b => b.dataset.mode === m), view ? 0 : 650);
    view?.destroy();
    stage.innerHTML = '';
    stage.classList.remove('is-in');
    root.dataset.mode = m;
    guideEl.classList.remove('is-used');
    guideEl.innerHTML = guide(m);
    // Row (ronda 14): los nombres en una lista vertical infinita, con su foto al pasar
    view = m === 'row' ? mountRowList(stage, { index }) : mountWall(stage, { index });
    requestAnimationFrame(() => stage.classList.add('is-in'));
  };
  buttons.forEach(b => b.addEventListener('click', () => { if (b.dataset.mode !== mode) show(b.dataset.mode); }));
  show(mode);

  return () => { view?.destroy(); root.removeEventListener('wheel', used); root.removeEventListener('pointerdown', used); };
}
