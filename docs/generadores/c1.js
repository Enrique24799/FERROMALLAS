const H = require('./build.js');
const { p, rp, bullet, bulletRich, h1, h1n, h2, h3, tbl, note, spacer, W } = H;
const { Paragraph, TextRun, AlignmentType, PageBreak, TableOfContents } = H;

const c = [];

// ─────────────── PORTADA ───────────────
c.push(new Paragraph({ spacing: { before: 2200, after: 0 }, children: [
  new TextRun({ text: 'SCOPE', size: 72, bold: true, color: H.NAVY }),
  new TextRun({ text: '  ·  SIKNO', size: 44, color: 'C8A165' })
]}));
c.push(new Paragraph({ spacing: { after: 500 }, border: { bottom: { style: H.BorderStyle.SINGLE, size: 12, color: 'C8A165' } }, children: [
  new TextRun({ text: 'Sistema de planificación y control de servicio', size: 24, color: '5A5F72' })
]}));
c.push(new Paragraph({ spacing: { after: 160 }, children: [
  new TextRun({ text: 'Guía funcional de pantallas e indicadores', size: 40, bold: true, color: H.NAVY })
]}));
c.push(new Paragraph({ spacing: { after: 700 }, children: [
  new TextRun({ text: 'Qué muestra cada pantalla, qué significa cada KPI y cómo se calcula a partir del resultado del motor de planificación.', size: 24, color: '5A5F72' })
]}));
c.push(tbl(
  ['', ''],
  [
    ['Dirigido a', 'Dirección, Planificación, Comercial y Operaciones.\nNo requiere conocimientos técnicos ni de programación.'],
    ['Alcance', '11 pantallas de la aplicación SCOPE y los 6 conjuntos de resultados\nque produce el motor de planificación.'],
    ['Versión del motor', 'SCOPE · Motor de referencia v5 (SCOPE_PY_REF_V5_VALIDATED)'],
    ['Estado', 'Documento funcional de referencia. La maqueta de pantallas\ncontiene datos de ejemplo, no datos reales de producción.']
  ],
  [2100, 7500],
  { noHead: true }
));
c.push(new Paragraph({ children: [new PageBreak()] }));

// ─────────────── ÍNDICE ───────────────
c.push(h1n('Índice'));
c.push(spacer(120));
let PG = {};
try { PG = require('./pages.json'); } catch (e) { PG = {}; }
const idx = [
  ['1', 'Qué es SCOPE y para qué sirve'],
  ['2', 'Vocabulario básico'],
  ['3', 'Lo que produce el motor: las seis tablas de resultado'],
  ['4', 'Cómo decide el motor el orden de la cola'],
  ['5', 'Pantalla por pantalla'],
  ['5.1', 'Dashboard General'],
  ['5.2', 'Maestro de Secciones'],
  ['5.3', 'Calendario de Secciones'],
  ['5.4', 'Rutas de Artículo'],
  ['5.5', 'Buffer Subcontratas'],
  ['5.6', 'Gestión de Prioridades'],
  ['5.7', 'Carga por Secciones'],
  ['5.8', 'Plan de Operaciones'],
  ['5.9', 'Atraso de Pedidos'],
  ['5.10', 'Gestión de Alertas'],
  ['5.11', 'CTP Comercial'],
  ['6', 'Catálogo de indicadores'],
  ['7', 'Matices de cálculo que conviene conocer'],
  ['8', 'Lo que la pantalla pide y el motor todavía no calcula'],
  ['9', 'Preguntas frecuentes'],
  ['10', 'Dudas a validar con negocio']
];
c.push(tbl(
  ['', '', ''],
  idx.map(e => [e[0], e[1], PG[e[0]] ? String(PG[e[0]]) : '\u2014']),
  [900, 7500, 1200],
  { noHead: true, boldFirst: false, noBorders: true }
));
c.push(new Paragraph({ children: [new PageBreak()] }));

// ─────────────── 1. QUÉ ES SCOPE ───────────────
c.push(h1n('1. Qué es SCOPE y para qué sirve'));

c.push(h2('1.1 El problema que resuelve'));
c.push(p('Una fábrica tiene, en todo momento, más pedidos pendientes que horas disponibles. Alguien tiene que decidir, cada día y en cada sección, qué se hace primero. Esa decisión determina qué clientes se sirven a tiempo y cuáles no.'));
c.push(p('Hoy esa decisión se toma con experiencia, hojas de cálculo y conversaciones. SCOPE la convierte en un cálculo repetible: coge la cartera de pedidos pendientes, la capacidad real de cada sección y las rutas de fabricación de cada artículo, y simula el paso de todo el trabajo por la fábrica hasta el final.'));
c.push(p('El resultado responde a tres preguntas de negocio:'));
c.push(bulletRich([['¿Llegamos? ', { b: true }], 'Para cada pedido, en qué fecha estará realmente terminado y si eso cumple o no el compromiso con el cliente.']));
c.push(bulletRich([['¿Dónde está el problema? ', { b: true }], 'Qué secciones y qué días concretos están recibiendo más trabajo del que pueden absorber.']));
c.push(bulletRich([['¿Qué puedo prometer? ', { b: true }], 'Si un comercial pregunta por una referencia nueva, para cuándo se puede comprometer sin romper lo ya comprometido.']));

