import { addDict } from './i18n.js';

// ============================================================
//  ÚNICO ARCHIVO QUE NECESITAS TOCAR PARA CAMBIAR CONTENIDO
// ============================================================

// >>> PON AQUÍ TUS ENLACES REALES <<<
export const SOCIALS = [
  { key: 'instagram', label: 'Instagram', short: 'IG', href: 'https://www.instagram.com/disasterdiego/' },
  { key: 'linkedin', label: 'LinkedIn', short: 'IN', href: 'https://es.linkedin.com/in/disasterdiego' },
  { key: 'mail', label: 'Mail', short: '@', href: 'mailto:diieglez@gmail.com' },
];

// HOME: HOME_IMAGE es la foto de arriba; HOME_UNDER, la que aparece con el trazo.
// >>> Cuando me pases tu foto nueva: HOME_IMAGE = '../assets/home/nueva.jpg' y HOME_SIMULATE = false <<<
export const HOME_UNDER = '../assets/home/under.webp';
export const HOME_IMAGE = '../assets/home/top.webp';
// Mientras falte la foto nueva, la capa de abajo se simula como fotocopia tatuada
export const HOME_SIMULATE = false;

export const WORLDS = [
  { id: 'advertising', label: 'Advertising' },
  { id: 'design', label: 'Design' },
  { id: 'content', label: 'Content' },
  { id: 'about', label: 'About' },
];

/* Bloques disponibles en cada proyecto:
   media(url, {ratio, width, label, sound, loop:[inicio,fin]})
     url: imagen, gif, .mp4, YouTube o 'EMBED:doritos' / 'EMBED:cheetos'
     sound: true -> vídeo con botón de sonido
     loop: [3,11] -> tramo en bucle silencioso, sin controles
   grid(columnas, ratio, [media...])
   heading('TEXTO')
   text('col 1', 'col 2')
   print('left'|'right', media, 'título', 'texto')
*/
const media = (url, o = {}) => ({ k: 'media', url, ...o });
const grid = (cols, ratio, items) => ({ k: 'grid', cols, ratio, items });
const heading = text => ({ k: 'heading', text });
const text = (a, b) => ({ k: 'text', a, b });
const print = (side, m, title, body) => ({ k: 'print', side, media: m, title, body });
const us = id => `https://images.unsplash.com/photo-${id}?q=80&w=1800`;
const CL = 'https://res.cloudinary.com/tb5oj7bf';
const AV = '../assets/avengers';
const MCD = 'https://upload.wikimedia.org/wikipedia/commons/3/36/McDonald%27s_Golden_Arches.svg';

