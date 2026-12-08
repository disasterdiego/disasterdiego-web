// LAB: índice de las pruebas de la v2, lo aprendido de las referencias y lo que ha cambiado.
// Página de trabajo para revisar con Diego; no forma parte de la web final.
import { pulse } from '../flow.js';
import { ticker, damp, clamp } from '../lib.js';

// Agrupadas por lugar de la web. `isNew` marca lo que llega en la segunda ronda.
const GROUPS = [
  { title: 'About · las diez propuestas', note: 'Octava ronda, y con ella las sesenta. Solo se usa lo que la web ya dice de ti: bio, frase corta, marcas y contacto. El recorrido y los premios siguen entre corchetes en data.js y así se enseñan.', tests: [
    { name: 'Entrevista', where: 'B1 · lectura', go: '#/lab/entrevista', isNew: true, what: 'Tu bio y tu frase, en grande: el scroll las va diciendo palabra a palabra mientras el retrato enfoca y cambia de capa.', try: 'Baja despacio con la rueda.' },
    { name: 'Ficha de objetivo', where: 'B2 · hoja técnica', go: '#/lab/ficha', isNew: true, what: 'El About como la hoja técnica de un objetivo: tres grupos de lentes, uno por disciplina, y los rayos cruzándolos. Sin curvas de «habilidades»: serían inventadas.', try: 'Mueve el cursor arriba y abajo sobre el esquema.' },
    { name: 'Documento', where: 'B3 · 3D', go: '#/lab/documento', isNew: true, what: 'Tu ficha como un carné fotocopiado; las marcas son sellos de caucho que se estampan uno a uno. Detrás, la bio y el contacto.', try: 'Espacio o rueda para sellar. Clic en el carné para darle la vuelta.' },
    { name: 'Hélice', where: 'B4 · 3D', go: '#/lab/helice', isNew: true, what: 'El recorrido como una tira de película en espiral, con la bio, las marcas y la identidad. Los tres puestos van como están en data.js, por rellenar.', try: 'Avanza con la rueda: la tira gira y sube.' },
    { name: 'Marcas con gravedad', where: 'B5 · física', go: '#/lab/gravedad', isNew: true, what: 'Las nueve marcas caen como objetos, se amontonan y se lanzan. Los premios serían de cromo y pesarían más; sus fichas van marcadas «por rellenar».', try: 'Coge una marca y lánzala contra las demás. «Otra vez» las suelta de nuevo.' },
    { name: 'Retrato en capas', where: 'B6 · WebGL', go: '#/lab/retrato', isNew: true, what: 'La foto, la trama y el tribal, una encima de otra: el scroll las pela con un borde que se rasga y cada capa trae su texto.', try: 'Baja dos pasos con la rueda.' },
    { name: 'CV que se imprime', where: 'B7 · impresora', go: '#/lab/ticket', isNew: true, what: 'Una impresora de tiques saca el CV línea a línea. Imprime lo que la web sabe; lo demás sale entre corchetes. Al cortar se descarga como imagen.', try: 'Imprime con la rueda y pulsa «Cortar y descargar».' },
    { name: 'EXIF', where: 'B8 · metadatos', go: '#/lab/exif', isNew: true, what: 'Tus datos como los metadatos de una foto: la hora de Madrid corre, el histograma es el del propio retrato y el cuentagotas lee el punto que señalas.', try: 'Mueve el cursor por la foto.' },
    { name: 'Manifiesto', where: 'B9 · WebGL', go: '#/lab/manifiesto', isNew: true, what: 'Tus frases, una por escena, cada una vista por un objetivo distinto: ojo de pez, tilt-shift, anamórfico con su destello y un 50 mm limpio.', try: 'Pasa de frase con la rueda y mira cómo se funde la óptica.' },
    { name: 'Disparo', where: 'B10 · contacto', go: '#/lab/disparo', isNew: true, what: 'El contacto es un disparador: destello y sale una polaroid con lo que has visto en esta visita y la hora de Madrid, lista para enviarte por correo o guardar.', try: 'Visita antes un par de páginas y luego dispara.' },
  ] },
  { title: 'Content · las diez propuestas', note: 'Séptima ronda. Solo dos clips de la web son vídeos tuyos (el reel y el film de Monidero); los otros seis son imágenes de relleno y cada vista lo dice. No se inventan cifras ni comentarios.', tests: [
    { name: 'Pared de pantallas', where: 'C1 · 3D', go: '#/lab/pantallas', what: 'Una pared curva de pantallas verticales en marcha. La que señalas se acerca y el resto se desenfoca.', try: 'Recorre la pared con la rueda y señala una pantalla. Clic: se fija y suena.' },
    { name: 'Móvil 3D', where: 'C2 · 3D', go: '#/lab/movil', what: 'Un teléfono reproduce el clip; al girarlo, la otra cara trae el siguiente. Alrededor orbitan sus datos reales: número, formato y duración.', try: 'Gira con la rueda, media vuelta cada vez. Mueve el cursor: el móvil lo sigue.' },
    { name: 'Cascada', where: 'C3 · inercia', go: '#/lab/cascada', what: 'Columnas de reels que caen cada una a su ritmo, y cada una se arrastra y se lanza por separado.', try: 'Lanza una columna hacia arriba y otra hacia abajo.' },
    { name: 'Zapping', where: 'C4 · WebGL', go: '#/lab/zapping', what: 'Un clip cada vez a pantalla completa. Cambiar es un barrido de cámara con desenfoque de movimiento, y el foco busca al llegar.', try: 'Cambia con la rueda o ↑ ↓ varias veces seguidas.' },
    { name: 'Comentarios vivos', where: 'C5 · juego', go: '#/lab/comentarios', what: 'Sin comentarios ni cifras reales en la web, todo lo pone la visita: lo que escribes cruza el vídeo y cada clic es un «me gusta» que cae y se amontona. Nada se envía.', try: 'Haz clic muchas veces en el vídeo y escribe algo abajo.' },
    { name: 'Curva de ritmo', where: 'C6 · medido', go: '#/lab/ritmo', what: 'En vez de la retención (dato que no existe aquí), el ritmo de corte del propio reel, medido comparando sus fotogramas. Arrastrar sobre la curva mueve el vídeo.', try: 'Arrastra sobre la curva y párate en un pico.' },
    { name: 'Carrusel de móviles', where: 'C7 · 3D', go: '#/lab/moviles', what: 'Tarjetas 9:16 en arco con su reflejo en el suelo. La del centro se reproduce.', try: 'Pasa con la rueda. Clic en la del centro: sonido.' },
    { name: 'Código de barras', where: 'C8 · fotogramas', go: '#/lab/barras', what: 'Cada reel resumido en una tira de sus 60 fotogramas. Pasar por la tira lo recorre al instante, sin esperar al vídeo.', try: 'Pasa el cursor por una tira de lado a lado. Clic: se reproduce desde ahí.' },
    { name: 'Proyección', where: 'C9 · WebGL', go: '#/lab/proyeccion', what: 'El reel proyectado en la pared de un cuarto a oscuras, con el cono de luz, el polvo flotando y la pared tiñéndose con lo que se proyecta.', try: 'Déjalo correr y cambia de rollo con la rueda.' },
    { name: 'Cubo de historias', where: 'C10 · 3D', go: '#/lab/cubo', what: 'El giro de cubo de las historias, con peso e inercia, y su reflejo debajo.', try: 'Arrastra a los lados y suelta a medio giro.' },
  ] },
  { title: 'Design · las diez propuestas', note: 'Sexta ronda. Usan los seis posts de Design de la web; cuatro siguen siendo de relleno y así se ven.', tests: [
    { name: 'Fuelle', where: 'D1 · papel en 3D', go: '#/lab/fuelle', what: 'Cada carrusel es un leporello: las láminas, unidas por sus cantos, se pliegan en zigzag y se estiran hasta quedar planas.', try: 'Arrastra a los lados o usa la rueda. ↑ ↓ cambia de post.' },
    { name: 'Taco de pósters', where: 'D2 · física', go: '#/lab/taco', what: 'Una pila de láminas. La de arriba se lanza como una carta, con el peso y el giro que le des, y vuelve al fondo.', try: 'Coge la de arriba y lánzala fuerte. La rueda lanza sola.' },
    { name: 'Muro de pegada', where: 'D3 · WebGL', go: '#/lab/pegada', what: 'Los posts pegados con cola en una pared, con arrugas. Tiras de una esquina, el papel se dobla y debajo está la lámina siguiente.', try: 'Coge un cartel cerca de su esquina de abajo a la derecha y arrastra hacia arriba a la izquierda.' },
    { name: 'Risografía', where: 'D4 · WebGL', go: '#/lab/riso', what: 'Cada lámina impresa en tres tintas planas con su trama. En movimiento, las planchas se desregistran; al parar, encajan.', try: 'Rueda fuerte y suelta: mira cómo se cierra la imagen.' },
    { name: 'Globo', where: 'D5 · 3D', go: '#/lab/globo', what: 'Las láminas forran una esfera que gira con inercia. Con la rueda, la cámara entra en la que queda delante.', try: 'Gírala y suelta. Rueda hacia delante para entrar; hacia atrás para salir.' },
    { name: 'Rejilla elástica', where: 'D6 · muelles', go: '#/lab/rejilla', what: 'Todas las láminas en una rejilla que cede: la que señalas crece y las vecinas se aprietan. Un clic la abre en su sitio.', try: 'Recorre la rejilla con el cursor y haz clic en una.' },
    { name: 'Folioscopio', where: 'D7 · cadencia', go: '#/lab/folio', what: 'Las láminas de un carrusel pasan como las hojas de un folioscopio: la velocidad del scroll es la cadencia.', try: 'Rueda muy despacio y luego rápido; mira el contador de fps.' },
    { name: 'Órbita 2', where: 'D8 · 3D', go: '#/lab/orbita2', what: 'La órbita de la primera ronda con profundidad de campo, suelo que refleja y el logotipo de cromo encima.', try: 'Gira con la rueda: solo la lámina de delante está enfocada.' },
    { name: 'Mesa de corte', where: 'D9 · herramienta', go: '#/lab/corte', what: 'Las láminas sobre un tapete de corte, sujetas con cinta. El HUD mide la que señalas: tamaño, posición y giro.', try: 'Arrastra una lámina y mira las cotas. Doble clic la endereza.' },
    { name: 'Feed que estalla', where: 'D10 · 3D', go: '#/lab/feed', what: 'Empieza como la cuadrícula de Instagram. Con el scroll se separa en el espacio; al tocar un post, sus láminas se ordenan en carrusel.', try: 'Rueda para estallarla y haz clic en un post. Esc vuelve.' },
  ] },
  { title: 'Proyecto · las diez propuestas', note: 'Quinta ronda: diez formas de contar un caso. Todas leen el mismo proyecto de la web (por defecto Monidero) y solo usan sus textos y piezas reales; con ‹ › arriba a la derecha cambias de caso sin salir.', tests: [
    { name: 'Película', where: 'P1 · scroll dirigido', go: '#/lab/pelicula',
      what: 'El caso como una pieza dirigida: escenas a sangre en 2,39:1, el scroll es el tiempo, los textos entran como subtítulos y abajo hay barra de capítulos.',
      try: 'Avanza con la rueda y lee los subtítulos. Clic en un capítulo para saltar. Al final, sigue para pasar al siguiente caso.' },
    { name: 'Mesa de montaje', where: 'P2 · editor', go: '#/lab/moviola',
      what: 'El caso como una secuencia: monitor arriba y tres pistas abajo (capítulos, piezas y textos). El vídeo de Monidero se recorre con el cabezal.',
      try: 'Arrastra la línea despacio por encima del primer clip de vídeo y suelta: sigue reproduciendo.' },
    { name: 'Lienzo continuo', where: 'P3 · WebGL', go: '#/lab/lienzo',
      what: 'Todas las piezas viven en un único lienzo. Al entrar, la portada crece desde una tarjeta hasta ser la cabecera, sin corte. El lienzo entero se comba y estira con la velocidad.',
      try: 'Recarga para ver la entrada. Luego rueda fuerte y suelta: mira cómo se endereza.' },
    { name: 'Caso en 60 segundos', where: 'P4 · historia', go: '#/lab/minuto',
      what: 'El caso se cuenta solo en un minuto, con barra de tramos. Las piezas apaisadas se recorren de lado a lado para caber en vertical.',
      try: 'Déjalo correr. Mantén pulsado para pausar; clic a los lados para pasar.' },
    { name: 'Capas', where: 'P5 · proceso', go: '#/lab/capas',
      what: 'El líquido enseña lo que hay debajo de la pieza final: el volumen en arcilla o el dibujo a línea. Aquí esas capas están simuladas a partir de la propia pieza; faltan tu boceto y tu 3D en gris.',
      try: 'Pasa el líquido por la pieza. Rueda o 1 · 2 para cambiar de capa; las miniaturas cambian de pieza.' },
    { name: 'Maqueta', where: 'P6 · 3D', go: '#/lab/maqueta',
      what: 'Las piezas en su soporte: un televisor, un móvil y un mupi en un plató, con las pantallas encendidas, sombras suaves y el reflejo de cada pantalla en el suelo.',
      try: 'Arrastra para girar y usa los botones para acercarte. Pulsa N: de noche solo alumbran las pantallas.' },
    { name: 'Tablero', where: 'P7 · panel', go: '#/lab/tablero',
      what: 'Todo el caso en un único tablero, como el panel de la pared de la agencia. Se arrastra y se amplía, y tiene visita guiada por paradas.',
      try: 'Pulsa «Empezar» y sigue con ← →. Luego muévete tú: rueda para ampliar, clic en una pieza para acercarte.' },
    { name: 'Lectura dividida', where: 'P8 · texto', go: '#/lab/lectura',
      what: 'A un lado la pieza, fija; al otro, el caso contado por partes. La ficha final cuenta lo que hay en la web (piezas, vídeos, capítulos); las cifras de resultados no existen y no las he inventado.',
      try: 'Baja por el texto y mira cómo cambia la pieza de la izquierda.' },
    { name: 'Tráiler del siguiente', where: 'P9 · final de caso', go: '#/lab/trailer',
      what: 'El final de un caso no es un título: una masa de líquido sube y dentro corre un tráiler de tres segundos del caso siguiente, con su nombre calado.',
      try: 'Espera un momento: el líquido asoma solo. Sigue bajando hasta llenarlo todo: entras en el caso.' },
    { name: 'Modo presentación', where: 'P10 · reunión', go: '#/lab/presentacion',
      what: 'Para enseñar el caso en una reunión: una pieza por pantalla sobre negro, sin interfaz, con el cursor como puntero láser.',
      try: 'F pantalla completa, ← → pasar, B negro, Esc salir. Mueve el ratón para ver el láser.' },
  ] },
  { title: 'Advertising · las diez propuestas', note: 'Cuarta ronda: las diez vistas de Advertising de la lista. Todas usan las siete campañas de la web y abren el proyecto con la portada viajando cuando hay portada que llevar.', tests: [
    { name: 'Cilindro', where: 'A1 · 3D', go: '#/lab/cilindro',
      what: 'Estás dentro de un tambor forrado de campañas: tres anillos que giran con inercia, cada uno a su paso. La que queda delante se despega de la pared, se aplana y viene hacia ti.',
      try: 'Lánzalo con la rueda o arrastrando y deja que pare solo. Clic en la pieza de delante.' },
    { name: 'Tela', where: 'A2 · 3D', go: '#/lab/tela',
      what: 'Carteles de tela colgados de un cable. El scroll es el viento: los hincha y los mece como un péndulo; al parar, caen a plomo. La sombra de la pared es la silueta real de la tela.',
      try: 'Rueda fuerte y suelta. Pasa el cursor rápido por encima de un cartel: recibe el golpe de aire.' },
    { name: 'Pila de copias', where: 'A3 · 3D', go: '#/lab/pila',
      what: 'Un taco de copias sobre la mesa. Cada hoja gira sobre su lomo, se comba por el aire, enseña el dorso y cae en el montón de la izquierda, con su sombra debajo.',
      try: 'Pasa hoja despacio con la rueda y párate a mitad. Clic en el montón de la izquierda para volver atrás.' },
    { name: 'Tira de película', where: 'A4 · 35 mm', go: '#/lab/tira',
      what: 'Las campañas son fotogramas de 35 mm que pasan por la ventanilla a saltos, con perforaciones, rótulo de borde y desenfoque de movimiento. El fotograma parado está iluminado; Monidero reproduce su spot.',
      try: 'Avanza con la rueda o ↑ ↓ y fíjate en el salto. Clic en el fotograma para abrirlo.' },
    { name: 'Mosaico vivo', where: 'A5 · lente', go: '#/lab/mosaico',
      what: 'Todas las campañas a la vez en una pared de ladrillos sin fin; cada pieza respira dentro de su hueco. El cursor abomba la pared como una lente y la pieza que señalas empuja a las vecinas.',
      try: 'Mueve el cursor despacio por la pared y recórrela con la rueda.' },
    { name: 'Lista con ventana', where: 'A6 · tipografía + fluido', go: '#/lab/lista',
      what: 'Los siete nombres, enormes y a la vez. El cursor es una masa de líquido que abre una ventana a la campaña de la fila que pisas; dentro, la letra pasa a papel.',
      try: 'Recorre la lista con el cursor. Usa la rueda o ↑ ↓: la letra se inclina y se estira con la velocidad.' },
    { name: 'Vallas', where: 'A7 · ciudad 3D', go: '#/lab/vallas',
      what: 'Una avenida de maqueta blanca, sin fin, con una valla por campaña. El scroll avanza y se detiene delante de cada una; la cámara gira a mirarla.',
      try: 'Avanza con la rueda. Pulsa N: de noche la ciudad se apaga y las vallas son la única luz.' },
    { name: 'Atlas', where: 'A8 · mapa', go: '#/lab/atlas',
      what: 'Todo el trabajo en un plano con el tiempo en horizontal y el tipo de trabajo en vertical. De lejos, puntos; al acercarte, portadas; más cerca, los fotogramas de cada campaña.',
      try: 'Rueda para ampliar hacia donde señalas, arrastra para moverte, doble clic para acercarte. «Ver todo» vuelve al principio.' },
    { name: 'Proyector', where: 'A9 · diapositivas', go: '#/lab/proyector',
      what: 'Una campaña cada vez, proyectada en la pared. La anterior sale de lado, un instante de luz blanca, entra la siguiente y el foco busca hasta clavar.',
      try: 'Pasa con la rueda o ← →. Clic para abrir la campaña.' },
    { name: 'Línea de montaje', where: 'A10 · editor', go: '#/lab/montaje',
      what: 'Las campañas son clips en la línea de tiempo de un editor, cada una en su mes. La línea corre bajo un cabezal fijo y el monitor recorre los fotogramas del clip que cruza; en los huecos, barras de ajuste.',
      try: 'Arrastra la línea o usa la rueda. Clic en un clip para ir a él; clic en el monitor para abrir.' },
  ] },
  { title: 'Home · las diez propuestas', note: 'Tercera ronda: las diez home de la lista. Cada una es una página propia; el menú de arriba sigue llevando a las secciones desde todas.', tests: [
    { name: 'Revelado', where: 'H1 · laboratorio', go: '#/lab/revelado',
      what: 'La página es papel fotográfico en blanco y el líquido del cursor es el revelador: salen primero las sombras y luego los medios tonos, y la copia se queda. Lleva cronómetro y porcentaje.',
      try: 'Pasa el cursor despacio por la cara. Gira la rueda para agitar la cubeta. Al llegar a 100 %, «Otra copia». De noche (N), luz roja de laboratorio.' },
    { name: 'Volumen', where: 'H2 · retrato 3D', go: '#/lab/volumen',
      what: 'Tu foto convertida en 230.000 puntos con relieve: gira de verdad con el cursor y tiene profundidad de campo. El relieve está modelado a mano sobre la foto.',
      try: 'Mueve el cursor de lado a lado y mira la nariz y las gafas. Gira la rueda: se deshace y vuelve como trama de fotocopia.' },
    { name: 'Objetivo', where: 'H3 · 3D en tiempo real', go: '#/lab/objetivo',
      what: 'Un 50 mm f/1.4 con tu nombre grabado, despiezado: anillos, diafragma, bayoneta y cuatro lentes de cristal que refractan lo que tienen detrás. Cada lente es una sección.',
      try: 'Señala una lente: enseña el trabajo que guarda. Clic para entrar. Rueda hacia arriba para montarlo y leer el anillo frontal.' },
    { name: 'Fotocopiadora', where: 'H4 · escáner', go: '#/lab/copia',
      what: 'La pantalla es el cristal. La barra de luz barre y lo que deja atrás ya es fotocopia; cada columna se copia en el instante en que pasa la luz. Cada pasada expulsa una hoja con un proyecto.',
      try: 'Clic o espacio para copiar, y mueve el cursor mientras pasa la luz: la copia sale estirada. La hoja de la bandeja abre el proyecto.' },
    { name: 'Mesa de luz', where: 'H5 · física', go: '#/lab/mesa',
      what: 'Tu trabajo en diapositivas sobre una mesa retroiluminada. Se arrastran desde donde las coges, se lanzan y chocan. El cursor es un cuentahílos con retícula.',
      try: 'Coge una diapositiva por una esquina y lánzala. Pasa la lupa por la tira de negativos: dentro se ven en positivo. Un clic abre la pieza.' },
    { name: 'Cromo', where: 'H6 · 3D + metal líquido', go: '#/lab/cromo',
      what: 'El logotipo de Blender como espejo de una sala forrada con tu trabajo. Con el scroll se funde y el metal líquido escribe cada sección, que refleja su pared.',
      try: 'Gira la rueda paso a paso y mueve el cursor: cambia el reflejo y arrastras gotas del mismo cromo. Clic en la palabra para entrar.' },
    { name: 'Tipografía líquida', where: 'H7 · fluido', go: '#/lab/tipo',
      what: 'Tu nombre a pantalla completa es una masa de líquido con muelle: se deja empujar y vuelve con rebote. Dentro corre el film de Monidero.',
      try: 'Atraviesa las letras rápido. Señala una sección: lo que llevan dentro cambia como si se vertiera. La rueda las hace bailar.' },
    { name: 'Visor', where: 'H8 · cámara', go: '#/lab/visor',
      what: 'La home por el visor de una cámara: cuatro objetivos, uno por sección, cada uno con su distorsión, su profundidad de campo y su encuadre. El recuadro central es un telémetro.',
      try: 'Cambia de objetivo con la rueda o ← →: el foco busca y clava. El cursor enfoca. Clic o Enter dispara y entra.' },
    { name: 'Zoom infinito', where: 'H9 · trama', go: '#/lab/zoom',
      what: 'El retrato, de cerca, es trama; uno de sus puntos crece hasta ser una ventana y dentro está la sección siguiente. No se acaba, en ningún sentido.',
      try: 'Rueda hacia delante sin parar y luego hacia atrás. En cada nivel aparece el rótulo y «Entrar».' },
    { name: 'Reel a mando', where: 'H10 · vídeo', go: '#/lab/reel',
      what: 'El scroll mueve el tiempo del reel en los dos sentidos. Quieto se ve nítido; en marcha, cada fila viene de un instante distinto. Los capítulos son las secciones. El reel es provisional, montado con tus piezas.',
      try: 'Rueda fuerte adelante y atrás y suelta. Espacio pausa. Los capítulos de abajo saltan.' },
  ] },
  { title: 'Home · rondas anteriores', note: 'Cuatro maneras de entrar. La primera es la home de siempre con el líquido rehecho; las otras tres son páginas de prueba.', tests: [
    { name: 'Líquido', where: 'Home actual', go: '#/',
      what: 'El trazo ya no son círculos pintados: es un fluido simulado en la gráfica. Tiene cuello, cola y remolinos, un filo de cristal con brillo y sombra, y arrastra un poco la foto.',
      try: 'Mueve el cursor despacio y luego de golpe: mira cómo se funde la cabeza de la lente con la cola y cómo saltan gotas sueltas.' },
    { name: 'Cabeza', where: 'Home alternativa · 3D', go: '#/lab/cabeza',
      what: 'Tu logotipo esculpido y renderizado en Blender, en cromo líquido. Te mira con un muelle, y el cursor es una masa de tinta que deja la página en negativo.',
      try: 'Arrastra o usa la rueda para lanzarlo; clic para cambiar de material (cromo, tinta, yeso). Pasa el cursor por encima del nombre.' },
    { name: 'Foco', where: 'Home alternativa · trabajo primero', go: '#/lab/foco',
      what: 'Los proyectos están a distintas distancias y la rueda es el anillo de enfoque. Solo uno está nítido; el resto se desenfoca como en un objetivo, con su franja de color.',
      try: 'Gira la rueda poco a poco y fíjate en el título: también se enfoca. Clic en el nítido para abrirlo.' },
    { name: 'Puntos', where: 'Home alternativa', go: '#/lab/puntos',
      what: 'Tu retrato en trama de fotocopia, en relieve. La lente del cursor enseña la capa de debajo.',
      try: 'Gira la rueda: el anillo de enfoque pasa del retrato (∞) a la capa tribal (0,7 m) soltando y reordenando los puntos.' },
  ] },
  { title: 'Proyecto', note: 'La misma página, tres formas de recorrerla. El selector está arriba a la izquierda, junto a Close.', tests: [
    { name: 'Carrete', where: 'Vista horizontal', go: '#/p/monidero', set: ['p-layout', 'carrete'],
      what: 'El proyecto entero como una tira: texto y piezas a la misma altura, con el motor de la Cinta. La velocidad comba la tira y las imágenes se mueven dentro de su marco.',
      try: 'Rueda, arrastra o usa ← →. Al llegar al final, sigue empujando para pasar al siguiente proyecto.' },
    { name: 'Contactos', where: 'Todo de un vistazo', go: '#/p/monidero', set: ['p-sheet', '1'],
      what: 'Una hoja de contactos con todas las piezas del proyecto. La que tenías delante va rodeada con lápiz rojo; tocar otra te lleva a ella.',
      try: 'Dentro de cualquier proyecto, pulsa C o el botón «Contactos». Funciona en Página y en Carrete.' },
    { name: 'Página', where: 'Vista vertical', go: '#/p/monidero', set: ['p-layout', 'pagina'],
      what: 'La de siempre, ahora con scroll suave (la rueda ya no va a saltos), la portada como póster y la hoja que cede un poco con la velocidad.',
      try: 'Entra desde Cinta o Marco para ver cómo viaja la portada; baja despacio y mira el HUD de abajo a la izquierda.' },
  ] },
  { title: 'Advertising y Design', note: 'Las de la primera ronda, más el Túnel arreglado.', tests: [
    { name: 'Cinta', where: 'Advertising', go: '#/advertising', set: ['adv-mode2', 'cinta'],
      what: 'Tira infinita de marcos. Cada marco es una ventana sobre su imagen: al cruzar la pantalla la foto se desliza por dentro y el del centro se abre entero.',
      try: 'Rueda, arrastra y lanza, o usa ← →. Fíjate en cómo se curva y separa el color con la velocidad.' },
    { name: 'Marco', where: 'Advertising', go: '#/advertising', set: ['adv-mode2', 'marco'],
      what: 'Proyectos en vertical dentro de marcos fijos. La imagen es mayor que el marco y lo recorre con el scroll; el título va a otra velocidad.',
      try: 'Scroll continuo (no se acaba). Haz clic en un marco: la portada viaja hasta ser la cabecera del proyecto.' },
    { name: 'Órbita', where: 'Design', go: '#/design', set: ['dd-design2', 'orbita'],
      what: 'Las piezas de cada post giran en 3D alrededor de la cabeza pixelada, que mira al cursor.',
      try: 'Arrastra o usa la rueda para girar; mueve el ratón para inclinar.' },
    { name: 'Túnel', where: 'Design · arreglado', go: '#/design', set: ['dd-design2', 'tunel'],
      what: 'Los dos diales ya son simétricos: uno estaba mal anclado y caía como un círculo enorme en mitad de la pantalla. Las miniaturas rotas ya no dejan cajas vacías.',
      try: 'Avanza con la rueda y mira los dos diales de los bordes: giran en sentidos opuestos con la profundidad.' },
  ] },
  { title: 'Toda la web', note: '', tests: [
    { name: 'Disaster 2', where: 'Modo Disaster', act: 'disaster',
      what: 'La pantalla es un cristal sobre la fotocopia en blanco y negro de la web. Lo que rompes deja ver el negativo, en vivo.',
      try: 'Martillo (1), cúter (2), spray (3), negativo (4). G lo tira todo, O lo ordena. Pruébalo encima de un proyecto.' },
    { name: 'Gota', where: 'Sobre cualquier imagen', go: '#/p/monidero', set: ['p-layout', 'pagina'],
      what: 'La gota que sigue al cursor sobre las imágenes usa ahora la misma óptica que el líquido de la home: casquete de cristal, brillo, cáustica y sombra.',
      try: 'Pásala rápido por una imagen del proyecto: se estira en la dirección del movimiento y recupera con un rebote.' },
  ] },
];
const TESTS = GROUPS.flatMap(g => g.tests);

