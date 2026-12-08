// ABOUT · Ficha de objetivo. El About como la hoja técnica de un objetivo. El esquema
// óptico tiene tres grupos, uno por disciplina (con las piezas que hay en la web), y los
// rayos lo cruzan siguiendo al cursor. La tabla de recorrido enseña lo que hay en data.js:
// sigue entre corchetes, por rellenar. No hay curvas de «habilidades»: serían inventadas.
import { ticker, damp, clamp, isNarrow } from '../../lib.js';
import { shell } from './kit.js';
import { A, BRANDS, DISC, todo, esc, pad } from './abo.js';

export function mountFicha(root) {
  // Tres grupos de lentes (convergente, divergente, convergente) con su distancia focal de dibujo
  const G = [{ x: 150, r: 92, f: 330, t: 34 }, { x: 330, r: 62, f: -260, t: 12 }, { x: 500, r: 74, f: 250, t: 30 }];
  const lens = (g, i) => { const { x, r, t, f } = g, b = f > 0 ? t : -t * .9; return `<path class="fi__el" data-g="${i}" d="M${x - 6} ${200 - r} Q${x - 6 - b} 200 ${x - 6} ${200 + r} L${x + 6} ${200 + r} Q${x + 6 + b} 200 ${x + 6} ${200 - r} Z"/>`; };
  const { el, $ } = shell(root, 'ficha', {
    kicker: 'Hoja técnica',
    hint: isNarrow() ? 'Toca el esquema: los rayos entran por donde señalas' : 'Mueve el cursor sobre el esquema: los rayos entran a esa altura y los tres grupos los llevan al plano',
    html: `<div class="fi__sheet">
      <header class="fi__head"><p>Disasterdiego</p><h2 class="display">50 mm f/1.4</h2><p>${esc(A.short)}</p></header>
      <svg class="fi__svg" id="fi-svg" viewBox="0 0 700 400" role="img" aria-label="Esquema óptico de tres grupos">
        <line class="fi__axis" x1="20" y1="200" x2="680" y2="200"/><line class="fi__plane" x1="640" y1="70" x2="640" y2="330"/>
        <g id="fi-rays"></g>${G.map(lens).join('')}
        <path class="fi__iris" d="M418 110v52M418 238v52"/>
        ${G.map((g, i) => `<g class="fi__lab" transform="translate(${g.x} ${200 - g.r - 22})"><text text-anchor="middle"><tspan class="fi__gn">G${i + 1}</tspan> ${DISC[i].t}</text><text text-anchor="middle" y="14" class="fi__gs">${pad(DISC[i].n)} piezas</text></g>`).join('')}
        <text class="fi__gs" x="640" y="350" text-anchor="middle">Plano · el encargo</text><text class="fi__gs" x="418" y="100" text-anchor="middle">Diafragma</text>
      </svg>
      <dl class="fi__spec"><div><dt>Construcción</dt><dd>3 grupos · ${pad(DISC.reduce((a, d) => a + d.n, 0))} piezas</dd></div><div><dt>Montura</dt><dd>Madrid</dd></div><div><dt>Compatible con</dt><dd>${BRANDS.map(esc).join(' · ')}</dd></div><div><dt>Puesto actual</dt><dd class="${todo(A.now.what) ? 'is-todo' : ''}">${esc(A.now.what)} · ${esc(A.now.where)}</dd></div></dl>
      <table class="fi__tab"><caption>Recorrido${A.career.some(c => todo(c.what)) ? ' · por rellenar en data.js' : ''}</caption><tbody>${A.career.map(c => `<tr class="${todo(c.what) ? 'is-todo' : ''}"><th>${esc(c.when)}</th><td>${esc(c.what)}</td><td>${esc(c.where)}</td></tr>`).join('')}</tbody></table>
    </div>`,
  });
  el.querySelector('#hx-gl').remove(); el.classList.add('is-ready');
  const svg = $('#fi-svg'), rays = $('#fi-rays'), els = [...el.querySelectorAll('.fi__el')];
  let h = 50, ht = 50, hot = -1;
  const mv = e => { const b = svg.getBoundingClientRect(); if (e.clientX < b.left - 40 || e.clientX > b.right + 40) return; ht = clamp(((e.clientY - b.top) / b.height) * 400 - 200, -84, 84); const x = (e.clientX - b.left) / b.width * 700; hot = G.findIndex(g => Math.abs(x - g.x) < 60); };
  addEventListener('pointermove', mv, { passive: true });
  const stop = ticker.add((dt, t) => {
    h = damp(h, ht || 50, 7, dt);
    // Trazado paraxial: en cada grupo el rayo cambia de pendiente según su altura
    let d = '';
    for (const k of [-1, -.5, 0, .5, 1]) { let y = h * k + (k === 0 ? 0 : 0), s = 0, x = 20, p = `M20 ${(200 + y).toFixed(1)}`; for (const g of G) { y += s * (g.x - x); x = g.x; p += `L${x} ${(200 + y).toFixed(1)}`; s -= y / g.f; } y += s * (640 - x); p += `L640 ${(200 + y).toFixed(1)}`; d += `<path d="${p}" class="${k === 0 ? 'is-axis' : ''}"/>`; }
    rays.innerHTML = d;
    els.forEach((e2, i) => e2.classList.toggle('is-on', i === hot));
  });
  return () => { stop(); removeEventListener('pointermove', mv); };
}