c.push(h2('1.2 Cómo funciona, en cuatro pasos'));
c.push(p('Toda la aplicación gira alrededor de este ciclo. Entenderlo hace que el resto del documento se lea solo.'));
c.push(spacer(60));
c.push(tbl(
  ['Paso', 'Qué ocurre', 'Dónde se ve en la aplicación'],
  [
    ['1. Se configura\nla realidad',
     'Se declara qué secciones existen, cuánta gente y qué máquinas tienen, qué días y turnos trabajan, por qué operaciones pasa cada artículo y qué proveedores externos se usan.',
     'Menú Maestros:\nMaestro de Secciones, Calendario de Secciones, Rutas de Artículo, Buffer Subcontratas, Gestión de Prioridades.'],
    ['2. Se lanza\nel motor',
     'Con la cartera de pedidos pendientes, el motor simula la fábrica hora a hora: coloca cada operación de cada pedido en el primer hueco libre de su sección, respetando el orden de prioridad.',
     'Botón «Sincronizar» de la barra superior. Tarda unos minutos. Cada ejecución queda identificada con su fecha y hora («Última actualización»).'],
    ['3. Se generan\nlos resultados',
     'El motor deja seis conjuntos de resultados: el plan operación a operación, la carga de cada sección día a día, el resumen de servicio por pedido, las alertas y las incidencias de datos.',
     'No se ven directamente: son la materia prima de todas las pantallas de Producción, Reporting y CTP.'],
    ['4. Se decide',
     'El equipo lee las pantallas, detecta los cuellos y los pedidos en riesgo, y actúa: abre un turno, mueve una prioridad, saca trabajo a subcontrata o renegocia una fecha.',
     'Menús Producción, Reporting y CTP Comercial.']
  ],
  [1500, 4300, 3800]
));
c.push(spacer(100));
c.push(note('Idea clave', [
  'SCOPE no ejecuta nada en la fábrica y no da órdenes. Es un simulador de consecuencias: dice qué pasaría si todo siguiera como está hoy. Su valor está en ver el problema con semanas de antelación, cuando todavía hay margen para evitarlo.'
]));

c.push(h2('1.3 Qué hace SCOPE y qué no hace'));
c.push(p('Conviene fijar expectativas desde el principio, porque muchas preguntas sobre las pantallas vienen de aquí.'));
c.push(spacer(60));
c.push(tbl(
  ['Sí hace', 'No hace (en la versión actual v5)'],
  [
    ['Calcular una fecha de fin realista para cada pedido, teniendo en cuenta las colas de todas las secciones.',
     'Buscar la mejor solución posible entre todas las combinaciones. Aplica una regla de prioridad consistente, no una optimización matemática.'],
    ['Detectar en qué sección y qué día se acumula más trabajo del que cabe.',
     'Elegir automáticamente entre dos secciones alternativas que podrían hacer la misma operación. Hoy cada operación tiene una sección fija.'],
    ['Clasificar cada pedido por nivel de urgencia según el margen que le queda.',
     'Reservar hueco por adelantado para un pedido crítico que aún no ha llegado a la sección. Está previsto conceptualmente pero no fuerza esperas.'],
    ['Explicar por qué una operación está en la posición que está.',
     'Gestionar stock de materia prima, calidad ni compras. Esas alertas están previstas en pantalla pero el motor todavía no las produce.']
  ],
  [4800, 4800],
  { boldFirst: false }
));

// ─────────────── 2. VOCABULARIO ───────────────
c.push(h1('2. Vocabulario básico'));
c.push(p('Estos diez términos aparecen en todas las pantallas. Con ellos claros, el resto del documento no necesita traducción.'));
c.push(spacer(60));
c.push(tbl(
  ['Término', 'Qué significa en lenguaje de negocio'],
  [
    ['Sección', 'Un punto de trabajo de la fábrica: Fundición, Pulido, Engaste, Control de Calidad… Puede ser interna (nuestra) o una subcontrata (un proveedor externo). Es la unidad sobre la que se mide la capacidad.'],
    ['Operación', 'Un paso concreto del proceso sobre un pedido: «pulir», «engastar». Cada operación se hace en una sección y tiene una duración que depende de la cantidad.'],
    ['Ruta', 'La secuencia de operaciones por las que pasa un artículo, en orden. Es la receta de fabricación: primero fundir, luego laminar, luego pulir…'],
    ['Orden (OF)', 'La orden de fabricación: una cantidad concreta de un artículo, ligada a un pedido de venta y a un cliente, con una fecha comprometida.'],
    ['Capacidad', 'Los minutos de jornada que una sección tiene abiertos un día concreto, según el calendario. Si un turno no está marcado como abierto, para el motor ese tiempo no existe.'],
    ['Carga', 'Los minutos de esa capacidad que el plan ya ha ocupado con trabajo. La comparación entre carga y capacidad es la saturación.'],
    ['Demanda', 'El trabajo que llega a la sección, quepa o no quepa. A diferencia de la carga, la demanda puede superar el 100% de la capacidad: es la señal de que se está formando un cuello.'],
    ['Margen', 'Las horas que sobran entre la fecha en que el pedido estará terminado según el plan y la fecha comprometida con el cliente. Margen positivo = holgura; margen negativo = atraso.'],
    ['Nivel de servicio', 'La etiqueta de urgencia de un pedido (de S0 a S5), asignada automáticamente en función de su margen. Es el semáforo que se ve en todas las pantallas.'],
    ['Buffer', 'Tiempo muerto que se reserva por logística: el transporte hasta una subcontrata (buffer de entrada), el retorno del material (buffer de salida) o el traslado interno entre secciones.']
  ],
  [1750, 7850]
));

module.exports = c;