const REFS = [
  { who: 'Aristide Benoist — motor de sliders', pts: [
    'Un solo motor para todo: teclado, rueda y arrastre con la misma inercia y el mismo ajuste al soltar. Ahora también lo usan el Carrete, Foco y el scroll vertical.',
    'La velocidad es el material: con ella se curva la tira, se abren los huecos y cambia la perspectiva. En reposo, todo queda recto y limpio.',
    'Marcos que no cambian de tamaño con imágenes que se mueven dentro; la activa se abre como un acordeón.',
    'Las imágenes llegan desde un velo claro, nunca desde negro. Contadores mínimos: «01 / 08», una regla y poco más.' ] },
  { who: 'Buttermax', pts: [
    'El cursor es una masa líquida de color plano que invierte lo que pisa, con colas largas. Está copiado en Cabeza: fluido real y negativo.',
    'Un objeto 3D protagonista al entrar, que reacciona al ratón. En Cabeza es tu logotipo, no un objeto prestado.',
    'Las secciones no están separadas: algo físico cruza de una a otra. Aquí lo hacen la portada que viaja al proyecto y el HUD que gira con cualquier movimiento.' ] },
  { who: 'Reel de 7 componentes', pts: [
    '«3D Orbit Gallery» y «Curved Image Carousel»: están en Órbita y Cinta.',
    '«Interactive Character Sphere» (la cabeza de partículas): está en Puntos, llevada a tu trama de fotocopia.',
    '«Scroll Text Distortion»: la idea de que el texto reaccione al scroll está en Foco, donde el título se enfoca y desenfoca.',
    '«Scroll Text Fill» y el ordenador retro: no los he hecho; no aportan a tu concepto de lente.' ] },
];

