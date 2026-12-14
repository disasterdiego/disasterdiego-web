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
const MCD = 'https://upload.wikimedia.org/wikipedia/commons/3/36/McDonald%27s_Golden_Arches.svg';
// Casos de Advertising: medios servidos desde el propio repo (assets/media/<caso>), una carpeta por caso
const MO = 'assets/media/monidero';
const MOV = 'assets/media/monidero';
const DF = 'assets/media/doritos';
const DFV = 'assets/media/doritos';
const AV = 'assets/media/avengers';
const AVV = 'assets/media/avengers';
const M3 = 'assets/media/mcd-3am';
const M3V = 'assets/media/mcd-3am';
const JM = 'assets/media/jmm';
const JMV = 'assets/media/jmm';
const CC = 'assets/media/cdec';
const CCV = 'assets/media/cdec';
const DP = 'assets/media/dia-del-padre';
const DPV = 'assets/media/dia-del-padre';

const advertising = [
  {
    id: 'monidero', title: "MONIDERO", headerTitle: "MONIDERO<br>MONOPOLY X MCD", cat: "Art Direction", date: "AUG 2026", // CONFIRMAR fecha
    cover: `${MO}/00_portada_v2.webp`, logo: MCD, // la de siempre, sin textos ni logos
    desc1: "Si es dinero, merece un monedero.",
    desc2: "Este año, las etiquetas de Monopoly en McDonald’s eran dinero. Les dimos un sitio donde guardarlas.",
    info1: "Este año, cada etiqueta de Monopoly en McDonald’s era dinero dentro del juego: los Moni. Y el dinero no se lleva suelto en el bolsillo de atrás.",
    info2: "Hicimos el sitio donde guardarlo: un monedero con It’s Lava. Monedero + Moni: Monidero. Salió por drops, como una colección de moda.",
    role: "CREATIVE ART DIRECTION · MOTION", client: "MCDONALD’S ESPAÑA · MONOPOLY // TBWA\\ESPAÑA",
    hero: media(`${MOV}/01_spot.mp4`, { ratio: '16/9', sound: true }),
    blocks: [
      grid(2, '16/9', ['02a_fragmento_spot', '02b_fragmento_spot', '02c_fragmento_spot', '02d_fragmento_spot'].map(n => media(`${MOV}/${n}.mp4`))),
      grid(2, '16/9', [media(`${MO}/03a_contraluz.webp`), media(`${MO}/03b_metro.webp`)]),
      media(`${MO}/04_de_dia.webp`, { ratio: '16/9' }),
      media(`${MOV}/05_despiece.mp4`, { ratio: '16/9' }),
      media('IFRAME:embed/monidero/giro.html', { ratio: '16/9', label: 'Arrastra para girarlo' }), // necesita iframe.patch
      // 07 · piezas del caso actual: ya están en Cloudinary, se reutilizan tal cual
      grid(2, '16/9', [
        media('assets/media/varios/1.webp'),
        media('assets/media/varios/2.webp'),
        media(`${MOV}/07c_caso_actual.mp4`),
        media('assets/media/varios/4.webp'),
      ]),
      heading('CAMIÓN MONIDERO'),
      text("Lo paseamos por Serrano y las calles más ricas de Madrid.",
        "Para hablar de dinero a los que más saben de dinero."),
      media(`${MOV}/09_camion_construccion.mp4`, { ratio: '16/9' }),
      media(`${MO}/10_camion_calle.webp`, { ratio: '16/9' }),
      media(`${MOV}/11_reel_camion.mp4`, { ratio: '9/16', width: '34%', sound: true }),
      grid(2, '1/1.03', [media(`${MO}/12a_camion_cenital.webp`), media(`${MO}/12b_camion_rueda.webp`)]),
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
    cover: `${DF}/00_portada_v2.webp`, logo: 'assets/logos/logo_doritos_f1.png',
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
      media(`${DF}/12a_board_movil.webp`, { ratio: '8/5' }),
      media(`${DF}/12b_board_motor.webp`, { ratio: '8/5' }),
      media(`${DF}/12c_board_mordisco.webp`, { ratio: '8/5' }),
    ],
    foot1: "Dirección de arte y UI del iFrame, motion de la experiencia y diseño del merch.",
  },
  {
    id: 'cheetos-avengers', title: "CHEETOS X AVENGERS", headerTitle: "CHEETOS X<br>AVENGERS", cat: "Brand Activation", date: "OCT 2026",
    cover: `${AV}/00_portada_v2.webp`, logo: `assets/logos/logo_cheetos_x_avengers.svg`,
    desc1: "Tu bolsa es la máscara.",
    desc2: "Héroe o villano: con Avengers: Doomsday, cada bolsa de Cheetos te convertía en el que tú eligieras.",
    info1: "Todo el mundo ha querido siempre pertenecer a uno de los dos bandos. Y al de los villanos, más de los que pensamos.",
    info2: "Con la nueva colaboración retamos a los fans a transformarse, con su bolsa, en el héroe o el villano que quisieran. De verdad: con un software creado solo para eso.",
    role: "CREATIVE ART DIRECTION · UI", client: "CHEETOS · PEPSICO // TBWA\\ESPAÑA",
    hero: media(`${AVV}/01_intro_con_musica.mp4`, { ratio: '16/9', sound: true }),
    blocks: [
      grid(3, '1/1.414', ['02a_cartel_doom_tony', '02b_cartel_antman', '02c_cartel_antorcha_humana'].map(n => media(`${AV}/${n}.webp`))),
      media(`${AVV}/03_funcionamiento_iframe.mp4`, { ratio: '16/10' }),
      grid(4, '4/5', ['04a_construccion_boton', '04b_construccion_aro', '04c_construccion_arco', '04d_construccion_puas'].map(n => media(`${AVV}/${n}.mp4`))),
      media(`${AVV}/05_board_construccion.mp4`, { ratio: '16/10' }),
      media(`${AVV}/06_board_sistema_visual.mp4`, { ratio: '8/3' }),
      media(`${AVV}/07_carrusel_pantallas_iframe.mp4`, { ratio: '16/3' }),
      grid(2, '4/5', [media(`${AVV}/08a_iframe_desmontado_villano_verde.mp4`), media(`${AVV}/08b_iframe_desmontado_heroe_rojo.mp4`)]),
      grid(2, '16/9', [media(`${AVV}/09a_pantalla_despiezada.mp4`), media(`${AVV}/09b_kit_marcos.mp4`)]),
      media(`${AV}/10_board_cannes_final.webp`, { ratio: '16/10' }),
    ],
    foot1: "Dirección de arte de todo el sistema: carteles, interfaz del iFrame, botones, marcos y los boards con los que se construyó.",
  },
  {
    id: 'mcd-3am', title: "MCDONALD’S 3 A.M.", headerTitle: "MCDONALD’S<br>3 A.M.", cat: "Film & Print", date: "VERANO 2026", // CONFIRMAR fecha (la ficha dice 2026)
    cover: `${M3}/00_portada_v2.webp`, logo: MCD,
    desc1: "La hora de cierre siempre estuvo en el logo.",
    desc2: "McDonald’s abre hasta las 3 de la madrugada. Lo contamos girando la M noventa grados.",
    info1: "McDonald’s ampliaba su horario hasta las tres de la madrugada. Había que contarlo sin que pareciera un cartel de horarios, y que se leyera de noche y desde el coche.",
    info2: "La respuesta llevaba toda la vida a la vista: la M. Girada noventa grados, es un 3. No añadimos nada, solo cambiamos el punto de vista.",
    role: "CREATIVE ART DIRECTION", client: "MCDONALD’S ESPAÑA // TBWA\\ESPAÑA",
    hero: media(`${M3V}/01_spot.mp4`, { ratio: '16/9' }),
    blocks: [
      ...['02a_print_autovia', '02b_print_barrio', '02c_print_hospital', '02d_print_playa', '02e_print_ocio'].map(n => media(`${M3}/${n}.webp`, { ratio: '3200/1692' })),
      media(`${M3V}/03_transicion.mp4`, { ratio: '16/9' }),
      grid(2, '16/9', [media(`${M3}/04a_mockup_anden.webp`), media(`${M3}/04b_mockup_marquesina.webp`)]),
      heading('ACTIVACIÓN ESPECIAL'),
      text('Después lo construimos. Un A.M. de segmentos sobre el tótem y las letras en el mástil.', 'El propio restaurante dice a qué hora cierra.'),
      media(`${M3V}/05a_activacion.mp4`, { ratio: '16/9' }),
      grid(2, '3/2', ['05b_foto_montaje', '05c_foto_amanecer', '05d_foto_balcon', '05e_foto_coche', '05f_foto_taller', '05g_foto_amigos'].map(n => media(`${M3}/${n}.webp`))),
      media(`${M3V}/06_manecilla.mp4`, { ratio: '1/1', width: '42%' }),
      media(`${M3}/07_board.webp`, { ratio: '8/5' }),
    ],
    foot1: "Un spot y una serie de prints en horizontal, pensados para leerse de noche y desde el coche.",
    foot2: "La M ya lo decía: a las tres, abierto.",
  },
  {
    id: 'jmm', title: "NUEVO TROFEO JMM", headerTitle: "NUEVO TROFEO<br>JMM", cat: "Product Design", date: "OCT 2025", // CONFIRMAR fecha
    cover: `${JM}/00_portada_v2.webp`, logo: 'assets/logos/logo_cdec.svg', // el mismo logo del c de c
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
      grid(3, '3/4', [media(`${JMV}/06a_bocetos.mp4`), media(`${JMV}/06b_tele.mp4`), media(`${JM}/06c_mano.webp`)]),
      media(`${JMV}/07_caja.mp4`, { ratio: '16/9' }),
      media(`${JMV}/08_tienda.mp4`, { ratio: '16/9' }),
      media('IFRAME:embed/jmm/caja.html', { ratio: '16/9', label: 'Gírala' }),
      media(`${JM}/10_board_caso.webp`, { ratio: '8/5' }),
      media(`${JMV}/11_board_diseno.mp4`, { ratio: '16/9' }),
    ],
    foot1: "Trofeo, blíster, packaging y film: de la C en 3D a la estantería de una juguetería. Con Mariola Clavero.",
    foot2: "No ganamos el concurso. La pregunta sigue en pie.",
  },
  {
    id: 'cdec-tour', title: "TOUR C DE C 2025", headerTitle: "TOUR<br>C DE C 2025", cat: "Film & Campaign", date: "NOV 2024",
    cover: `${CC}/00_portada_v3.webp`, logo: 'assets/logos/logo_cdec.svg',
    desc1: "¿Quién mejor para formar el talento que quien lo premia?",
    desc2: "La campaña del Tour c de c 2025, hecha por alumnos del Tour anterior.",
    info1: "¿Quién mejor para formar el talento creativo que la institución que lo premia en todo el país? El c de c abría el Tour 2025, su puerta a las agencias para estudiantes, y la campaña sale de esa pregunta.",
    info2: "La hicimos alumnos del Tour 2024, de la idea al montaje. Nadie lo podía contar mejor que quien acababa de vivirlo.",
    role: "IDEA · ART DIRECTION · EDITING", client: "CLUB DE CREATIVOS (C DE C)",
    hero: media(`${CCV}/01_intro.mp4`, { ratio: '1920/860' }),
    blocks: [
      grid(3, '9/16', ['02a_pildora_mariola', '02b_pildora_diego', '02c_pildora_sara'].map(n => media(`${CCV}/${n}.mp4`, { sound: true }))),
      grid(3, '4/5', ['03a_matchcut_mariola', '03b_matchcut_diego', '03c_matchcut_sara'].map(n => media(`${CCV}/${n}.mp4`))),
      media('assets/media/cdec/04_pegatina_animada.webp', { ratio: '1920/944', bare: true }), // sin f_auto: es un webp animado con transparencia
      grid(2, '16/9', ['05a_grafica_pol', '05b_grafica_pedro'].map(n => media(`${CC}/${n}.webp`))),
      grid(2, '2400/1424', ['06a_grafica_naranja', '06b_grafica_gris'].map(n => media(`${CC}/${n}.webp`))),
      media(`${CCV}/07_case.mp4`, { ratio: '16/9', sound: true }),
      grid(2, '16/9', ['08a_case_referente', '08b_case_megafono', '08c_case_quien_mejor', '08d_case_ninguna_sonar', '08e_case_para_para', '08f_case_ellxs'].map(n => media(`${CCV}/${n}.mp4`))),
      media(`${CCV}/09_concepto.mp4`, { ratio: '16/9' }),
      media(`${CCV}/10_logo_tour.mp4`, { ratio: '16/9' }),
    ],
    foot1: "Idea, dirección de arte, producción y montaje: Mariola Clavero, Sara Archilla y Diego González.",
    foot2: "El talento que hoy está en clase es el que mañana está por premiar.",
  },
  {
    id: 'dia-del-padre', title: "DÍA DEL PADRE", headerTitle: "DÍA DEL<br>PADRE", cat: "Print", date: "MAR 2025", // CONFIRMAR fecha
    cover: `${DP}/00_portada_v2.webp`, logo: MCD,
    desc1: "Todos hemos imitado el bigote de papá. Esta vez, con una patata.",
    desc2: "Tres prints para el Día del Padre de McDonald’s: una cara, una patata y el logo. Sin titular.",
    info1: "Día del Padre en McDonald’s y nuestra primera pieza para la marca en TBWA\\España. De pequeños, todos quisimos ser como papá, y lo primero que copiábamos era lo que más se veía: el bigote.",
    info2: "Un gesto de complicidad hecho con lo más reconocible de la marca: una patata bajo la nariz. Una cara, una patata y el logo, sin titular, en una serie de tres prints para restaurantes, exterior y redes.",
    role: "CREATIVE ART DIRECTION", client: "MCDONALD’S ESPAÑA // TBWA\\ESPAÑA",
    hero: media(`${DPV}/01_hero.mp4`, { ratio: '16/9' }),
    blocks: [
      grid(3, '5/7', ['02a_print_01', '02b_print_02', '02c_print_03'].map(n => media(`${DP}/${n}.webp`))),
      media(`${DP}/03_escaparate.webp`, { ratio: '3/2' }),
      grid(2, '1/1', [media(`${DP}/04a_marquesina_behance.webp`), media(`${DP}/04b_rider.webp`)]),
      media(`${DP}/05_board_bigotes.webp`, { ratio: '16/9' }),
      grid(3, '4/5', ['06a_padres_marquesina', '06b_padres_restaurante', '06c_padres_selfie'].map(n => media(`${DP}/${n}.webp`))),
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
const MONI_H = 'assets/media/monidero/monidero_film.mp4';
const MONI_V = 'assets/media/monidero/monidero_reel.mp4';

// DESIGN: un carrusel por post. slides = fotos y/o .mp4, en orden, formato 4:5.
// desc: una línea que se lee bajo el nombre (en móvil y en el índice de desktop).
// >>> Sustituye los placeholders por tus posts reales <<<
export const DESIGN = [
  { title: "disasterIDego", tag: "Identidad", tag_en: "Identity", desc: "Self identity explorations. Quizá el yo nunca fue algo que encontrar, sino algo que seguir rediseñando.", desc_en: "Self identity explorations. Maybe the self was never something to find, only something to keep redesigning.", tools: ["Photoshop", "After Effects", "IA generativa"], slides: ['assets/design/01_disasteridego/01_18209950984340491.mp4', 'assets/design/01_disasteridego/02_18084216089148081.jpg', 'assets/design/01_disasteridego/03_17967431211088092.mp4', 'assets/design/01_disasteridego/04_18267870397295291.jpg', 'assets/design/01_disasteridego/05_18136496125564258.mp4', 'assets/design/01_disasteridego/06_17917789827184114.mp4', 'assets/design/01_disasteridego/07_18107991721751717.mp4', 'assets/design/01_disasteridego/08_18112687372916240.mp4', 'assets/design/01_disasteridego/09_18086714582630531.jpg'] },
  { title: "Trofeo JMM", tag: "Producto", tag_en: "Product", desc: "¿Qué le das a un niño para que deje de llorar? Nuestra propuesta para el trofeo al talento joven del c de c: un premio convertido en juguete.", desc_en: "What do you give a kid to stop them crying? Our proposal for the c de c young-talent trophy: an award turned into a toy.", tools: ["3D", "Photoshop", "After Effects"] /* por confirmar */, slides: ['assets/design/02_jmm/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/03_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/04_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/05_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/06_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/07_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/08_PLACEHOLDER_captura-ig.jpg', 'assets/design/02_jmm/09_PLACEHOLDER_captura-ig.jpg'] },
  { title: "FEROX", tag: "Branding", tag_en: "Branding", desc: "Stay unseen. Una marca de pasamontañas inventada de cero en 72 horas.", desc_en: "Stay unseen. A balaclava brand invented from scratch in 72 hours.", tools: ["IA generativa", "After Effects", "Photoshop", "3D"], slides: ['assets/design/03_ferox/01_17848756680536029.jpg', 'assets/design/03_ferox/02_17854992768537127.jpg', 'assets/design/03_ferox/03_17866620954452371.mp4', 'assets/design/03_ferox/04_17914993416064194.jpg', 'assets/design/03_ferox/05_18106065511508612.jpg', 'assets/design/03_ferox/06_18072583241331037.jpg', 'assets/design/03_ferox/07_17925417849113298.jpg', 'assets/design/03_ferox/08_18052520171560342.mp4', 'assets/design/03_ferox/09_17856952746529867.jpg', 'assets/design/03_ferox/10_17978231975875164.mp4', 'assets/design/03_ferox/11_18052539233531986.jpg', 'assets/design/03_ferox/12_18282126493302789.jpg'] },
  { title: "Píxel a píxel", tag: "Identidad", tag_en: "Identity", desc: "La serie sigue en 2026: la vena, la cabeza en 3D y el cubo iluminado.", desc_en: "The series goes on in 2026: the vein, the 3D head and the lit cube.", tools: ["Photoshop", "After Effects", "3D", "IA generativa"] /* por confirmar */, slides: ['assets/design/04_disasteridego-2026/01_18117065125627854.mp4', 'assets/design/04_disasteridego-2026/02_17899758897467187.mp4', 'assets/design/04_disasteridego-2026/03_18013945412858991.mp4', 'assets/design/04_disasteridego-2026/04_18254341939305719.mp4', 'assets/design/04_disasteridego-2026/05_17894079966432038.mp4', 'assets/design/04_disasteridego-2026/06_17913204597552832.mp4', 'assets/design/04_disasteridego-2026/07_18075122720690467.jpg', 'assets/design/04_disasteridego-2026/08_18044165078434165.jpg', 'assets/design/04_disasteridego-2026/09_02.webp', 'assets/design/04_disasteridego-2026/10_02.mp4'] },
  { title: "AI Explorations", tag: "IA", tag_en: "AI", desc: "Sin actores ni cámaras: solo visión y tecnología. Vídeo y pósters hechos con IA.", desc_en: "No actors, no cameras: just vision and technology. Video and posters made with AI.", tools: ["IA generativa"], slides: ['assets/design/05_ai-explorations/01_18513774970045008.mp4', 'assets/design/05_ai-explorations/02_17885655594312398.jpg', 'assets/design/05_ai-explorations/03_17910085155049126.jpg', 'assets/design/05_ai-explorations/04_17937383150995964.jpg', 'assets/design/05_ai-explorations/05_17984015462696715.jpg', 'assets/design/05_ai-explorations/06_18061078373248681.jpg', 'assets/design/05_ai-explorations/07_18071287064480804.jpg', 'assets/design/05_ai-explorations/08_18073708462769085.jpg', 'assets/design/05_ai-explorations/09_18097354486584448.jpg', 'assets/design/05_ai-explorations/10_18120399175467523.jpg', 'assets/design/05_ai-explorations/11_18148937902386976.jpg', 'assets/design/05_ai-explorations/12_18321390478224771.jpg', 'assets/design/05_ai-explorations/13_18514668196012142.jpg'] },
  { title: "Indalo", tag: "3D", tag_en: "3D", desc: "Almería a través de la forma, la textura y el símbolo: un Indalo en arcilla digital.", desc_en: "Almería through form, texture and symbol: an Indalo in digital clay.", tools: ["ZBrush", "Blender", "Substance Painter", "IA generativa"], slides: ['assets/design/06_indalo/01_18034145831393863.mp4', 'assets/design/06_indalo/02_18070583482959770.jpg', 'assets/design/06_indalo/03_18092384758617646.mp4', 'assets/design/06_indalo/04_18129465796439171.mp4', 'assets/design/06_indalo/05_18047041343627350.mp4', 'assets/design/06_indalo/06_17863863537421085.jpg', 'assets/design/06_indalo/07_18010575176761982.mp4'] },
  { title: "Micro Graphics", tag: "Gráfica", tag_en: "Graphic", desc: "Para sacudirse el síndrome del impostor: micrográficos y a diseñar sin darle más vueltas.", desc_en: "To shake off impostor syndrome: micro graphics, and just design.", tools: ["Photoshop", "Illustrator"] /* por confirmar */, slides: ['assets/design/07_micro-graphics/01_17912456993996609.jpg', 'assets/design/07_micro-graphics/02_18473439553066070.jpg', 'assets/design/07_micro-graphics/03_17906614878104610.jpg', 'assets/design/07_micro-graphics/04_18059514281154086.jpg', 'assets/design/07_micro-graphics/05_18058892894119474.jpg', 'assets/design/07_micro-graphics/06_17963219507873623.jpg', 'assets/design/07_micro-graphics/07_18352452040197385.jpg', 'assets/design/07_micro-graphics/08_18089881582604806.jpg', 'assets/design/07_micro-graphics/09_17848977960412915.jpg'] },
  { title: "Unwrap", tag: "Print", tag_en: "Print", desc: "Take care of what you unwrap: prints contra la contaminación del mar, a partir de «Unwrap the Summer» de Cornetto. Dibujar el mar con envoltorios: la ironía es el mensaje.", desc_en: "Take care of what you unwrap: prints against sea pollution, riffing on Cornetto’s “Unwrap the Summer”. Drawing the sea with wrappers: the irony is the message.", tools: ["Photoshop"] /* por confirmar */, slides: ['assets/design/08_cornetto/01_17962461569811139.jpg', 'assets/design/08_cornetto/02_18058698298656416.jpg', 'assets/design/08_cornetto/03_18430299238079887.jpg', 'assets/design/08_cornetto/04_18131249788374133.jpg', 'assets/design/08_cornetto/05_18354629593184829.jpg', 'assets/design/08_cornetto/06_18244134715263156.jpg'] },
  { title: "Mazinn", tag: "Branding", tag_en: "Branding", desc: "Rediseño de marca para Mazinn, la consultora generacional que lleva la mirada Gen Z a marcas como Mahou y Relevo.", desc_en: "A rebrand for Mazinn, the generational consultancy that brings Gen Z insight to brands like Mahou and Relevo.", tools: ["Illustrator", "Photoshop", "After Effects"] /* por confirmar */, slides: ['assets/design/09_mazinn/01_18046058342058464.jpg', 'assets/design/09_mazinn/02_17928670439959594.jpg', 'assets/design/09_mazinn/03_18080873665480432.jpg', 'assets/design/09_mazinn/04_18020740835271799.jpg', 'assets/design/09_mazinn/05_18092830174483324.jpg', 'assets/design/09_mazinn/06_18095401717462791.mp4', 'assets/design/09_mazinn/07_18044190535878980.jpg', 'assets/design/09_mazinn/08_17945375177856523.jpg', 'assets/design/09_mazinn/09_18018643712621320.jpg'] },
  { title: "Disaster Diego", tag: "Identidad", tag_en: "Identity", desc: "Una identidad rígida no le pega a un director de arte. Mi firma es no tener ninguna fija: llavero, logo y mascota.", desc_en: "A rigid identity doesn’t suit an art director. My signature is not having a fixed one: keychain, logo and mascot.", tools: ["Photoshop"], slides: ['assets/design/10_disaster-diego-llavero/01_17874216852187701.jpg', 'assets/design/10_disaster-diego-llavero/02_18045257425993389.jpg', 'assets/design/10_disaster-diego-llavero/03_18062312752673915.jpg', 'assets/design/10_disaster-diego-llavero/04_18115648798410010.jpg', 'assets/design/10_disaster-diego-llavero/05_17908840107020651.jpg'] },
  { title: "Anuario c de c", tag: "Gráfica", tag_en: "Graphic", desc: "El c de c presentó su anuario de 2024 y su nuevo concepto me dio una excusa para colarme dentro.", desc_en: "The c de c launched its 2024 annual and its new concept gave me an excuse to sneak in.", tools: ["Photoshop", "After Effects"] /* por confirmar */, slides: ['assets/design/11_anuario-cdc-2024/01_18329119900195623.mp4', 'assets/design/11_anuario-cdc-2024/02_17863714743239148.jpg', 'assets/design/11_anuario-cdc-2024/03_17940664460910529.mp4', 'assets/design/11_anuario-cdc-2024/04_18024464174432437.jpg', 'assets/design/11_anuario-cdc-2024/05_18150203806336620.mp4'] },
  { title: "Peaky Blinders", tag: "Póster", tag_en: "Poster", desc: "Un póster ajeno, un estilo nuevo que probar y mucho papel viejo: fan art en collage.", desc_en: "Somebody else’s poster, a new style to try and plenty of old paper: collage fan art.", tools: ["Photoshop"] /* por confirmar */, slides: ['assets/design/12_peaky-blinders/01_18212762947278567.mp4', 'assets/design/12_peaky-blinders/02_17893096889955758.jpg', 'assets/design/12_peaky-blinders/03_18079061227428101.mp4'] },
  { title: "Swing(ers)", tag: "Branding", tag_en: "Branding", desc: "Swing(ers) Golf Club. Iba a ser la identidad de una marca de golf y acabó siendo un club donde nunca sabes qué swing te va a tocar.", desc_en: "Swing(ers) Golf Club. It was meant to be a golf brand identity and became a club where you never know which swing you’ll get.", tools: ["Illustrator", "Photoshop"] /* por confirmar */, slides: ['assets/design/13_swingers-golf/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/03_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/04_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/05_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/06_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/07_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/08_PLACEHOLDER_captura-ig.jpg', 'assets/design/13_swingers-golf/09_PLACEHOLDER_captura-ig.jpg'] },
  { title: "Artiko", tag: "Branding", tag_en: "Branding", desc: "Segundo reto de branding en dos días: una marca de ropa y estilo de vida que va menos de ropa y más de ambiente.", desc_en: "Second two-day branding challenge: a clothing and lifestyle brand that is less about clothes and more about mood.", tools: ["Illustrator", "Photoshop", "After Effects"] /* por confirmar */, slides: ['assets/design/14_artiko/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/14_artiko/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/14_artiko/03_PLACEHOLDER_captura-ig.jpg', 'assets/design/14_artiko/04_PLACEHOLDER_captura-ig.jpg', 'assets/design/14_artiko/05_PLACEHOLDER_captura-ig.jpg', 'assets/design/14_artiko/06_PLACEHOLDER_captura-ig.jpg'] },
  { title: "Estrella", tag: "Gráfica", tag_en: "Graphic", desc: "Rediseño del álbum «Estrella» de Mora: portada, logo y tipografía.", desc_en: "A redesign of Mora’s album “Estrella”: cover, logo and type.", tools: ["Photoshop", "Illustrator"] /* por confirmar */, slides: ['assets/design/15_str/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/03_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/04_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/05_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/06_PLACEHOLDER_captura-ig.jpg', 'assets/design/15_str/07_PLACEHOLDER_captura-ig.jpg'] },
  { title: "Flores", tag: "Póster", tag_en: "Poster", desc: "Flowerss: un póster de tipografía y flores.", desc_en: "Flowerss: a typography and flowers poster.", tools: ["Photoshop", "Illustrator"] /* por confirmar */, slides: ['assets/design/16_flores/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/16_flores/02_PLACEHOLDER_captura-ig.jpg'] },
  { title: "Visual", tag: "Póster", tag_en: "Poster", desc: "Póster de aire Y2K: tipografía, textura y mucho Photoshop.", desc_en: "A Y2K-flavoured poster: type, texture and plenty of Photoshop.", tools: ["Photoshop", "Illustrator"], slides: ['assets/design/17_visual/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/17_visual/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/17_visual/03_PLACEHOLDER_captura-ig.jpg'] },
  { title: "Poster series", tag: "Póster", tag_en: "Poster", desc: "Tres series de pósters del reto de 2023: «So fucking blocked», «Contrast» y «Disaster Diego».", desc_en: "Three poster series from the 2023 challenge: “So fucking blocked”, “Contrast” and “Disaster Diego”.", tools: ["Illustrator", "Photoshop", "3D"], slides: ['assets/design/18_poster-series/01_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/02_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/03_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/04_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/05_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/06_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/07_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/08_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/09_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/10_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/11_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/12_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/13_PLACEHOLDER_captura-ig.jpg', 'assets/design/18_poster-series/14_PLACEHOLDER_captura-ig.jpg'] },
];

export const CONTENT = [
  // Content · entrega del 14/12/2026. Medios en Cloudinary (carpeta content/ y la de cada caso). Se abren en grande y con sonido.
  { src: 'assets/media/content/01_te_lo_dije.mp4', ratio: '16/9', title: 'Te lo dije', title_en: 'I told you so', desc: "Una bronca de salón, papel en mano, que acaba con ella mirando a cámara. Un proyecto entre amigos: dirección y producción de Cristina Alcaraz, Lola Méndez y Diego González. Reparto: Ana Bilma (Marta) y Antonio Alfonso Hernández (Juan Carlos).", desc_en: "A living-room row, paper in hand, ending with her looking straight into the camera. A project among friends: directed and produced by Cristina Alcaraz, Lola Méndez and Diego González. Cast: Ana Bilma (Marta) and Antonio Alfonso Hernández (Juan Carlos)." },
  { src: MONI_V, ratio: '9/16', title: 'Monidero reel', desc: "El lanzamiento del Monidero en vertical: el objeto de cerca y el sonido puesto.", desc_en: "The Monidero launch in vertical: the object up close, sound on." },
  { src: MONI_H, ratio: '16/9', title: 'Monidero film', desc: "El film de lanzamiento del Monidero, montado a mano con catorce capas de audio. Mejor con el sonido puesto.", desc_en: "The Monidero launch film, cut by hand with fourteen layers of audio. Best with the sound on." },
  { src: 'assets/media/cdec/02b_pildora_diego.mp4', ratio: '9/16', title: 'Tour c de c 2025', desc: "La campaña que anunció el Tour c de c 2025, hecha por alumnos del Tour anterior. Esta es mi píldora.", desc_en: "The campaign that announced the c de c Tour 2025, made by students from the previous Tour. This is my pill." },
  { src: 'assets/media/content/10_mazinn_crew_jovenes.mp4', ratio: '9/16', title: 'Mazinn Crew', desc: "El reto de la comunidad Mazinn Crew: qué opinan los jóvenes de las marcas que consumen. Lo que las marcas no dicen de ti y tú ya no dices de ellas.", desc_en: "The Mazinn Crew challenge: what young people think of the brands they consume. What brands don’t say about you, and you no longer say about them." },
  { src: 'assets/media/content/11_mazinn_crew_verano.mp4', ratio: '9/16', title: 'Mazinn Crew · Currar en verano', title_en: 'Mazinn Crew · Working in summer', desc: "El reto: reflexionar sobre el teletrabajo en verano. Esta fue mi respuesta.", desc_en: "The challenge: reflect on working from home in summer. This was my answer." },
  { src: 'assets/media/content/04_hecho_aposta_moneda.mp4', ratio: '9/16', title: 'Hecho aposta · La moneda de 20', title_en: 'Hecho aposta · The 20-cent coin', desc: "Hecho aposta: un canal de Shorts sobre los detalles que están diseñados a propósito. Las siete muescas de la moneda de 20 céntimos, pensadas para reconocerla al tacto.", desc_en: "Hecho aposta (Made on purpose): a Shorts channel about details designed on purpose. The seven notches of the 20-cent coin, there so you can tell it apart by touch." },
  { src: 'assets/media/content/05_hecho_aposta_777x.mp4', ratio: '9/16', title: 'Hecho aposta · Boeing 777X', desc: "Por qué el Boeing 777X dobla las alas al aterrizar: abiertas no cabe en las puertas de embarque.", desc_en: "Why the Boeing 777X folds its wings after landing: fully open, it won’t fit the gates." },
  { src: 'assets/media/content/06_a_ver_campeon_boeing.mp4', ratio: '9/16', title: 'A ver, campeón · El Boeing', title_en: 'A ver, campeón · The Boeing', desc: "A ver, campeón: un canal de Shorts que hace las cuentas a las ideas más absurdas. ¿Cuánto tardarías en comerte un Boeing entero?", desc_en: "A ver, campeón (Come on, champ): a Shorts channel that runs the numbers on the most absurd ideas. How long would it take you to eat a whole Boeing?" },
  { src: 'assets/media/content/07_a_ver_campeon_huevos.mp4', ratio: '9/16', title: 'A ver, campeón · Huevos fritos', title_en: 'A ver, campeón · Fried eggs', desc: "¿Un campo de fútbol cubierto de huevos fritos? Las cuentas, la gallina y Julio César.", desc_en: "A football pitch covered in fried eggs? The maths, the hen and Julius Caesar." },
  { src: 'assets/media/content/08_misterios_db_cooper.mp4', ratio: '9/16', title: 'Dossier Enigma · D. B. Cooper', desc: "Dossier Enigma: un canal de misterios sin resolver. El primer episodio: el hombre que secuestró un avión, saltó con el dinero y nunca apareció.", desc_en: "Dossier Enigma: a channel about unsolved mysteries. The first episode: the man who hijacked a plane, jumped with the money and was never found." },
  { src: 'assets/media/content/09_misterios_mary_celeste.mp4', ratio: '9/16', title: 'Dossier Enigma · Mary Celeste', desc: "El último episodio del canal: el barco que apareció navegando solo, sin nadie a bordo.", desc_en: "The channel’s last episode: the ship found sailing on its own, with no one on board." },
  // 14/12/2026 (2.ª ronda): cases y piezas de McDonald’s que Diego pasó aparte. Textos PROVISIONALES,
  // escritos a partir de lo que se ve en cada vídeo y del pie público de cada post: pendientes de su OK
  { src: 'assets/media/content/12_el_gran_asalto_case.mp4', ratio: '16/9', title: 'El gran asalto a McDonald’s', title_en: 'The great McDonald’s heist', desc: "El case completo: de un comentario pidiendo los McNuggets de Japón a un contenedor amarillo en plena calle, con el Crew de McDonald’s.", desc_en: "The full case: from a comment begging for Japan’s McNuggets to a yellow shipping container in the middle of the street, with the McDonald’s Crew." },
  { src: 'assets/media/content/18_mcd_crew.mp4', ratio: '9/16', title: 'McDonald’s · Ni siquiera nuestro Crew', title_en: 'McDonald’s · Not even our Crew', desc: "«Cuando el hambre del sabor McDonald’s aparece, nadie puede escapar. Ni siquiera nuestro Crew.»", desc_en: "“When the craving for McDonald’s hits, no one can escape. Not even our Crew.”" },
  { src: 'assets/media/content/19_mcd_xmas_games.mp4', ratio: '9/16', title: 'McDonald’s XMAS Games', desc: "Los juegos de Navidad del Crew: una torre de McNuggets, la pesca del Chicken McBite y Team Rojo contra Team Verde. Nuestras tradiciones, a nuestra manera.", desc_en: "The Crew’s Christmas games: a McNugget tower, Chicken McBite fishing and Team Red against Team Green. Our traditions, our way." },
  { src: 'assets/media/content/20_mcd_detalles.mp4', ratio: '9/16', title: 'McDonald’s · Los detalles más pequeños', title_en: 'McDonald’s · The smallest details', desc: "Un McAuto en miniatura, con triciclos y coches de juguete. «Algo MUUUY grande está a punto de pasar: estad atentos a los detalles más pequeños.»", desc_en: "A miniature McDrive, with tricycles and toy cars. “Something VERY big is about to happen: keep an eye on the smallest details.”" },
  { src: 'assets/media/content/21_mcd_11_11.mp4', ratio: '9/16', title: 'McDonald’s · 11.11', desc: "Un teaser a oscuras: una caja de McDonald’s y unas figuras que se encienden poco a poco. «Lo que empieza el 11.11 va a ser ÉPICO.»", desc_en: "A teaser in the dark: a McDonald’s box and a row of figures lighting up one by one. “What starts on 11.11 is going to be EPIC.”" },
  { src: 'assets/media/content/17_dippin_cheese_mupi.mp4', ratio: '9/16', title: 'Dippin’ Cheese · El mupi', title_en: 'Dippin’ Cheese · The bus-stop poster', desc: "De noche, unos chavales, unos alicates y el mupi de la nueva Dippin’ Cheese de McDonald’s. Para casa.", desc_en: "At night: a few lads, a pair of pliers and the bus-stop poster for McDonald’s new Dippin’ Cheese. Straight home." },
  { src: 'assets/media/content/14_mahou_hackeamos_el_beef_case.mp4', ratio: '16/9', title: 'Mahou · Hackeamos el beef', title_en: 'Mahou · Hacking the beef', desc: "La Velada del Año, un encuentro lleno de beef. La idea: entradas dobles para quien se atreviera a darse un abrazo con alguien con quien tuviera un beef. Con Nido Creativo.", desc_en: "La Velada del Año, a meeting full of beef. The idea: double tickets for anyone brave enough to hug someone they had beef with. With Nido Creativo." },
  { src: 'assets/media/content/13_la_luz_del_sol_case.mp4', ratio: '16/9', title: 'La luz del Sol', desc: "El Sol no publicaba la shortlist de Jóvenes Talentos. Así que un espacio propio para que los jóvenes creativos enseñaran sus propuestas, hasta que el festival la publicó.", desc_en: "El Sol festival wasn’t publishing its Young Talent shortlist. So: a space of their own for young creatives to show their work, until the festival published it." },
  { src: 'assets/media/content/15_crecer_en_vida_case.mp4', ratio: '16/9', title: 'Málaga · Crecer en vida', desc: "Pedro Sánchez se tomó cinco días para pensar si dimitía. La idea: que Málaga le contestara con una ruta por la ciudad que le habría hecho renunciar… a la presidencia. Con Mariola Clavero.", desc_en: "Pedro Sánchez took five days to decide whether to resign. The idea: Málaga answering with a route through the city that would have made him give up… the presidency. With Mariola Clavero." },
  { src: 'assets/media/content/16_mediamarkt_case.mp4', ratio: '16/9', title: 'MediaMarkt · Expertos en lo tuyo', title_en: 'MediaMarkt · Experts in your thing', desc: "Veinticinco años de MediaMarkt contados como se cuenta todo ahora: memes, un experto de bigote y un lema, «Expertos en lo tuyo».", desc_en: "Twenty-five years of MediaMarkt, told the way everything is told now: memes, an expert with a moustache and one line, “Experts in your thing”." },
];

// ABOUT: las marcas salen de tu portfolio; bio, recorrido y premios están POR RELLENAR.
export const ABOUT = {
  // About · copy creativo (14/12/2026), tercera persona de agencia
  bio: "Entre el Diego que es y el que le gustaría ser solo hay un disaster. De ahí sale Disasterdiego, la firma de Diego González, director de arte creativo en TBWA\\ESPAÑA, donde trabaja para McDonald’s, PepsiCo, Netflix, Disney y F1. Lo suyo es llevar una idea de la cabeza al píxel sin que se pierda nada por el camino. Casi nada: lo que se pierde se llama disaster. Fuera de la agencia hace lo mismo con ideas propias, retos y proyectos entre amigos.",
  bio_en: "Between the Diego he is and the Diego he’d like to be, there’s only one disaster. That’s where Disasterdiego comes from: the signature of Diego González, creative art director at TBWA\\ESPAÑA, working on McDonald’s, PepsiCo, Netflix, Disney and F1. His thing is taking an idea from head to pixel without losing anything on the way. Almost anything: what gets lost is called the disaster. Outside the agency he does the same with ideas of his own, challenges and projects among friends.",
  brands: ["McDonald's", 'Monopoly', 'Doritos', 'PepsiCo', 'Pepsi', 'Formula 1', 'Cheetos', 'Marvel Studios', 'Dragon Ball', 'Netflix', 'Club de Creativos'],
  // Logos en monocromo; las marcas sin archivo salen como palabra
  logos: {
    "McDonald's": MCD,
    'Formula 1': 'https://upload.wikimedia.org/wikipedia/commons/3/33/F1.svg',
    'Marvel Studios': 'https://upload.wikimedia.org/wikipedia/commons/b/b9/Marvel_Logo.svg',
  },
  short: 'Director de arte. Publicidad, diseño y contenido para marcas que no se conforman con lo correcto.',
  short_en: 'Art director. Advertising, design and content for brands that won’t settle for merely correct.',
  now: { what: 'Creative Art Director', where: 'TBWA\\ESPAÑA' },
  career: [
    { when: '2025 — Hoy', when_en: '2025 — Now', what: 'Creative Art Director', where: 'TBWA\\ESPAÑA', desc: 'Desde febrero de 2025. McDonald’s, PepsiCo, Netflix, Disney y F1.', desc_en: 'Since February 2025. McDonald’s, PepsiCo, Netflix, Disney and F1.' },
    { when: '2024', what: 'Art Director', where: 'Darwin & Verne', desc: 'Seis meses con Disney+, Ecoembes, Libera, Comunidad de Madrid, Visa, Correos y Ruavieja.', desc_en: 'Six months on Disney+, Ecoembes, Libera, Comunidad de Madrid, Visa, Correos and Ruavieja.' },
    { when: '2024', what: 'Art Director · Tour c de c', where: 'c de c', desc: 'Primer premio en el Tour c de c 2024. Pasó por La Despensa, Havas Creative, Be a Lion, Prodigioso Volcán y Está Pasando.', desc_en: 'First prize at the c de c Tour 2024. Went through La Despensa, Havas Creative, Be a Lion, Prodigioso Volcán and Está Pasando.' },
    { when: '2022 — 2024', what: 'Head of Art', where: 'Nido Creativo', desc: 'Empezó de director de arte y acabó llevando el arte del estudio. Mahou, Ford, Campofrío, Bitter Kas, Yoigo, Bankinter y UFV.', desc_en: 'Started as an art director and ended up leading the studio’s art. Mahou, Ford, Campofrío, Bitter Kas, Yoigo, Bankinter and UFV.' },
    // Opcional (decide Diego): { when: '2022 — 2023', what: 'Sales Stylist', where: 'Levi Strauss & Co.', desc: 'Antes de la agencia, cara a cara con el público. Lo más parecido a testear una idea en la calle.', desc_en: 'Before the agency, face to face with the public. The closest thing to testing an idea on the street.' },
  ],
  awards: [
    { when: '2024', what: 'Primer premio', what_en: 'First prize', where: 'Tour c de c', where_en: 'c de c Tour' },
    { when: '2024', what: 'Shortlist', where: 'El Sol · Jóvenes Creativos', where_en: 'El Sol · Young Creatives' },
    { when: '2024', what: 'Plata', what_en: 'Silver', where: 'Excellence Lab · Mazinn' },
    { when: '2023', what: 'Finalista', what_en: 'Finalist', where: 'RUSH · UFV' },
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
  "DÍA DEL PADRE": "FATHER'S DAY",
  "DÍA DEL<br>PADRE": "FATHER'S<br>DAY",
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
