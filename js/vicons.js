// ICONOS DE VISTA (14/12/2026). Cada botón de vista lleva un plano en miniatura de su layout,
// hecho de bloques (como las piezas de la propia vista). Al pasar el ratón, y al elegirla, los
// bloques desaparecen y se vuelven a colocar uno a uno EN EL ORDEN EN QUE SE RECORRE ESA VISTA:
// el muro en diagonal, como deriva; la lista de arriba abajo; el túnel desde el fondo hacia ti;
// el arco desde el centro; el carrete de izquierda a derecha; la página de arriba abajo.
// Así se ve cómo es una vista antes de entrar en ella. Tinta del botón (currentColor), esquinas
// apenas redondeadas y la misma curva de entrada (--expo) que el resto de la web.

// [x, y, ancho, alto, orden, origen de la escala, escala inicial x, escala inicial y]
const B = {
  // Wall: columnas de tarjetas 16:9 con la del medio desfasada media altura
  wall: [[0, 0, 4, 2.4, 0], [5, 2.6, 4, 2.4, 1], [0, 5, 4, 2.4, 1], [10, 0, 4, 2.4, 1], [5, 7.6, 4, 2.4, 2], [10, 5, 4, 2.4, 2]],
  // Row: la lista de nombres (cada uno crece desde la izquierda) y la foto que sale al pasar
  row: [[0, .6, 9, 1.4, 0, 'l'], [0, 3.1, 7, 1.4, 1, 'l'], [0, 5.6, 8, 1.4, 2, 'l'], [0, 8.1, 6, 1.4, 3, 'l'], [10.4, 3, 3.6, 2.7, 4]],
  // Túnel: marcos uno dentro de otro; aparecen desde el fondo hacia fuera
  tunel: [[6.4, 4.4, 1.2, 1.2, 0],
    [3.6, 2.4, 6.8, .9, 1, 'l'], [3.6, 6.7, 6.8, .9, 1, 'r'], [3.6, 3.3, .9, 3.4, 1, 't'], [9.5, 3.3, .9, 3.4, 1, 'b'],
    [0, 0, 14, 1, 2, 'l'], [0, 9, 14, 1, 2, 'r'], [0, 1, 1, 8, 2, 't'], [13, 1, 1, 8, 2, 'b']],
  // Arco: el post del centro, grande; a los lados, sus fotos en fila, y arriba y abajo asoman los
  // proyectos vecinos del arco. Se abre desde el centro hacia fuera
  arco: [[5, 2, 4, 6, 0], [1.8, 3.2, 2.6, 3.6, 1, 'r'], [9.6, 3.2, 2.6, 3.6, 1, 'l'], [0, 3.9, 1.2, 2.2, 2, 'r'], [12.8, 3.9, 1.2, 2.2, 2, 'l'], [5.6, 0, 2.8, 1.3, 2, 'b'], [5.6, 8.7, 2.8, 1.3, 2, 't']],
  // Carrete: el proyecto en horizontal, una pieza tras otra
  carrete: [[0, 2.5, 3, 5, 0, 'l'], [4, 1, 6, 8, 1, 'l'], [11, 2.5, 3, 5, 2, 'l']],
  // Página: titular, imagen y texto, de arriba abajo
  pagina: [[0, 0, 14, 1.6, 0, 'l'], [0, 2.8, 14, 4.4, 1, 't'], [0, 8.4, 8, 1.6, 2, 'l']],
};
const ORIGIN = { l: ['0% 50%', 0, 1], r: ['100% 50%', 0, 1], t: ['50% 0%', 1, 0], b: ['50% 100%', 1, 0] };

// Bloques de HTML (no SVG): dentro de la ventana del proyecto, Chrome no repintaba bien los
// rect de un SVG animado y el icono se quedaba a medias
const pc = (v, t) => `${+(v / t * 100).toFixed(2)}%`;
export const vicon = k => `<i class="vi" aria-hidden="true">${(B[k] || []).map(([x, y, w, h, o, a]) => {
  const [to, fx, fy] = ORIGIN[a] || ['50% 50%', .2, .2];
  return `<b style="left:${pc(x, 14)};top:${pc(y, 10)};width:${pc(w, 14)};height:${pc(h, 10)};--o:${o};--to:${to};--fx:${fx};--fy:${fy}"></b>`;
}).join('')}</i>`;

// Vuelve a montar el icono de un botón (al elegir la vista y al entrar en la sección)
export function playIcon(btn, delay = 0) {
  const s = btn?.querySelector('.vi');
  if (!s) return;
  clearTimeout(s._t);
  s._t = setTimeout(() => {
    s.classList.remove('is-play');
    void s.getBoundingClientRect();
    s.classList.add('is-play');
    // Se quita al acabar para que el siguiente hover lo pueda repetir
    s._t = setTimeout(() => s.classList.remove('is-play'), 900);
  }, delay);
}