const CHANGES = [
  ['Carga inicial', '5,6 s de espera fija en cada visita', '≈ 2 s la primera vez; medio segundo si ya la has visto en la sesión'],
  ['Cambio de sección', 'Lente de 1,1 s', 'Lente de 0,7 s; de portada a proyecto, la imagen viaja'],
  ['Lectura', 'Textos de 9 a 12 px', 'Mínimo 10,5 px en interfaz y 14 px en texto corrido'],
  ['HUD', '«F/undefined» en algunos proyectos', 'Corregido; además marca la distancia de enfoque mientras te mueves'],
  ['Vídeo de proyecto', 'Caja negra hasta que carga', 'La portada hace de póster y funde al arrancar'],
  ['About', 'Pantallas enteras vacías entre secciones', 'Cada sección ocupa lo que ocupa su contenido'],
  ['Modo Disaster', 'Trozos planos de la página, sin material', 'Cristal, fotocopia en blanco y negro y negativo en vivo'],
  ['Líquido de la home', 'Círculos pintados que encogen', 'Fluido simulado, con filo de cristal, brillo y sombra'],
  ['Scroll vertical', 'A saltos con rueda de ratón', 'Con la misma inercia que el resto (proyecto, About y Lab)'],
  ['Túnel', 'Un dial descolocado en mitad de la pantalla', 'Dos diales simétricos en los bordes'],
];

