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
// >>> Cuando me pases tu foto nueva: HOME_IMAGE = 'assets/home/nueva.jpg' y HOME_SIMULATE = false <<<
export const HOME_UNDER = 'assets/home/under.webp';
export const HOME_IMAGE = 'assets/home/top.webp';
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
const MCD = 'https://upload.wikimedia.org/wikipedia/commons/3/36/McDonald%27s_Golden_Arches.svg';
// Casos de Advertising (entrega del 14/12/2026): medios en Cloudinary, una carpeta por caso
const MO = `${CL}/image/upload/f_auto,q_auto/monidero`;
const MOV = `${CL}/video/upload/monidero`;
const DF = `${CL}/image/upload/f_auto,q_auto/doritos`;
const DFV = `${CL}/video/upload/doritos`;
const AV = `${CL}/image/upload/f_auto,q_auto/avengers`;
const AVV = `${CL}/video/upload/avengers`;
const M3 = `${CL}/image/upload/f_auto,q_auto/mcd-3am`;
const M3V = `${CL}/video/upload/mcd-3am`;
const JM = `${CL}/image/upload/f_auto,q_auto/jmm`;
const JMV = `${CL}/video/upload/jmm`;
const CC = `${CL}/image/upload/f_auto,q_auto/cdec`;
const CCV = `${CL}/video/upload/cdec`;
const DP = `${CL}/image/upload/f_auto,q_auto/dia-del-padre`;
const DPV = `${CL}/video/upload/dia-del-padre`;