const advertising = [
  {
    id: 'monidero', title: 'MONIDERO', headerTitle: 'MONIDERO<br>MONOPOLY X MCD', cat: 'Art Direction', date: 'AUG 2026',
    cover: `${CL}/image/upload/f_auto,q_auto/1`, logo: MCD,
    desc1: 'Drop exclusivo de street-fashion nacido de la alianza entre Monopoly y McDonald’s. Una pieza icónica diseñada para guardar las etiquetas del juego.',
    desc2: 'Dirección de arte cinematográfica, texturas táctiles inspiradas en el icónico packaging y una campaña digital bajo el concepto "It’s Lava".',
    info1: 'El reto consistía en transformar una promoción clásica de fast-food en un objeto de deseo dentro de la cultura hypebeast. Así nació MONIDERO: el primer bolso térmico y porta-etiquetas diseñado exclusivamente para coleccionistas de Monopoly.',
    info2: 'Toda la producción visual se rodó buscando un look de estudio contundente, resaltando el relieve del tejido amarillo y el contraste con el morado corporativo de la casilla más codiciada del tablero.',
    role: 'ART DIRECTION & CGI', client: "MCDONALD'S ESPAÑA",
    hero: media(`${CL}/video/upload/v1789131546/completo_monidero.mp4`, { ratio: '16/9', sound: true }),
    blocks: [
      grid(2, '16/9', [
        media(`${CL}/image/upload/f_auto,q_auto/1`),
        media(`${CL}/image/upload/v1792022029/2.png`),
        media(`${CL}/image/upload/v1792022231/3gif-ezgif.com-optimize.gif`),
        media(`${CL}/image/upload/v1792022043/4.png`),
      ]),
      media(`${CL}/image/upload/v1792370090/WEB_DESIGN-12.png`, { ratio: '16/9' }),
      heading('CAMIÓN MONIDERO'),
      media(`${CL}/image/upload/v1792370085/WEB_DESIGN-12.png`, { ratio: '16/9' }),
      media(`${CL}/video/upload/v1792336698/SaveClip.App_AQM_UeVfJINF46vnrUVUN8_FoSJTZKVxuwMQfpks2bKpNvdIZwqm7Vkk36tubfNhxRF4FY_DsXP1zDmt2nJddCSGMW05P1fX5GMDaUY.mp4`, { width: '30%', ratio: '9/16' }),
      media(`${CL}/image/upload/v1792370082/WEB_DESIGN-09.png`, { ratio: '1800/1000' }),
      grid(2, '1/1.02', [
        media(`${CL}/image/upload/v1792370085/WEB_DESIGN-11.png`),
        media(`${CL}/image/upload/v1792370087/WEB_DESIGN-08.png`),
      ]),
      heading('MONOPOLY CAMPAIGN'),
      text('La segunda fase de la campaña trasladó el universo táctil del Monidero a una serie de spots audiovisuales de alto impacto para televisión conectada, redes sociales y pantallas digitales en restaurantes.',
        'Cada pieza explora la tensión por conseguir las propiedades ganadoras antes de que se agoten, utilizando planos macro, diseño sonoro ASMR y transiciones dinámicas.'),
      media('https://www.youtube.com/watch?v=fjTZhvZfXgY', { ratio: '16/9', label: 'Spot principal // Monopoly Moni' }),
      grid(3, '16/9', [
        media('https://www.youtube.com/watch?v=fjTZhvZfXgY', { loop: [3, 11] }),
        media('https://www.youtube.com/watch?v=fjTZhvZfXgY', { loop: [14, 17] }),
        media('https://www.youtube.com/watch?v=fjTZhvZfXgY', { loop: [23, 29] }),
      ]),
    ],
    foot1: 'Campaña producida con estética cinematográfica 16:9, integrando dirección de arte física y postproducción digital.',
    foot2: 'Reconocida por su impacto en audiencia Gen-Z y agotamiento de existencias del merchandising en las primeras 48 horas.',
  },
  {
    id: 'doritos-f1', title: 'DORITOS X F1', headerTitle: 'DORITOS<br>X F1', cat: 'Integrated Campaign', date: 'MAY 2026',
    cover: us('1568605117036-5fe5e7bab0b7'), logo: 'https://upload.wikimedia.org/wikipedia/commons/3/33/F1.svg',
    desc1: 'El snack más crujiente del mundo entra en el paddock de la Fórmula 1. Una campaña global que conecta la telemetría del sonido con la adrenalina del asfalto.',
    desc2: 'Activación 360º en circuitos internacionales, experiencia web interactiva y coleccionables exclusivos a escala.',
    info1: '¿Qué suena más fuerte: un motor V6 híbrido a 15.000 RPM o el crujido de un Doritos en mitad de la clasificación? Bajo esta premisa creamos "Apex Crunch", llevando la marca al corazón de cada Gran Premio.',
    info2: 'Desarrollamos desde el diseño de libreas personalizadas para el show-car oficial hasta un sistema de participación en tiempo real durante las carreras en 12 países.',
    role: 'CREATIVE DIRECTION', client: 'PEPSICO // DORITOS',
    hero: media(us('1568605117036-5fe5e7bab0b7'), { ratio: '16/9', label: 'Foto + concepto' }),
    blocks: [
      media('https://www.w3schools.com/html/mov_bbb.mp4', { ratio: '16/9', label: 'Case study video' }),
      grid(3, '3/4.2', [
        media(us('1541447271487-09612b3f49f7'), { label: 'Poster 01 // Monaco' }),
        media(us('1517524008697-84bbe3c3fd98'), { label: 'Poster 02 // Silverstone' }),
        media(us('1503376780353-7e6692767b70'), { label: 'Poster 03 // Las Vegas' }),
      ]),
      grid(2, '1/1', [
        media(us('1552519507-da3b142c6e3d'), { label: 'Foto real' }),
        media(us('1511632765486-a01980e01a18'), { label: 'Gente prom' }),
      ]),
      media(us('1451187580459-43490279c0fa'), { ratio: '21/7', label: 'Países // Global tour' }),
      media(us('1492684223066-81342ee5ff30'), { ratio: '16/9', label: 'Fan zone' }),
      grid(2, '1/1', [
        media(us('1617788138017-80ad40651399'), { label: '360 coche' }),
        media(us('1621447504864-d8686e12698c'), { label: '360 dorito' }),
      ]),
      media(us('1540039155733-5bb30b53aa14'), { ratio: '16/9', label: 'Paddock' }),
      grid(4, '1/1', [
        media(us('1578269174936-2709b6aeb913'), { label: 'Premio 01' }),
        media(us('1567427017947-545c5f8d16ad'), { label: 'Premio 02' }),
        media(us('1513151233558-d860c5398176'), { label: 'Premio 03' }),
        media(us('1531685250784-7569952593d2'), { label: 'Premio 04' }),
      ]),
      media('EMBED:doritos', { ratio: '9/16', width: '32%', label: 'Interactivo' }),
      media(us('1504868584819-f8e8b4b6d7e3'), { ratio: '16/9', label: 'Board // Overview' }),
    ],
    foot1: 'Integración en directo con datos oficiales de carrera para activar descuentos según adelantamientos en pista.',
    foot2: 'Más de 2.4 millones de interacciones registradas en el microsite durante el primer fin de semana de Gran Premio.',
  },
  {
    id: 'mcd-3am', title: "MCDONALD'S 3.AM", headerTitle: "MCDONALD'S<br>3.AM", cat: 'Film & Print', date: 'NOV 2025',
    cover: us('1509198397868-475647b2a1e5'), logo: MCD,
    desc1: 'A las 3 de la mañana la ciudad cambia sus reglas, pero hay un faro dorado que permanece encendido. Una campaña visual sobre la vida nocturna y los antojos de madrugada.',
    desc2: 'Fotografía en clave baja con ópticas anamórficas Arri, gráfica exterior minimalista y piezas audiovisuales con atmósfera neo-noir.',
    info1: 'A partir de las 3:00 AM no hacen falta titulares explicativos: solo el brillo cálido de un McAuto reflejado sobre el asfalto húmedo. La campaña captura ese instante exacto de regreso a casa.',
    info2: 'Compuesta por un film central, tres cortes documentales de personajes nocturnos (Takes) y una serie de gráficas de exterior donde la luz de las bolsas de papel ilumina la escena.',
    role: 'PHOTOGRAPHY & DIRECTION', client: "MCDONALD'S NIGHTS",
    hero: media(us('1509198397868-475647b2a1e5'), { ratio: '16/9', label: 'Concepto // 3.AM atmosphere' }),
    blocks: [
      media('https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', { ratio: '16/9', label: 'Main film 3.AM' }),
      grid(3, '16/9', [
        media(us('1514525253161-7a46d19cd819'), { label: 'Take 01 // After party' }),
        media(us('1470225620780-dba8ba36b745'), { label: 'Take 02 // Night shift' }),
        media(us('1517248135467-4c7edcad34c4'), { label: 'Take 03 // Drive-thru' }),
      ]),
      print('right', media(us('1550547660-d9450f859349'), { ratio: '16/10', label: 'Print 01 // Golden glow' }), 'BOARD 01 // LUZ CÁLIDA', 'Fotografía disparada sin iluminación artificial externa salvo el propio interior de la bolsa iluminada a 2700K en plena madrugada.'),
      print('left', media(us('1568901346375-23c9450c58cd'), { ratio: '16/10', label: 'Print 02 // Late bite' }), 'BOARD 02 // HALACIÓN', 'Uso de filtros de difusión negros (Black Pro-Mist) sobre lentes Arri para recrear el halo nostálgico de las farolas urbanas a las 3:00 AM.'),
      print('right', media(us('1586190848861-99aa4a171e90'), { ratio: '16/10', label: 'Print 03 // Drive home' }), 'BOARD 03 // SILENCIO', 'Composición limpia sin logotipos invasivos: la silueta del producto y la hora exacta bastan para activar el reconocimiento inmediato.'),
      media(us('1519501025264-65ba15a82390'), { ratio: '16/9', label: 'MKP // Billboard nocturno' }),
      grid(2, '4/3', [
        media(us('1477959858617-67f85cf4f1df'), { label: 'MKP // Mupi urbano 01' }),
        media(us('1480714378408-67cf0d13bc1b'), { label: 'MKP // Mupi urbano 02' }),
      ]),
    ],
    foot1: 'Despliegue en soportes digitales DOOH programados para encenderse únicamente entre las 00:00 y las 05:00 de la madrugada.',
    foot2: 'Incremento del 28% en pedidos nocturnos de McAuto y McDelivery en las zonas metropolitanas activadas.',
  },
  {
    id: 'cheetos-avengers', title: 'CHEETOS X AVENGERS', headerTitle: 'CHEETOS X<br>AVENGERS', cat: 'Brand Activation', date: 'JAN 2026',
    cover: `${AV}/00_portada.webp`, logo: `${AV}/logo_cheetos_x_avengers.svg`,
    desc1: 'Cheetos llegaba a Avengers: Doomsday con media máscara de Doom o de Ant-Man impresa en la bolsa. La convertimos en una experiencia móvil: te pones la bolsa delante de la cara, el iframe te escanea y descubres en qué bando estás.',
    desc2: '¿Héroe o villano? Campaña de Cheetos (PepsiCo) con TBWA\\España: carteles, iframe móvil y el sistema visual que lo une todo.',
    info1: 'La bolsa deja de ser solo envase: con media máscara impresa, es la entrada a la experiencia. Dos bandos y dos colores: verde para los villanos, rojo para los héroes.',
    info2: 'Dirección de arte de todo el sistema: carteles, interfaz del iframe, botones, marcos y los boards con los que se construyó.',
    role: 'ART DIRECTION', client: 'CHEETOS · PEPSICO // TBWA\\ESPAÑA',
    hero: media(`${AV}/01_intro_con_musica.mp4`, { ratio: '16/9', sound: true }),
    blocks: [
      grid(3, '1/1.414', ['02a_cartel_doom_tony', '02b_cartel_antman', '02c_cartel_antorcha_humana'].map(n => media(`${AV}/${n}.webp`))),
      media(`${AV}/03_funcionamiento_iframe.mp4`, { ratio: '16/10' }),
      grid(4, '4/5', ['04a_construccion_boton', '04b_construccion_aro', '04c_construccion_arco', '04d_construccion_puas'].map(n => media(`${AV}/${n}.mp4`))),
      media(`${AV}/05_board_construccion.mp4`, { ratio: '16/10' }),
      media(`${AV}/06_board_sistema_visual.mp4`, { ratio: '8/3' }),
      media(`${AV}/07_carrusel_pantallas_iframe.mp4`, { ratio: '16/3' }),
      grid(2, '4/5', [media(`${AV}/08a_iframe_desmontado_villano_verde.mp4`), media(`${AV}/08b_iframe_desmontado_heroe_rojo.mp4`)]),
      grid(2, '16/9', [media(`${AV}/09a_pantalla_despiezada.mp4`), media(`${AV}/09b_kit_marcos.mp4`)]),
      media(`${AV}/10_board_cannes_final.webp`, { ratio: '16/10' }),
    ],
  },
  {
    id: 'luz-neon', title: 'LUZ NEÓN', cat: 'Photography', date: 'AUG 2025',
    cover: us('1492691527719-9d1e07e534b4'),
    desc1: 'Exploración lumínica sobre contraste cromático y reflejos nocturnos en entornos urbanos.',
    desc2: 'Rodado íntegramente con ópticas de cine formato 16:9 buscando texturas orgánicas.',
    hero: media(us('1542051841857-5f90071e7989'), { ratio: '16/9' }),
    blocks: [
      grid(2, '4/5', [media(us('1605810230434-7631ac76ec81')), media(us('1518131672697-613becd4fab5'))]),
      media(us('1485846234645-a62644f84728'), { ratio: '21/9' }),
    ],
  },
  {
    id: 'higgsfield', title: 'HIGGSFIELD', cat: 'Visual Identity', date: 'OCT 2025',
    cover: us('1542051841857-5f90071e7989'),
    desc1: 'Estética de estudio cinematográfico con iluminación dramática y narrativa visual minimalista.',
    desc2: 'Equilibrio entre dirección de arte clásica e innovación digital.',
    hero: media(us('1536440136628-849c177e76a1'), { ratio: '16/9' }),
    blocks: [
      grid(2, '4/5', [media(us('1440404653325-ab127d49abc1')), media(us('1605810230434-7631ac76ec81'))]),
      grid(2, '1/1', [media(us('1485846234645-a62644f84728')), media(us('1535016120720-40c746a51d47'))]),
    ],
  },
  {
    id: 'arri-studio', title: 'ARRI STUDIO', cat: 'CGI & Film', date: 'DEC 2025',
    cover: us('1518131672697-613becd4fab5'),
    desc1: 'Producción técnica enfocada en la fidelidad del color, grano cinematográfico y profundidad de campo.',
    desc2: 'Dirección creativa para campañas de moda y cultura contemporánea.',
    hero: media(us('1485846234645-a62644f84728'), { ratio: '16/9' }),
    blocks: [
      grid(4, '3/4', [media(us('1585647347384-2593bc35786b')), media(us('1536440136628-849c177e76a1')), media(us('1542051841857-5f90071e7989')), media(us('1605810230434-7631ac76ec81'))]),
      media(us('1440404653325-ab127d49abc1'), { ratio: '21/9' }),
    ],
  },
];