export function mountLab(root) {
  root.innerHTML = `<article class="lab">
    <header class="lab__head">
      <h1 class="lab__t display">Lab v2</h1>
      <p class="lab__lead">Las sesenta propuestas de la lista, construidas: diez por sección (Home, Advertising, Proyecto, Design, Content y About), más las pruebas de las dos primeras rondas. ${TESTS.length} en total. Entra en cada una, pruébala también en móvil y de noche (tecla N), y dime cuáles se quedan y cuáles guardamos para otros proyectos.</p>
    </header>
    ${GROUPS.map(g => `<section class="lab__group">
      <header class="lab__gh"><h2 class="lab__h display">${g.title}</h2>${g.note ? `<p>${g.note}</p>` : ''}</header>
      <ul class="lab__tests">${g.tests.map(t => `
        <li><a class="lab__test" href="${t.go || '#/lab'}" data-i="${TESTS.indexOf(t)}" data-cursor-ui>
          <span class="lab__where">${t.isNew ? '<b class="lab__new">Nuevo</b>' : ''}${t.where}</span>
          <h3 class="lab__name display">${t.name}</h3>
          <p class="lab__what">${t.what}</p>
          <p class="lab__try">${t.try}</p>
          <span class="lab__go" aria-hidden="true">${t.act ? 'Activar' : 'Abrir'} →</span>
        </a></li>`).join('')}</ul>
    </section>`).join('')}
    <section class="lab__sec">
      <h2 class="lab__h display">Lo aprendido</h2>
      <div class="lab__refs">${REFS.map(r => `<div><h3>${r.who}</h3><ul>${r.pts.map(p => `<li>${p}</li>`).join('')}</ul></div>`).join('')}</div>
    </section>
    <section class="lab__sec">
      <h2 class="lab__h display">Lo que cambia en toda la web</h2>
      <table class="lab__table"><thead><tr><th>Qué</th><th>Antes</th><th>Ahora</th></tr></thead>
        <tbody>${CHANGES.map(c => `<tr><th>${c[0]}</th><td>${c[1]}</td><td>${c[2]}</td></tr>`).join('')}</tbody></table>
    </section>
    <section class="lab__sec lab__sec--end">
      <h2 class="lab__h display">Lo que falta y es tuyo</h2>
      <p class="lab__lead">Siguen siendo relleno los posts de Design, los clips de Content y el recorrido y los premios del About. Nada de eso se ha inventado: cuando lo tengas, entra en <code>js/data.js</code>.</p>
    </section>
  </article>`;

  const onClick = e => {
    const a = e.target.closest('.lab__test');
    if (!a) return;
    const t = TESTS[+a.dataset.i];
    if (t.set) { try { sessionStorage.setItem(t.set[0], t.set[1]); } catch {} }
    if (t.act === 'disaster') { e.preventDefault(); document.getElementById('dz-btn')?.click(); }
  };
  root.addEventListener('click', onClick);
  // El scroll de esta página también gira el anillo del HUD
  let last = 0, v = 0;
  const stop = ticker.add(dt => {
    const y = root.scrollTop, raw = (y - last) / Math.max(dt, .001);
    last = y;
    v = damp(v, clamp(raw / 2400, -1.4, 1.4), 10, dt);
    pulse.v = v; pulse.raw = raw;
  });
  return () => { stop(); pulse.v = 0; pulse.raw = 0; root.removeEventListener('click', onClick); };
}