const advertising = [
  {
    id: 'monidero', title: "MONIDERO", headerTitle: "MONIDERO<br>MONOPOLY X MCD", cat: "Art Direction", date: "AUG 2026", // CONFIRMAR fecha
    cover: `${CL}/image/upload/f_auto,q_auto/1`, logo: MCD, // portada: la que ya tenía la web
    desc1: "Si es dinero, merece un monedero.",
    desc2: "Este año, las etiquetas de Monopoly en McDonald’s eran dinero. Les dimos un sitio donde guardarlas.",
    info1: "Este año, cada etiqueta de Monopoly en McDonald’s era dinero dentro del juego: los Moni. Y el dinero no se lleva suelto en el bolsillo de atrás.",
    info2: "Hicimos el sitio donde guardarlo: un monedero con It’s Lava. Monedero + Moni: Monidero. Salió por drops, como una colección de moda.",
    role: "CREATIVE ART DIRECTION · MOTION", client: "MCDONALD’S ESPAÑA · MONOPOLY // TBWA\\ESPAÑA",
    hero: media(`${MOV}/01_spot.mp4`, { ratio: '16/9', sound: true }),
    blocks: [
      grid(2, '16/9', ['02a_fragmento_spot', '02b_fragmento_spot', '02c_fragmento_spot', '02d_fragmento_spot'].map(n => media(`${MOV}/${n}.mp4`))),
      grid(2, '16/9', [media(`${MO}/03a_contraluz`), media(`${MO}/03b_metro`)]),
      media(`${MO}/04_de_dia`, { ratio: '16/9' }),
      media(`${MOV}/05_despiece.mp4`, { ratio: '16/9' }),
      media('IFRAME:embed/monidero/giro.html', { ratio: '16/9', label: 'Arrastra para girarlo' }), // necesita iframe.patch
      // 07 · piezas del caso actual: ya están en Cloudinary, se reutilizan tal cual
      grid(2, '16/9', [
        media(`${CL}/image/upload/f_auto,q_auto/1`),
        media(`${CL}/image/upload/v1792022029/2.png`),
        media(`${MOV}/07c_caso_actual.mp4`),
        media(`${CL}/image/upload/v1792022043/4.png`),
      ]),
      heading('CAMIÓN MONIDERO'),
      text("Lo paseamos por Serrano y las calles más ricas de Madrid.",
        "Para hablar de dinero a los que más saben de dinero."),
      media(`${MOV}/09_camion_construccion.mp4`, { ratio: '16/9' }),
      media(`${MO}/10_camion_calle`, { ratio: '16/9' }),
      media(`${MOV}/11_reel_camion.mp4`, { ratio: '9/16', width: '34%', sound: true }),
      grid(2, '1/1.03', [media(`${MO}/12a_camion_cenital`), media(`${MO}/12b_camion_rueda`)]),
      heading("LA CAMPAÑA DE MONOPOLY"),
      text("El Monidero nace de la campaña de Monopoly de este año: cada etiqueta, dinero dentro del juego.",
        "Aquí, el spot: el origen de todo y la razón de que hiciera falta un monedero."),
      media(`${MOV}/13_spot_monopoly.mp4`, { ratio: '16/9', sound: true, label: 'Spot principal // Monopoly Moni' }),
      grid(3, '16/9', ['14a_loop_spot', '14b_loop_spot', '14c_loop_spot'].map(n => media(`${MOV}/${n}.mp4`))),
    ],
    foot1: "Dirección de arte y motion del objeto y de su lanzamiento, con los equipos de McDonald’s e It’s Lava.",
    foot2: "Una idea tan pequeña como las etiquetas que guarda.",
  },
  {
    id: 'doritos-f1', title: "DORITOS X F1", headerTitle: "DORITOS<br>X F1", cat: "Digital Activation", date: "MAY 2026",
    cover: `${DF}/00_portada`, logo: 'assets/logos/logo_doritos_f1.png',
    desc1: "Por primera vez, el público contra la parrilla de la F1.",
    desc2: "Crunch & Launch: el crujido de Doritos contra el ruido de los motores, decibelio a decibelio.",
    info1: "Por primera vez en la historia, el público podía competir contra la parrilla de la Fórmula 1. ¿Con qué? Con lo más icónico de cada mundo: el ruido del motor y el crujido de un Dorito.",
    info2: "Equiparamos los decibelios. Una experiencia digital, con software propio, sumaba cada crujido en una sola carrera: todos nuestros usuarios contra todas las parrillas de la F1.",
    role: "CREATIVE ART DIRECTION · UI · MOTION", client: "DORITOS · PEPSICO // TBWA\\ESPAÑA",
    hero: media(`${DFV}/01_intro.mp4`, { ratio: '16/9' }),
    blocks: [
      grid(3, '5/7', ['02a_cartel_semaforo', '02b_cartel_dorito', '02c_cartel_coche'].map(n => media(`${DFV}/${n}.mp4`))),
      media(`${DFV}/03_case.mp4`, { ratio: '16/9', sound: true }),
      grid(2, '16/9', ['04a_mecanica', '04b_coche_elementos', '04c_tunel', '04d_parrilla'].map(n => media(`${DFV}/${n}.mp4`))),
      media(`${DFV}/05_logo_3d.mp4`, { ratio: '16/9' }),
      grid(2, '16/9', ['06a_mapa_espana_europa', '06b_coche_de_caras', '06c_madrid_p20_p1', '06d_cinco_relieves'].map(n => media(`${DFV}/${n}.mp4`))),
      media(`${DFV}/07_mapas_hud.mp4`, { ratio: '2400/760' }),
      media(`${DFV}/08_coche_vs_dorito.mp4`, { ratio: '2400/1100' }),
      media(`PREMIOS:assets/doritos/09_premios/`, { ratio: '16/9' }), // necesita codigo/premios.patch
      media('EMBED:doritos', { ratio: '9/16', width: '32%', label: "Pruébalo con tu propio crujido" }), // el iFrame: no se toca
      media(`${DFV}/11_board_iframe.mp4`, { ratio: '16/9' }),
      media(`${DF}/12a_board_movil`, { ratio: '8/5' }),
      media(`${DF}/12b_board_motor`, { ratio: '8/5' }),
      media(`${DF}/12c_board_mordisco`, { ratio: '8/5' }),
    ],
    foot1: "Dirección de arte y UI del iFrame, motion de la experiencia y diseño del merch.",
  },
  {
    id: 'cheetos-avengers', title: "CHEETOS X AVENGERS", headerTitle: "CHEETOS X<br>AVENGERS", cat: "Brand Activation", date: "OCT 2026",
    cover: `${AV}/00_portada`, logo: `assets/logos/logo_cheetos_x_avengers.svg`,
    desc1: "Tu bolsa es la máscara.",
    desc2: "Héroe o villano: con Avengers: Doomsday, cada bolsa de Cheetos te convertía en el que tú eligieras.",
    info1: "Todo el mundo ha querido siempre pertenecer a uno de los dos bandos. Y al de los villanos, más de los que pensamos.",
    info2: "Con la nueva colaboración retamos a los fans a transformarse, con su bolsa, en el héroe o el villano que quisieran. De verdad: con un software creado solo para eso.",
    role: "CREATIVE ART DIRECTION · UI", client: "CHEETOS · PEPSICO // TBWA\\ESPAÑA",
    hero: media(`${AVV}/01_intro_con_musica.mp4`, { ratio: '16/9', sound: true }),
    blocks: [
      grid(3, '1/1.414', ['02a_cartel_doom_tony', '02b_cartel_antman', '02c_cartel_antorcha_humana'].map(n => media(`${AV}/${n}`))),
      media(`${AVV}/03_funcionamiento_iframe.mp4`, { ratio: '16/10' }),
      grid(4, '4/5', ['04a_construccion_boton', '04b_construccion_aro', '04c_construccion_arco', '04d_construccion_puas'].map(n => media(`${AVV}/${n}.mp4`))),
      media(`${AVV}/05_board_construccion.mp4`, { ratio: '16/10' }),
      media(`${AVV}/06_board_sistema_visual.mp4`, { ratio: '8/3' }),
      media(`${AVV}/07_carrusel_pantallas_iframe.mp4`, { ratio: '16/3' }),
      grid(2, '4/5', [media(`${AVV}/08a_iframe_desmontado_villano_verde.mp4`), media(`${AVV}/08b_iframe_desmontado_heroe_rojo.mp4`)]),
      grid(2, '16/9', [media(`${AVV}/09a_pantalla_despiezada.mp4`), media(`${AVV}/09b_kit_marcos.mp4`)]),
      media(`${AV}/10_board_cannes_final`, { ratio: '16/10' }),
    ],
    foot1: "Dirección de arte de todo el sistema: carteles, interfaz del iFrame, botones, marcos y los boards con los que se construyó.",
  },
  {
    id: 'mcd-3am', title: "MCDONALD’S 3 A.M.", headerTitle: "MCDONALD’S<br>3 A.M.", cat: "Film & Print", date: "VERANO 2026", // CONFIRMAR fecha (la ficha dice 2026)
    cover: `${M3}/00_portada_v2`, logo: MCD,
    desc1: "La hora de cierre siempre estuvo en el logo.",
    desc2: "McDonald’s abre hasta las 3 de la madrugada. Lo contamos girando la M noventa grados.",
    info1: "McDonald’s ampliaba su horario hasta las tres de la madrugada. Había que contarlo sin que pareciera un cartel de horarios, y que se leyera de noche y desde el coche.",
    info2: "La respuesta llevaba toda la vida a la vista: la M. Girada noventa grados, es un 3. No añadimos nada, solo cambiamos el punto de vista.",
    role: "CREATIVE ART DIRECTION", client: "MCDONALD’S ESPAÑA // TBWA\\ESPAÑA",
    hero: media(`${M3V}/01_spot.mp4`, { ratio: '16/9' }),
    blocks: [
      ...['02a_print_autovia', '02b_print_barrio', '02c_print_hospital', '02d_print_playa', '02e_print_ocio'].map(n => media(`${M3}/${n}`, { ratio: '3200/1692' })),
      media(`${M3V}/03_transicion.mp4`, { ratio: '16/9' }),
      grid(2, '16/9', [media(`${M3}/04a_mockup_anden`), media(`${M3}/04b_mockup_marquesina`)]),
      heading('ACTIVACIÓN ESPECIAL'),
      text('Después lo construimos. Un A.M. de segmentos sobre el tótem y las letras en el mástil.', 'El propio restaurante dice a qué hora cierra.'),
      media(`${M3V}/05a_activacion.mp4`, { ratio: '16/9' }),
      grid(2, '3/2', ['05b_foto_montaje', '05c_foto_amanecer', '05d_foto_balcon', '05e_foto_coche', '05f_foto_taller', '05g_foto_amigos'].map(n => media(`${M3}/${n}`))),
      media(`${M3V}/06_manecilla.mp4`, { ratio: '1/1', width: '42%' }),
      media(`${M3}/07_board`, { ratio: '8/5' }),
    ],
    foot1: "Un spot y una serie de prints en horizontal, pensados para leerse de noche y desde el coche.",
    foot2: "La M ya lo decía: a las tres, abierto.",
  },
  {
    id: 'jmm', title: "NUEVO TROFEO JMM", headerTitle: "NUEVO TROFEO<br>JMM", cat: "Product Design", date: "OCT 2025", // CONFIRMAR fecha
    cover: `${JM}/00_cover`, logo: 'assets/logos/logo_cdec.svg', // el mismo logo del c de c
    desc1: "¿Qué le das a un niño para que deje de llorar?",
    desc2: "Un juguete o una chuche. A los jóvenes de la publicidad, un premio.",
    info1: "En esta profesión, el reconocimiento se da como una piruleta. Las condiciones para los jóvenes son precarias y a veces abusivas, y los premios sirven para que nos callemos.",
    info2: "Para el concurso del nuevo trofeo al talento joven lo enseñamos tal cual: un premio convertido en juguete. Una C de colores, en blíster, como en la juguetería.",
    role: "CREATIVE ART DIRECTION · CON MARIOLA CLAVERO", client: "C DE C · PREMIO JUAN MARIANO MANCEBO",
    hero: media(`${JMV}/01_hero.mp4`, { ratio: '16/9' }),
    blocks: [
      media(`${JMV}/02_frase.mp4`, { ratio: '18/7' }),
      media(`${JMV}/03_construccion.mp4`, { ratio: '16/9' }),
      media('IFRAME:embed/jmm/trofeo.html', { ratio: '16/9', label: 'Gíralo y apriétalo' }),
      media(`${JMV}/05_pegatinas.mp4`, { ratio: '16/9' }),
      grid(3, '3/4', [media(`${JMV}/06a_bocetos.mp4`), media(`${JMV}/06b_tele.mp4`), media(`${JM}/06c_mano`)]),
      media(`${JMV}/07_caja.mp4`, { ratio: '16/9' }),
      media(`${JMV}/08_tienda.mp4`, { ratio: '16/9' }),
      media('IFRAME:embed/jmm/caja.html', { ratio: '16/9', label: 'Gírala' }),
      media(`${JM}/10_board_caso`, { ratio: '8/5' }),
      media(`${JMV}/11_board_diseno.mp4`, { ratio: '16/9' }),
    ],
    foot1: "Trofeo, blíster, packaging y film: de la C en 3D a la estantería de una juguetería. Con Mariola Clavero.",
    foot2: "No ganamos el concurso. La pregunta sigue en pie.",
  },
  {
    id: 'cdec-tour', title: "TOUR C DE C 2025", headerTitle: "TOUR<br>C DE C 2025", cat: "Film & Campaign", date: "NOV 2024",
    cover: `${CC}/00_portada_v3`, logo: 'assets/logos/logo_cdec.svg',
    desc1: "¿Quién mejor para formar el talento que quien lo premia?",
    desc2: "La campaña del Tour c de c 2025, hecha por alumnos del Tour anterior.",
    info1: "¿Quién mejor para formar el talento creativo que la institución que lo premia en todo el país? El c de c abría el Tour 2025, su puerta a las agencias para estudiantes, y la campaña sale de esa pregunta.",
    info2: "La hicimos alumnos del Tour 2024, de la idea al montaje. Nadie lo podía contar mejor que quien acababa de vivirlo.",
    role: "IDEA · ART DIRECTION · EDITING", client: "CLUB DE CREATIVOS (C DE C)",
    hero: media(`${CCV}/01_intro.mp4`, { ratio: '1920/860' }),
    blocks: [
      grid(3, '9/16', ['02a_pildora_mariola', '02b_pildora_diego', '02c_pildora_sara'].map(n => media(`${CCV}/${n}.mp4`, { sound: true }))),
      grid(3, '4/5', ['03a_matchcut_mariola', '03b_matchcut_diego', '03c_matchcut_sara'].map(n => media(`${CCV}/${n}.mp4`))),
      media(`${CL}/image/upload/cdec/04_pegatina_animada.webp`, { ratio: '1920/944', bare: true }), // sin f_auto: es un webp animado con transparencia
      grid(2, '16/9', ['05a_grafica_pol', '05b_grafica_pedro'].map(n => media(`${CC}/${n}`))),
      grid(2, '2400/1424', ['06a_grafica_naranja', '06b_grafica_gris'].map(n => media(`${CC}/${n}`))),
      media(`${CCV}/07_case.mp4`, { ratio: '16/9', sound: true }),
      grid(2, '16/9', ['08a_case_referente', '08b_case_megafono', '08c_case_quien_mejor', '08d_case_ninguna_sonar', '08e_case_para_para', '08f_case_ellxs'].map(n => media(`${CCV}/${n}.mp4`))),
      media(`${CCV}/09_concepto.mp4`, { ratio: '16/9' }),
      media(`${CCV}/10_logo_tour.mp4`, { ratio: '16/9' }),
    ],
    foot1: "Idea, dirección de arte, producción y montaje: Mariola Clavero, Sara Archilla y Diego González.",
    foot2: "El talento que hoy está en clase es el que mañana está por premiar.",
  },
  {
    id: 'dia-del-padre', title: "DE MAYOR QUIERO SER PAPÁ", headerTitle: "DE MAYOR<br>QUIERO SER PAPÁ", cat: "Print", date: "MAR 2025", // CONFIRMAR fecha
    cover: `${DP}/00_portada_v2`, logo: MCD,
    desc1: "Todos hemos imitado el bigote de papá. Esta vez, con una patata.",
    desc2: "Tres prints para el Día del Padre de McDonald’s: una cara, una patata y el logo. Sin titular.",
    info1: "Día del Padre en McDonald’s y nuestra primera pieza para la marca en TBWA\\España. De pequeños, todos quisimos ser como papá, y lo primero que copiábamos era lo que más se veía: el bigote.",
    info2: "Un gesto de complicidad hecho con lo más reconocible de la marca: una patata bajo la nariz. Una cara, una patata y el logo, sin titular, en una serie de tres prints para restaurantes, exterior y redes.",
    role: "CREATIVE ART DIRECTION", client: "MCDONALD’S ESPAÑA // TBWA\\ESPAÑA",
    hero: media(`${DPV}/01_hero.mp4`, { ratio: '16/9' }),
    blocks: [
      grid(3, '5/7', ['02a_print_01', '02b_print_02', '02c_print_03'].map(n => media(`${DP}/${n}`))),
      media(`${DP}/03_escaparate`, { ratio: '3/2' }),
      grid(2, '1/1', [media(`${DP}/04a_marquesina_behance`), media(`${DP}/04b_rider`)]),
      media(`${DP}/05_board_bigotes`, { ratio: '16/9' }),
      grid(3, '4/5', ['06a_padres_marquesina', '06b_padres_restaurante', '06c_padres_selfie'].map(n => media(`${DP}/${n}`))),
      media(`${DPV}/07_cierre.mp4`, { ratio: '12/5' }),
    ],
    foot1: "Dirección de arte: Diego González. Copy: Mariola Clavero.",
    foot2: "Hasta que crezca el bigote de verdad, hay patata.",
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
  { title: 'disasterIDego', tag: 'Post', desc: 'Self identity explorations', slides: ['assets/design/01_disasteridego/01_18209950984340491.mp4', 'assets/design/01_disasteridego/02_18084216089148081.jpg', 'assets/design/01_disasteridego/03_17967431211088092.mp4', 'assets/design/01_disasteridego/04_18267870397295291.jpg', 'assets/design/01_disasteridego/05_18136496125564258.mp4', 'assets/design/01_disasteridego/06_17917789827184114.mp4', 'assets/design/01_disasteridego/07_18107991721751717.mp4', 'assets/design/01_disasteridego/08_18112687372916240.mp4', 'assets/design/01_disasteridego/09_18086714582630531.jpg'] },
  { title: 'Nuevo Trofeo JMM', tag: 'Post', desc: '', slides: ['assets/design/02_jmm/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/03_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/04_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/05_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/06_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/07_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/08_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/09_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'FEROX', tag: 'Post', desc: 'Stay unseen', slides: ['assets/design/03_ferox/01_17848756680536029.jpg', 'assets/design/03_ferox/02_17854992768537127.jpg', 'assets/design/03_ferox/03_17866620954452371.mp4', 'assets/design/03_ferox/04_17914993416064194.jpg', 'assets/design/03_ferox/05_18106065511508612.jpg', 'assets/design/03_ferox/06_18072583241331037.jpg', 'assets/design/03_ferox/07_17925417849113298.jpg', 'assets/design/03_ferox/08_18052520171560342.mp4', 'assets/design/03_ferox/09_17856952746529867.jpg', 'assets/design/03_ferox/10_17978231975875164.mp4', 'assets/design/03_ferox/11_18052539233531986.jpg', 'assets/design/03_ferox/12_18282126493302789.jpg'] },
  { title: 'disasterIDego', tag: 'Post', desc: 'piezas 2026', slides: ['assets/design/04_disasteridego-2026/01_18117065125627854.mp4', 'assets/design/04_disasteridego-2026/02_17899758897467187.mp4', 'assets/design/04_disasteridego-2026/03_18013945412858991.mp4', 'assets/design/04_disasteridego-2026/04_18254341939305719.mp4', 'assets/design/04_disasteridego-2026/05_17894079966432038.mp4', 'assets/design/04_disasteridego-2026/06_17913204597552832.mp4', 'assets/design/04_disasteridego-2026/07_18075122720690467.jpg', 'assets/design/04_disasteridego-2026/08_18044165078434165.jpg', 'assets/design/04_disasteridego-2026/09_02.webp', 'assets/design/04_disasteridego-2026/10_02.mp4'] },
  { title: 'Artificial Intelligence Explorations', tag: 'Post', desc: '', slides: ['assets/design/05_ai-explorations/01_18513774970045008.mp4', 'assets/design/05_ai-explorations/02_17885655594312398.jpg', 'assets/design/05_ai-explorations/03_17910085155049126.jpg', 'assets/design/05_ai-explorations/04_17937383150995964.jpg', 'assets/design/05_ai-explorations/05_17984015462696715.jpg', 'assets/design/05_ai-explorations/06_18061078373248681.jpg', 'assets/design/05_ai-explorations/07_18071287064480804.jpg', 'assets/design/05_ai-explorations/08_18073708462769085.jpg', 'assets/design/05_ai-explorations/09_18097354486584448.jpg', 'assets/design/05_ai-explorations/10_18120399175467523.jpg', 'assets/design/05_ai-explorations/11_18148937902386976.jpg', 'assets/design/05_ai-explorations/12_18321390478224771.jpg', 'assets/design/05_ai-explorations/13_18514668196012142.jpg'] },
  { title: 'Indalo', tag: 'Post', desc: '', slides: ['assets/design/06_indalo/01_18034145831393863.mp4', 'assets/design/06_indalo/02_18070583482959770.jpg', 'assets/design/06_indalo/03_18092384758617646.mp4', 'assets/design/06_indalo/04_18129465796439171.mp4', 'assets/design/06_indalo/05_18047041343627350.mp4', 'assets/design/06_indalo/06_17863863537421085.jpg', 'assets/design/06_indalo/07_18010575176761982.mp4'] },
  { title: 'Micro Graphics', tag: 'Post', desc: 'serie 06', slides: ['assets/design/07_micro-graphics/01_17912456993996609.jpg', 'assets/design/07_micro-graphics/02_18473439553066070.jpg', 'assets/design/07_micro-graphics/03_17906614878104610.jpg', 'assets/design/07_micro-graphics/04_18059514281154086.jpg', 'assets/design/07_micro-graphics/05_18058892894119474.jpg', 'assets/design/07_micro-graphics/06_17963219507873623.jpg', 'assets/design/07_micro-graphics/07_18352452040197385.jpg', 'assets/design/07_micro-graphics/08_18089881582604806.jpg', 'assets/design/07_micro-graphics/09_17848977960412915.jpg'] },
  { title: 'Take care of what you unwrap', tag: 'Post', desc: '', slides: ['assets/design/08_cornetto/01_17962461569811139.jpg', 'assets/design/08_cornetto/02_18058698298656416.jpg', 'assets/design/08_cornetto/03_18430299238079887.jpg', 'assets/design/08_cornetto/04_18131249788374133.jpg', 'assets/design/08_cornetto/05_18354629593184829.jpg', 'assets/design/08_cornetto/06_18244134715263156.jpg'] },
  { title: 'Mazinn', tag: 'Post', desc: 'branding', slides: ['assets/design/09_mazinn/01_18046058342058464.jpg', 'assets/design/09_mazinn/02_17928670439959594.jpg', 'assets/design/09_mazinn/03_18080873665480432.jpg', 'assets/design/09_mazinn/04_18020740835271799.jpg', 'assets/design/09_mazinn/05_18092830174483324.jpg', 'assets/design/09_mazinn/06_18095401717462791.mp4', 'assets/design/09_mazinn/07_18044190535878980.jpg', 'assets/design/09_mazinn/08_17945375177856523.jpg', 'assets/design/09_mazinn/09_18018643712621320.jpg'] },
  { title: 'Disaster Diego', tag: 'Post', desc: 'llavero, logo y mascota', slides: ['assets/design/10_disaster-diego-llavero/01_17874216852187701.jpg', 'assets/design/10_disaster-diego-llavero/02_18045257425993389.jpg', 'assets/design/10_disaster-diego-llavero/03_18062312752673915.jpg', 'assets/design/10_disaster-diego-llavero/04_18115648798410010.jpg', 'assets/design/10_disaster-diego-llavero/05_17908840107020651.jpg'] },
  { title: 'Anuario c de c 2024', tag: 'Post', desc: '', slides: ['assets/design/11_anuario-cdc-2024/01_18329119900195623.mp4', 'assets/design/11_anuario-cdc-2024/02_17863714743239148.jpg', 'assets/design/11_anuario-cdc-2024/03_17940664460910529.mp4', 'assets/design/11_anuario-cdc-2024/04_18024464174432437.jpg', 'assets/design/11_anuario-cdc-2024/05_18150203806336620.mp4'] },
  { title: 'Peaky Blinders', tag: 'Post', desc: '', slides: ['assets/design/12_peaky-blinders/01_18212762947278567.mp4', 'assets/design/12_peaky-blinders/02_17893096889955758.jpg', 'assets/design/12_peaky-blinders/03_18079061227428101.mp4'] },
  { title: 'Swing(ers) Golf Club', tag: 'Post', desc: '', slides: ['assets/design/13_swingers-golf/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/03_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/04_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/05_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/06_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/07_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/08_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/09_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'Artiko', tag: 'Post', desc: '', slides: ['assets/design/14_artiko/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/14_artiko/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/14_artiko/03_PLACEHOLDER_captura-ig.jpg', 'assets/design/14_artiko/04_PLACEHOLDER_captura-ig.jpg', 'assets/design/14_artiko/05_PLACEHOLDER_captura-ig.jpg', 'assets/design/14_artiko/06_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'STR', tag: 'Post', desc: '', slides: ['assets/design/15_str/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/03_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/04_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/05_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/06_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/07_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'Flores', tag: 'Post', desc: '', slides: ['assets/design/16_flores/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/16_flores/02_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'Visual', tag: 'Post', desc: '', slides: ['assets/design/17_visual/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/17_visual/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/17_visual/03_PLACEHOLDER_captura-ig.jpg'] },
  { title: 'Poster series 2023', tag: 'Post', desc: '', slides: ['assets/design/18_poster-series/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/03_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/04_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/05_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/06_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/07_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/08_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/09_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/10_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/11_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/12_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/13_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/14_PLACEHOLDER_captura-ig.jpg'] },
];

export const CONTENT = [
  { src: 'assets/content/01_tour-cdc-2025/01_PLACEHOLDER_captura-ig.jpg', ratio: '133/237', title: 'Tour c de c 2025', desc: '' },
  { src: 'assets/content/02_mazinn-crew-reto/01_PLACEHOLDER_captura-ig.jpg', ratio: '133/237', title: 'Mazinn Crew', desc: 'qué opinan los jóvenes de las marcas' },
  { src: 'assets/content/03_mazinn-crew-verano/01_PLACEHOLDER_captura-ig.jpg', ratio: '133/237', title: 'Mazinn Crew', desc: 'Currar en verano' },
  { src: MONI_V, ratio: '9/16', title: 'Monidero reel', desc: 'Descripción breve del clip (por rellenar).' },
  { src: MONI_H, ratio: '16/9', title: 'Monidero film', desc: 'Descripción breve del clip (por rellenar).' },
];

// ABOUT: las marcas salen de tu portfolio; bio, recorrido y premios están POR RELLENAR.
export const ABOUT = {
  bio: 'Disasterdiego es esa persona que me gustaría ser más veces. Un desastre muy mío: la única constante es el fallo.',
  brands: ["McDonald's", 'Monopoly', 'Doritos', 'PepsiCo', 'Formula 1', 'Cheetos', 'Marvel'],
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
  // Advertising: etiquetas que siguen en uso (el resto de los casos, en el diccionario de abajo)
  'Spot principal // Monopoly Moni': 'Main spot // Monopoly Moni',
  'Interactivo': 'Interactive',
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

// Advertising · los siete casos (copy creativo, entrega del 14/12/2026). La clave es el español exacto de arriba.
addDict({
  "Si es dinero, merece un monedero.": "If it’s money, it deserves a wallet.",
  "Este año, las etiquetas de Monopoly en McDonald’s eran dinero. Les dimos un sitio donde guardarlas.": "This year, the Monopoly stickers at McDonald’s were money. We gave them somewhere to live.",
  "Este año, cada etiqueta de Monopoly en McDonald’s era dinero dentro del juego: los Moni. Y el dinero no se lleva suelto en el bolsillo de atrás.": "This year, every Monopoly sticker at McDonald’s was money inside the game: Moni. And money doesn’t go loose in your back pocket.",
  "Hicimos el sitio donde guardarlo: un monedero con It’s Lava. Monedero + Moni: Monidero. Salió por drops, como una colección de moda.": "We made the place to keep it: a wallet with It’s Lava. Monedero + Moni: Monidero. It dropped like a fashion collection.",
  "Dirección de arte y motion del objeto y de su lanzamiento, con los equipos de McDonald’s e It’s Lava.": "Art direction and motion for the object and its launch, with the McDonald’s and It’s Lava teams.",
  "Una idea tan pequeña como las etiquetas que guarda.": "An idea as small as the stickers it holds.",
  "Por primera vez, el público contra la parrilla de la F1.": "For the first time, the fans against the F1 grid.",
  "Crunch & Launch: el crujido de Doritos contra el ruido de los motores, decibelio a decibelio.": "Crunch & Launch: the Doritos crunch against the roar of the engines, decibel for decibel.",
  "Por primera vez en la historia, el público podía competir contra la parrilla de la Fórmula 1. ¿Con qué? Con lo más icónico de cada mundo: el ruido del motor y el crujido de un Dorito.": "For the first time ever, the public could race the Formula 1 grid. With what? The most iconic thing in each world: the roar of the engine and the crunch of a Dorito.",
  "Equiparamos los decibelios. Una experiencia digital, con software propio, sumaba cada crujido en una sola carrera: todos nuestros usuarios contra todas las parrillas de la F1.": "We matched the decibels. A digital experience, built on its own software, added up every crunch into one race: all our users against every F1 grid.",
  "Dirección de arte y UI del iFrame, motion de la experiencia y diseño del merch.": "Art direction and UI for the iFrame, motion for the experience and merch design.",
  "En esta carrera no gana quien más corre, sino quien más suena.": "In this race the winner isn’t the fastest, it’s the loudest.",
  "VERANO 2026": "SUMMER 2026",
  "La hora de cierre siempre estuvo en el logo.": "Closing time was always in the logo.",
  "McDonald’s abre hasta las 3 de la madrugada. Lo contamos girando la M noventa grados.": "McDonald’s is open until 3 a.m. We said it by turning the M ninety degrees.",
  "McDonald’s ampliaba su horario hasta las tres de la madrugada. Había que contarlo sin que pareciera un cartel de horarios, y que se leyera de noche y desde el coche.": "McDonald’s was staying open until three in the morning. We had to say it without it looking like a timetable, and make it readable at night, from a car.",
  "La respuesta llevaba toda la vida a la vista: la M. Girada noventa grados, es un 3. No añadimos nada, solo cambiamos el punto de vista.": "The answer had been in plain sight all along: the M. Turned ninety degrees, it’s a 3. We added nothing, we only changed the point of view.",
  "Un spot y una serie de prints en horizontal, pensados para leerse de noche y desde el coche.": "A spot and a series of landscape prints, made to be read at night and from a car.",
  "La M ya lo decía: a las tres, abierto.": "The M said it all along: at three, we’re open.",
  "Tu bolsa es la máscara.": "Your bag is the mask.",
  "Héroe o villano: con Avengers: Doomsday, cada bolsa de Cheetos te convertía en el que tú eligieras.": "Hero or villain: with Avengers: Doomsday, every bag of Cheetos turned you into the one you chose.",
  "Todo el mundo ha querido siempre pertenecer a uno de los dos bandos. Y al de los villanos, más de los que pensamos.": "Everyone has always wanted to belong to one of the two sides. And more of us than you’d think would pick the villains.",
  "Con la nueva colaboración retamos a los fans a transformarse, con su bolsa, en el héroe o el villano que quisieran. De verdad: con un software creado solo para eso.": "With the new collab, we challenged fans to transform, bag in hand, into the hero or villain they wanted. For real: with software built just for that.",
  "Dirección de arte de todo el sistema: carteles, interfaz del iFrame, botones, marcos y los boards con los que se construyó.": "Art direction of the whole system: posters, iFrame interface, buttons, frames and the boards it was built on.",
  "Todos decimos que seríamos el héroe. Hasta que el móvil te mira a la cara.": "We all say we’d be the hero. Until the phone looks you in the face.",
  "NUEVO TROFEO JMM": "NEW JMM TROPHY",
  "NUEVO TROFEO<br>JMM": "NEW TROPHY<br>JMM",
  "C DE C · PREMIO JUAN MARIANO MANCEBO": "C DE C · JUAN MARIANO MANCEBO AWARD",
  "CREATIVE ART DIRECTION · CON MARIOLA CLAVERO": "CREATIVE ART DIRECTION · WITH MARIOLA CLAVERO",
  "¿Qué le das a un niño para que deje de llorar?": "What do you give a kid to stop them crying?",
  "Un juguete o una chuche. A los jóvenes de la publicidad, un premio.": "A toy or a sweet. To young people in advertising, an award.",
  "En esta profesión, el reconocimiento se da como una piruleta. Las condiciones para los jóvenes son precarias y a veces abusivas, y los premios sirven para que nos callemos.": "In this job, recognition is handed out like a lollipop. Conditions for young people are precarious, sometimes abusive, and awards are there to keep us quiet.",
  "Para el concurso del nuevo trofeo al talento joven lo enseñamos tal cual: un premio convertido en juguete. Una C de colores, en blíster, como en la juguetería.": "For the contest to design the new young-talent trophy, we showed it as it is: an award turned into a toy. A colourful C, blister-packed, like in a toy shop.",
  "Trofeo, blíster, packaging y film: de la C en 3D a la estantería de una juguetería. Con Mariola Clavero.": "Trophy, blister, packaging and film: from the 3D C to a toy-shop shelf. With Mariola Clavero.",
  "No ganamos el concurso. La pregunta sigue en pie.": "We didn’t win the contest. The question still stands.",
  "TOUR C DE C 2025": "C DE C TOUR 2025",
  "TOUR<br>C DE C 2025": "C DE C TOUR<br>2025",
  "¿Quién mejor para formar el talento que quien lo premia?": "Who better to train talent than the ones who award it?",
  "La campaña del Tour c de c 2025, hecha por alumnos del Tour anterior.": "The campaign for the c de c Tour 2025, made by students from the Tour before.",
  "¿Quién mejor para formar el talento creativo que la institución que lo premia en todo el país? El c de c abría el Tour 2025, su puerta a las agencias para estudiantes, y la campaña sale de esa pregunta.": "Who better to train creative talent than the institution that awards it nationwide? The c de c was opening its 2025 Tour, its door into agencies for students, and the campaign comes from that question.",
  "La hicimos alumnos del Tour 2024, de la idea al montaje. Nadie lo podía contar mejor que quien acababa de vivirlo.": "Students from the 2024 Tour made it, from idea to edit. Nobody could tell it better than the ones who had just lived it.",
  "Idea, dirección de arte, producción y montaje: Mariola Clavero, Sara Archilla y Diego González.": "Idea, art direction, production and edit: Mariola Clavero, Sara Archilla and Diego González.",
  "El talento que hoy está en clase es el que mañana está por premiar.": "The talent in class today is the talent to be awarded tomorrow.",
  "DE MAYOR QUIERO SER PAPÁ": "WHEN I GROW UP, I WANT TO BE DAD",
  "DE MAYOR<br>QUIERO SER PAPÁ": "WHEN I GROW UP<br>I WANT TO BE DAD",
  "Todos hemos imitado el bigote de papá. Esta vez, con una patata.": "We’ve all copied Dad’s moustache. This time, with a fry.",
  "Tres prints para el Día del Padre de McDonald’s: una cara, una patata y el logo. Sin titular.": "Three prints for McDonald’s Father’s Day: a face, a fry and the logo. No headline.",
  "Día del Padre en McDonald’s y nuestra primera pieza para la marca en TBWA\\España. De pequeños, todos quisimos ser como papá, y lo primero que copiábamos era lo que más se veía: el bigote.": "Father’s Day at McDonald’s, and our first piece for the brand at TBWA\\España. As kids, we all wanted to be like Dad, and the first thing we copied was the most visible thing: the moustache.",
  "Un gesto de complicidad hecho con lo más reconocible de la marca: una patata bajo la nariz. Una cara, una patata y el logo, sin titular, en una serie de tres prints para restaurantes, exterior y redes.": "A wink made with the most recognisable thing the brand has: a fry under the nose. A face, a fry and the logo, no headline, in a series of three prints for restaurants, outdoor and social.",
  "Dirección de arte: Diego González. Copy: Mariola Clavero.": "Art direction: Diego González. Copy: Mariola Clavero.",
  "Hasta que crezca el bigote de verdad, hay patata.": "Until the real moustache grows in, there’s the fry.",
  "Lo paseamos por Serrano y las calles más ricas de Madrid.": "We drove it down Serrano and Madrid’s richest streets.",
  "Para hablar de dinero a los que más saben de dinero.": "To talk money with the people who know most about it.",
  "LA CAMPAÑA DE MONOPOLY": "THE MONOPOLY CAMPAIGN",
  "El Monidero nace de la campaña de Monopoly de este año: cada etiqueta, dinero dentro del juego.": "The Monidero was born from this year’s Monopoly campaign: every sticker, money inside the game.",
  "Aquí, el spot: el origen de todo y la razón de que hiciera falta un monedero.": "Here’s the spot: where it all began, and why a wallet was needed.",
  "CAMIÓN MONIDERO": "MONIDERO TRUCK",
  "Pruébalo con tu propio crujido": "Try it with your own crunch",
});

advertising.forEach(p => { p.world = 'advertising'; });

export const PROJECTS = { advertising };
export const findProject = id => advertising.find(p => p.id === id);