const IMG = {
  a: '1618005182384-a83a8bd57fbe', b: '1605810230434-7631ac76ec81', c: '1536440136628-849c177e76a1',
  d: '1492691527719-9d1e07e534b4', e: '1585647347384-2593bc35786b', f: '1440404653325-ab127d49abc1',
  g: '1512486130939-2c4f79935e4f', h: '1481627834876-b7833e8f5570', i: '1502602898657-3e91760cbb34',
  j: '1611162617474-5b21e879e113', k: '1614741118867-65814231498b', l: '1542314831-068cd1dbfeeb',
};
const ph = ids => ids.split('').map(c => us(IMG[c]));
const MONI_H = `${CL}/video/upload/v1789131546/completo_monidero.mp4`;
const MONI_V = `${CL}/video/upload/v1792336698/SaveClip.App_AQM_UeVfJINF46vnrUVUN8_FoSJTZKVxuwMQfpks2bKpNvdIZwqm7Vkk36tubfNhxRF4FY_DsXP1zDmt2nJddCSGMW05P1fX5GMDaUY.mp4`;

// DESIGN: un carrusel por post. slides = fotos y/o .mp4, en orden, formato 4:5.
// desc: una línea que se lee bajo el nombre (en móvil y en el índice de desktop).
// >>> Sustituye los placeholders por tus posts reales <<<
export const DESIGN = [
  { title: 'disasterIDego', tag: 'Post', desc: 'Self identity explorations', slides: ['../assets/design/01_disasteridego/01_18209950984340491.mp4', '../assets/design/01_disasteridego/02_18084216089148081.jpg', '../assets/design/01_disasteridego/03_17967431211088092.mp4', '../assets/design/01_disasteridego/04_18267870397295291.jpg', '../assets/design/01_disasteridego/05_18136496125564258.mp4', '../assets/design/01_disasteridego/06_17917789827184114.mp4', '../assets/design/01_disasteridego/07_18107991721751717.mp4', '../assets/design/01_disasteridego/08_18112687372916240.mp4', '../assets/design/01_disasteridego/09_18086714582630531.jpg'] },
  { title: 'Nuevo Trofeo JMM', tag: 'Post', desc: '', slides: ['../assets/design/02_jmm/01_PLACEHOLDER_captura-ig.jpg', '../assets/design/02_jmm/02_PLACEHOLDER_captura-ig.jpg', '../assets/design/02_jmm/03_PLACEHOLDER_captura-ig.jpg', '../assets/design/02_jmm/04_PLACEHOLDER_captura-ig.jpg', '../assets/design/02_jmm/05_PLACEHOLDER_captura-ig.jpg', '../assets/design/02_jmm/06_PLACEHOLDER_captura-ig.jpg', '../assets/design/02_jmm/07_PLACEHOLDER_captura-ig.jpg', '../assets/design/02_jmm/08_PLACEHOLDER_captura-ig.jpg', '../assets/design/02_jmm/09_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'FEROX', tag: 'Post', desc: 'Stay unseen', slides: ['../assets/design/03_ferox/01_17848756680536029.jpg', '../assets/design/03_ferox/02_17854992768537127.jpg', '../assets/design/03_ferox/03_17866620954452371.mp4', '../assets/design/03_ferox/04_17914993416064194.jpg', '../assets/design/03_ferox/05_18106065511508612.jpg', '../assets/design/03_ferox/06_18072583241331037.jpg', '../assets/design/03_ferox/07_17925417849113298.jpg', '../assets/design/03_ferox/08_18052520171560342.mp4', '../assets/design/03_ferox/09_17856952746529867.jpg', '../assets/design/03_ferox/10_17978231975875164.mp4', '../assets/design/03_ferox/11_18052539233531986.jpg', '../assets/design/03_ferox/12_18282126493302789.jpg'] },
  { title: 'disasterIDego', tag: 'Post', desc: 'piezas 2026', slides: ['../assets/design/04_disasteridego-2026/01_18117065125627854.mp4', '../assets/design/04_disasteridego-2026/02_17899758897467187.mp4', '../assets/design/04_disasteridego-2026/03_18013945412858991.mp4', '../assets/design/04_disasteridego-2026/04_18254341939305719.mp4', '../assets/design/04_disasteridego-2026/05_17894079966432038.mp4', '../assets/design/04_disasteridego-2026/06_17913204597552832.mp4', '../assets/design/04_disasteridego-2026/07_18075122720690467.jpg', '../assets/design/04_disasteridego-2026/08_18044165078434165.jpg', '../assets/design/04_disasteridego-2026/09_02.webp', '../assets/design/04_disasteridego-2026/10_02.mp4'] },
  { title: 'Artificial Intelligence Explorations', tag: 'Post', desc: '', slides: ['../assets/design/05_ai-explorations/01_18513774970045008.mp4', '../assets/design/05_ai-explorations/02_17885655594312398.jpg', '../assets/design/05_ai-explorations/03_17910085155049126.jpg', '../assets/design/05_ai-explorations/04_17937383150995964.jpg', '../assets/design/05_ai-explorations/05_17984015462696715.jpg', '../assets/design/05_ai-explorations/06_18061078373248681.jpg', '../assets/design/05_ai-explorations/07_18071287064480804.jpg', '../assets/design/05_ai-explorations/08_18073708462769085.jpg', '../assets/design/05_ai-explorations/09_18097354486584448.jpg', '../assets/design/05_ai-explorations/10_18120399175467523.jpg', '../assets/design/05_ai-explorations/11_18148937902386976.jpg', '../assets/design/05_ai-explorations/12_18321390478224771.jpg', '../assets/design/05_ai-explorations/13_18514668196012142.jpg'] },
  { title: 'Indalo', tag: 'Post', desc: '', slides: ['../assets/design/06_indalo/01_18034145831393863.mp4', '../assets/design/06_indalo/02_18070583482959770.jpg', '../assets/design/06_indalo/03_18092384758617646.mp4', '../assets/design/06_indalo/04_18129465796439171.mp4', '../assets/design/06_indalo/05_18047041343627350.mp4', '../assets/design/06_indalo/06_17863863537421085.jpg', '../assets/design/06_indalo/07_18010575176761982.mp4'] },
  { title: 'Micro Graphics', tag: 'Post', desc: 'serie 06', slides: ['../assets/design/07_micro-graphics/01_17912456993996609.jpg', '../assets/design/07_micro-graphics/02_18473439553066070.jpg', '../assets/design/07_micro-graphics/03_17906614878104610.jpg', '../assets/design/07_micro-graphics/04_18059514281154086.jpg', '../assets/design/07_micro-graphics/05_18058892894119474.jpg', '../assets/design/07_micro-graphics/06_17963219507873623.jpg', '../assets/design/07_micro-graphics/07_18352452040197385.jpg', '../assets/design/07_micro-graphics/08_18089881582604806.jpg', '../assets/design/07_micro-graphics/09_17848977960412915.jpg'] },
  { title: 'Take care of what you unwrap', tag: 'Post', desc: '', slides: ['../assets/design/08_cornetto/01_17962461569811139.jpg', '../assets/design/08_cornetto/02_18058698298656416.jpg', '../assets/design/08_cornetto/03_18430299238079887.jpg', '../assets/design/08_cornetto/04_18131249788374133.jpg', '../assets/design/08_cornetto/05_18354629593184829.jpg', '../assets/design/08_cornetto/06_18244134715263156.jpg'] },
  { title: 'Mazinn', tag: 'Post', desc: 'branding', slides: ['../assets/design/09_mazinn/01_18046058342058464.jpg', '../assets/design/09_mazinn/02_17928670439959594.jpg', '../assets/design/09_mazinn/03_18080873665480432.jpg', '../assets/design/09_mazinn/04_18020740835271799.jpg', '../assets/design/09_mazinn/05_18092830174483324.jpg', '../assets/design/09_mazinn/06_18095401717462791.mp4', '../assets/design/09_mazinn/07_18044190535878980.jpg', '../assets/design/09_mazinn/08_17945375177856523.jpg', '../assets/design/09_mazinn/09_18018643712621320.jpg'] },
  { title: 'Disaster Diego', tag: 'Post', desc: 'llavero, logo y mascota', slides: ['../assets/design/10_disaster-diego-llavero/01_17874216852187701.jpg', '../assets/design/10_disaster-diego-llavero/02_18045257425993389.jpg', '../assets/design/10_disaster-diego-llavero/03_18062312752673915.jpg', '../assets/design/10_disaster-diego-llavero/04_18115648798410010.jpg', '../assets/design/10_disaster-diego-llavero/05_17908840107020651.jpg'] },
  { title: 'Anuario c de c 2024', tag: 'Post', desc: '', slides: ['../assets/design/11_anuario-cdc-2024/01_18329119900195623.mp4', '../assets/design/11_anuario-cdc-2024/02_17863714743239148.jpg', '../assets/design/11_anuario-cdc-2024/03_17940664460910529.mp4', '../assets/design/11_anuario-cdc-2024/04_18024464174432437.jpg', '../assets/design/11_anuario-cdc-2024/05_18150203806336620.mp4'] },
  { title: 'Peaky Blinders', tag: 'Post', desc: '', slides: ['../assets/design/12_peaky-blinders/01_18212762947278567.mp4', '../assets/design/12_peaky-blinders/02_17893096889955758.jpg', '../assets/design/12_peaky-blinders/03_18079061227428101.mp4'] },
  { title: 'Swing(ers) Golf Club', tag: 'Post', desc: '', slides: ['../assets/design/13_swingers-golf/01_PLACEHOLDER_captura-ig.jpg', '../assets/design/13_swingers-golf/02_PLACEHOLDER_captura-ig.jpg', '../assets/design/13_swingers-golf/03_PLACEHOLDER_captura-ig.jpg', '../assets/design/13_swingers-golf/04_PLACEHOLDER_captura-ig.jpg', '../assets/design/13_swingers-golf/05_PLACEHOLDER_captura-ig.jpg', '../assets/design/13_swingers-golf/06_PLACEHOLDER_captura-ig.jpg', '../assets/design/13_swingers-golf/07_PLACEHOLDER_captura-ig.jpg', '../assets/design/13_swingers-golf/08_PLACEHOLDER_captura-ig.jpg', '../assets/design/13_swingers-golf/09_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'Artiko', tag: 'Post', desc: '', slides: ['../assets/design/14_artiko/01_PLACEHOLDER_captura-ig.jpg', '../assets/design/14_artiko/02_PLACEHOLDER_captura-ig.jpg', '../assets/design/14_artiko/03_PLACEHOLDER_captura-ig.jpg', '../assets/design/14_artiko/04_PLACEHOLDER_captura-ig.jpg', '../assets/design/14_artiko/05_PLACEHOLDER_captura-ig.jpg', '../assets/design/14_artiko/06_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'STR', tag: 'Post', desc: '', slides: ['../assets/design/15_str/01_PLACEHOLDER_captura-ig.jpg', '../assets/design/15_str/02_PLACEHOLDER_captura-ig.jpg', '../assets/design/15_str/03_PLACEHOLDER_captura-ig.jpg', '../assets/design/15_str/04_PLACEHOLDER_captura-ig.jpg', '../assets/design/15_str/05_PLACEHOLDER_captura-ig.jpg', '../assets/design/15_str/06_PLACEHOLDER_captura-ig.jpg', '../assets/design/15_str/07_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'Flores', tag: 'Post', desc: '', slides: ['../assets/design/16_flores/01_PLACEHOLDER_captura-ig.jpg', '../assets/design/16_flores/02_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'Visual', tag: 'Post', desc: '', slides: ['../assets/design/17_visual/01_PLACEHOLDER_captura-ig.jpg', '../assets/design/17_visual/02_PLACEHOLDER_captura-ig.jpg', '../assets/design/17_visual/03_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'Poster series 2023', tag: 'Post', desc: '', slides: ['../assets/design/18_poster-series/01_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/02_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/03_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/04_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/05_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/06_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/07_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/08_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/09_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/10_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/11_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/12_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/13_PLACEHOLDER_captura-ig.jpg', '../assets/design/18_poster-series/14_PLACEHOLDER_captura-ig.jpg'] },
];

export const CONTENT = [
  { src: '../assets/content/01_tour-cdc-2025/01_PLACEHOLDER_captura-ig.jpg', ratio: '133/237', title: 'Tour c de c 2025', desc: '' },
  { src: '../assets/content/02_mazinn-crew-reto/01_PLACEHOLDER_captura-ig.jpg', ratio: '133/237', title: 'Mazinn Crew', desc: 'qué opinan los jóvenes de las marcas' },
  { src: '../assets/content/03_mazinn-crew-verano/01_PLACEHOLDER_captura-ig.jpg', ratio: '133/237', title: 'Mazinn Crew', desc: 'Currar en verano' },
  { src: MONI_V, ratio: '9/16', title: 'Monidero reel', desc: 'Descripción breve del clip (por rellenar).' },
  { src: MONI_H, ratio: '16/9', title: 'Monidero film', desc: 'Descripción breve del clip (por rellenar).' },
];

// ABOUT: las marcas salen de tu portfolio; bio, recorrido y premios están POR RELLENAR.
export const ABOUT = {
  bio: 'Disasterdiego es esa persona que me gustaría ser más veces. Un desastre muy mío: la única constante es el fallo.',
  brands: ["McDonald's", 'Monopoly', 'Doritos', 'PepsiCo', 'Formula 1', 'Cheetos', 'Marvel', 'ARRI', 'Higgsfield'],
  // Logos en monocromo; las marcas sin archivo salen como palabra
  logos: {
    "McDonald's": MCD,
    'Formula 1': 'https://upload.wikimedia.org/wikipedia/commons/3/33/F1.svg',
    Marvel: 'https://upload.wikimedia.org/wikipedia/commons/b/b9/Marvel_Logo.svg',
  },
  short: 'Director de arte. Publicidad, diseño y contenido para marcas que no se conforman con lo correcto.',
  now: { what: '[Puesto actual]', where: '[Dónde trabajas ahora]' },
  career: [
    { when: '[Año — año]', what: '[Puesto]', where: '[Empresa]', desc: '[Una línea sobre lo que hiciste allí: marcas, proyectos, lo que aprendiste]' },
    { when: '[Año — año]', what: '[Puesto]', where: '[Empresa]', desc: '[Una línea sobre lo que hiciste allí: marcas, proyectos, lo que aprendiste]' },
    { when: '[Año — año]', what: '[Puesto]', where: '[Empresa]', desc: '[Una línea sobre lo que hiciste allí: marcas, proyectos, lo que aprendiste]' },
  ],
  awards: [
    { when: '[Año]', what: '[Premio]', where: '[Organización]' },
    { when: '[Año]', what: '[Premio]', where: '[Organización]' },
  ],
};

// ============================================================
//  INGLÉS: cada texto de arriba con su traducción. Si cambias un texto en español,
//  cambia aquí la clave (el texto en español) y su versión en inglés.
// ============================================================
addDict({
  // Monidero
  'Drop exclusivo de street-fashion nacido de la alianza entre Monopoly y McDonald’s. Una pieza icónica diseñada para guardar las etiquetas del juego.': 'An exclusive street-fashion drop born from the alliance between Monopoly and McDonald’s. An iconic piece designed to hold the game’s stickers.',
  'Dirección de arte cinematográfica, texturas táctiles inspiradas en el icónico packaging y una campaña digital bajo el concepto "It’s Lava".': 'Cinematic art direction, tactile textures inspired by the iconic packaging and a digital campaign built on the concept "It’s Lava".',
  'El reto consistía en transformar una promoción clásica de fast-food en un objeto de deseo dentro de la cultura hypebeast. Así nació MONIDERO: el primer bolso térmico y porta-etiquetas diseñado exclusivamente para coleccionistas de Monopoly.': 'The challenge was to turn a classic fast-food promotion into an object of desire within hypebeast culture. That is how MONIDERO was born: the first insulated bag and sticker holder designed exclusively for Monopoly collectors.',
  'Toda la producción visual se rodó buscando un look de estudio contundente, resaltando el relieve del tejido amarillo y el contraste con el morado corporativo de la casilla más codiciada del tablero.': 'The whole visual production was shot for a bold studio look, highlighting the relief of the yellow fabric against the corporate purple of the most coveted square on the board.',
  'CAMIÓN MONIDERO': 'MONIDERO TRUCK',
  'La segunda fase de la campaña trasladó el universo táctil del Monidero a una serie de spots audiovisuales de alto impacto para televisión conectada, redes sociales y pantallas digitales en restaurantes.': 'The second phase of the campaign took the tactile world of the Monidero into a series of high-impact spots for connected TV, social media and digital screens in restaurants.',
  'Cada pieza explora la tensión por conseguir las propiedades ganadoras antes de que se agoten, utilizando planos macro, diseño sonoro ASMR y transiciones dinámicas.': 'Each piece explores the rush to get the winning properties before they run out, using macro shots, ASMR sound design and dynamic transitions.',
  'Spot principal // Monopoly Moni': 'Main spot // Monopoly Moni',
  'Campaña producida con estética cinematográfica 16:9, integrando dirección de arte física y postproducción digital.': 'A campaign produced with a cinematic 16:9 look, combining physical art direction and digital post-production.',
  'Reconocida por su impacto en audiencia Gen-Z y agotamiento de existencias del merchandising en las primeras 48 horas.': 'Recognised for its impact on a Gen-Z audience; the merchandise sold out within the first 48 hours.',
  // Doritos × F1
  'El snack más crujiente del mundo entra en el paddock de la Fórmula 1. Una campaña global que conecta la telemetría del sonido con la adrenalina del asfalto.': 'The crunchiest snack in the world enters the Formula 1 paddock. A global campaign that connects sound telemetry with the adrenaline of the track.',
  'Activación 360º en circuitos internacionales, experiencia web interactiva y coleccionables exclusivos a escala.': 'A 360º activation at international circuits, an interactive web experience and exclusive scale collectibles.',
  '¿Qué suena más fuerte: un motor V6 híbrido a 15.000 RPM o el crujido de un Doritos en mitad de la clasificación? Bajo esta premisa creamos "Apex Crunch", llevando la marca al corazón de cada Gran Premio.': 'What sounds louder: a hybrid V6 engine at 15,000 RPM or the crunch of a Dorito in the middle of qualifying? From that premise we created "Apex Crunch", taking the brand to the heart of every Grand Prix.',
  'Desarrollamos desde el diseño de libreas personalizadas para el show-car oficial hasta un sistema de participación en tiempo real durante las carreras en 12 países.': 'We developed everything from custom liveries for the official show car to a real-time participation system during races in 12 countries.',
  'Foto + concepto': 'Photo + concept',
  'Foto real': 'Real photo',
  'Gente prom': 'Promo crowd',
  'Países // Global tour': 'Countries // Global tour',
  '360 coche': '360 car',
  'Premio 01': 'Prize 01', 'Premio 02': 'Prize 02', 'Premio 03': 'Prize 03', 'Premio 04': 'Prize 04',
  'Interactivo': 'Interactive',
  'Integración en directo con datos oficiales de carrera para activar descuentos según adelantamientos en pista.': 'Live integration with official race data to unlock discounts based on overtakes on track.',
  'Más de 2.4 millones de interacciones registradas en el microsite durante el primer fin de semana de Gran Premio.': 'More than 2.4 million interactions on the microsite during the first Grand Prix weekend.',
  // McDonald's 3.AM
  'A las 3 de la mañana la ciudad cambia sus reglas, pero hay un faro dorado que permanece encendido. Una campaña visual sobre la vida nocturna y los antojos de madrugada.': 'At 3 a.m. the city changes its rules, but one golden beacon stays on. A visual campaign about nightlife and late-night cravings.',
  'Fotografía en clave baja con ópticas anamórficas Arri, gráfica exterior minimalista y piezas audiovisuales con atmósfera neo-noir.': 'Low-key photography with Arri anamorphic lenses, minimalist outdoor graphics and films with a neo-noir atmosphere.',
  'A partir de las 3:00 AM no hacen falta titulares explicativos: solo el brillo cálido de un McAuto reflejado sobre el asfalto húmedo. La campaña captura ese instante exacto de regreso a casa.': 'After 3:00 AM there is no need for explanatory headlines: just the warm glow of a McDrive reflected on wet asphalt. The campaign captures that exact moment on the way home.',
  'Compuesta por un film central, tres cortes documentales de personajes nocturnos (Takes) y una serie de gráficas de exterior donde la luz de las bolsas de papel ilumina la escena.': 'A main film, three documentary cuts about night characters (Takes) and a series of outdoor graphics where the light from the paper bags lights the scene.',
  'Concepto // 3.AM atmosphere': 'Concept // 3.AM atmosphere',
  'BOARD 01 // LUZ CÁLIDA': 'BOARD 01 // WARM LIGHT',
  'Fotografía disparada sin iluminación artificial externa salvo el propio interior de la bolsa iluminada a 2700K en plena madrugada.': 'Shot with no external artificial light other than the inside of the bag itself, lit at 2700K in the middle of the night.',
  'BOARD 02 // HALACIÓN': 'BOARD 02 // HALATION',
  'Uso de filtros de difusión negros (Black Pro-Mist) sobre lentes Arri para recrear el halo nostálgico de las farolas urbanas a las 3:00 AM.': 'Black Pro-Mist diffusion filters on Arri lenses recreate the nostalgic halo of street lamps at 3:00 AM.',
  'BOARD 03 // SILENCIO': 'BOARD 03 // SILENCE',
  'Composición limpia sin logotipos invasivos: la silueta del producto y la hora exacta bastan para activar el reconocimiento inmediato.': 'A clean composition with no intrusive logos: the product’s silhouette and the exact time are enough for instant recognition.',
  'MKP // Billboard nocturno': 'MKP // Night billboard',
  'MKP // Mupi urbano 01': 'MKP // Street poster 01',
  'MKP // Mupi urbano 02': 'MKP // Street poster 02',
  'Despliegue en soportes digitales DOOH programados para encenderse únicamente entre las 00:00 y las 05:00 de la madrugada.': 'Rolled out on DOOH screens programmed to switch on only between 00:00 and 05:00.',
  'Incremento del 28% en pedidos nocturnos de McAuto y McDelivery en las zonas metropolitanas activadas.': 'A 28% rise in late-night McDrive and McDelivery orders in the activated metropolitan areas.',
  // Cheetos × Avengers
  'Cheetos llegaba a Avengers: Doomsday con media máscara de Doom o de Ant-Man impresa en la bolsa. La convertimos en una experiencia móvil: te pones la bolsa delante de la cara, el iframe te escanea y descubres en qué bando estás.': 'Cheetos arrived at Avengers: Doomsday with half a Doom or Ant-Man mask printed on the bag. We turned it into a mobile experience: hold the bag up to your face, the iframe scans you and you find out which side you’re on.',
  '¿Héroe o villano? Campaña de Cheetos (PepsiCo) con TBWA\\España: carteles, iframe móvil y el sistema visual que lo une todo.': 'Hero or villain? A Cheetos (PepsiCo) campaign with TBWA\\España: posters, a mobile iframe and the visual system that ties it all together.',
  'La bolsa deja de ser solo envase: con media máscara impresa, es la entrada a la experiencia. Dos bandos y dos colores: verde para los villanos, rojo para los héroes.': 'The bag stops being just packaging: with half a mask printed on it, it becomes the way into the experience. Two sides, two colours: green for the villains, red for the heroes.',
  'Dirección de arte de todo el sistema: carteles, interfaz del iframe, botones, marcos y los boards con los que se construyó.': 'Art direction for the whole system: posters, the iframe interface, buttons, frames and the boards it was built from.',
  // Luz neón, Higgsfield, Arri Studio
  'Exploración lumínica sobre contraste cromático y reflejos nocturnos en entornos urbanos.': 'A study of light, colour contrast and night reflections in urban settings.',
  'Rodado íntegramente con ópticas de cine formato 16:9 buscando texturas orgánicas.': 'Shot entirely on 16:9 cinema lenses in search of organic textures.',
  'Estética de estudio cinematográfico con iluminación dramática y narrativa visual minimalista.': 'A cinematic studio look with dramatic lighting and minimalist visual storytelling.',
  'Equilibrio entre dirección de arte clásica e innovación digital.': 'A balance between classic art direction and digital innovation.',
  'Producción técnica enfocada en la fidelidad del color, grano cinematográfico y profundidad de campo.': 'Technical production focused on colour fidelity, film grain and depth of field.',
  'Dirección creativa para campañas de moda y cultura contemporánea.': 'Creative direction for fashion and contemporary culture campaigns.',
  // Design
  'Identidad': 'Identity',
  'Identidad personal: fotocopia, tribal y negativo. Un sistema hecho de errores.': 'Personal identity: photocopy, tribal and negative. A system made of mistakes.',
  'Carrusel del drop Monopoly × McDonald’s: producto, textura y campaña.': 'Carousel for the Monopoly × McDonald’s drop: product, texture and campaign.',
  '[Una línea sobre el proyecto: qué es y para quién]': '[One line about the project: what it is and who it is for]',
  // Content
  'Descripción breve del clip (por rellenar).': 'Short description of the clip (to be added).',
  // About
  'Disasterdiego es esa persona que me gustaría ser más veces. Un desastre muy mío: la única constante es el fallo.': 'Disasterdiego is the person I would like to be more often. A disaster all my own: the only constant is failure.',
  'Director de arte. Publicidad, diseño y contenido para marcas que no se conforman con lo correcto.': 'Art director. Advertising, design and content for brands that won’t settle for just right.',
  '[Puesto actual]': '[Current role]', '[Dónde trabajas ahora]': '[Where you work now]',
  '[Año — año]': '[Year — year]', '[Puesto]': '[Role]', '[Empresa]': '[Company]',
  '[Una línea sobre lo que hiciste allí: marcas, proyectos, lo que aprendiste]': '[One line about what you did there: brands, projects, what you learned]',
  '[Año]': '[Year]', '[Premio]': '[Award]', '[Organización]': '[Organisation]',
});

advertising.forEach(p => { p.world = 'advertising'; });

export const PROJECTS = { advertising };
export const findProject = id => advertising.find(p => p.id === id);
