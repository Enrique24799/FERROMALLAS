const H = require('./build.js');
const { p, rp, bullet, bulletRich, h1, h1n, h2, h3, tbl, note, spacer, W } = H;

const c = [];

// ═══════════ 10. DUDAS A VALIDAR CON NEGOCIO ═══════════
c.push(h1('10. Dudas a validar con negocio'));
c.push(p('El capítulo 8 recoge lo que falta por construir: cosas que se sabe cómo hacer y solo hay que decidir cuándo. Este capítulo recoge otra cosa distinta y más incómoda: las preguntas cuya respuesta no es técnica, sino de negocio. Nadie puede desarrollarlas hasta que alguien decida qué se quiere.'));
c.push(p('Cada duda se plantea igual: qué está pasando hoy, por qué importa, qué opciones hay y cuál se recomienda. La recomendación es una propuesta, no una decisión tomada.'));
c.push(spacer(100));
c.push(note('Antes de leer la lista', [
  'Estas observaciones se han hecho sobre la lógica del motor descrita en la especificación v5. El motor ya está implementado sobre SQL con datos reales, y esa implementación puede haber resuelto por su cuenta parte de lo que aquí se plantea, o haberlo resuelto de otra manera.',
  'Conviene contrastar cada punto contra lo que hoy está en producción antes de abrir un desarrollo. Lo que no cambia es la pregunta de negocio: esa hay que responderla igual.'
]));

// ── 10.1 ──
c.push(h2('10.1  Qué se quiere maximizar: pedidos a tiempo o retraso total'));
c.push(p('Es la duda con más consecuencias de toda la lista, porque afecta a todas las fechas que el sistema calcula.'));
c.push(h3('Qué pasa hoy'));
c.push(p('El motor ordena la cola por nivel de servicio, y el nivel de servicio más urgente es el de los pedidos que ya han incumplido su fecha. Es decir: un pedido que ya llega tarde pasa por delante de uno que todavía se puede salvar.'));
c.push(h3('Por qué importa'));
c.push(p('Con la fábrica holgada da igual: llegan los dos. Con la fábrica cargada, que es cuando el orden de la cola decide de verdad, el motor dedica la capacidad a un pedido que ya está perdido y sacrifica otro que estaba a tiempo. El resultado es que se recupera algo de retraso acumulado a costa de incumplir un pedido más.'));
c.push(spacer(80));
c.push(tbl(
  ['Si el objetivo es…', 'El orden actual es…', 'Y habría que…'],
  [
    ['Minimizar el retraso total acumulado en días',
     'Correcto. Atender primero lo más atrasado reduce la suma de días de retraso.',
     'No tocar nada.'],
    ['Maximizar el porcentaje de pedidos servidos a tiempo',
     'Contraproducente. Cada pedido rescatable que se sacrifica es un incumplimiento más.',
     'Situar el nivel de los pedidos ya incumplidos por debajo del de los pedidos todavía rescatables.'],
    ['Proteger a determinados clientes por encima del resto',
     'Insuficiente por sí solo. El motor no distingue clientes.',
     'Incorporar la criticidad del cliente como criterio, antes o después del nivel de servicio.']
  ],
  [2600, 3600, 3400]
));
c.push(spacer(120));
c.push(note('Recomendación', [
  'La pregunta previa es con qué indicador se mide hoy a la fábrica frente a dirección y frente al cliente. Si ese indicador es el porcentaje de pedidos servidos en fecha, el orden actual está trabajando en contra del indicador y conviene cambiarlo.',
  'El cambio en sí es pequeño: afecta al orden relativo de dos niveles de servicio, no a la mecánica del motor. Lo que hay que decidir es si se quiere.'
]));

// ── 10.2 ──
c.push(h2('10.2  Qué debe ocurrir cuando se da de baja una sección o una operación'));
c.push(h3('Qué pasa hoy'));
c.push(p('Las secciones y las operaciones de ruta llevan un indicador de activa o inactiva. Ese indicador se lee y se muestra, pero no filtra: una sección marcada como inactiva sigue recibiendo carga en el cálculo, y una operación de ruta dada de baja se sigue planificando.'));
c.push(h3('Por qué importa'));
c.push(p('Quien da de baja una sección en el maestro da por hecho que deja de usarse. Si el plan sigue pasando por ella, las fechas que el sistema promete atraviesan una sección que no va a trabajar, y nadie lo va a notar hasta que llegue el día.'));
c.push(spacer(80));
c.push(p('La duda no es si hay que corregirlo, que seguramente sí, sino qué se espera exactamente que ocurra:'));
c.push(bullet('Una sección inactiva, ¿desaparece del plan por completo, o se mantiene para las órdenes ya planificadas y solo deja de admitir trabajo nuevo?'));
c.push(bullet('Una operación de ruta dada de baja, ¿se salta y el pedido pasa directamente a la siguiente, o invalida la ruta entera y el artículo deja de poder planificarse?'));
c.push(bullet('¿Hay que avisar de los pedidos que hoy están planificados sobre algo que se acaba de dar de baja?'));
c.push(spacer(120));
c.push(note('Recomendación', [
  'Que el indicador filtre el trabajo nuevo y no toque lo ya planificado, y que al dar de baja se avise de cuántas órdenes del plan vigente pasan por ahí. Es el comportamiento menos sorprendente y el que evita que una baja administrativa rompa un plan en marcha.'
]));

// ── 10.3 ──
c.push(h2('10.3  Si una prioridad manual debe caducar sola'));
c.push(h3('Qué pasa hoy'));
c.push(p('Al imponer una prioridad manual a un pedido se puede indicar hasta cuándo debe mantenerse. Ese campo se guarda, pero no se aplica: la prioridad sigue vigente indefinidamente hasta que alguien la retira a mano.'));
c.push(h3('Por qué importa'));
c.push(p('Las prioridades manuales se saltan todos los criterios del motor. Una prioridad puesta para resolver una urgencia de hace tres meses sigue desplazando pedidos hoy, y lo hace de forma invisible: en la cola no se ve por qué un pedido va delante.'));
c.push(spacer(80));
c.push(tbl(
  ['Opción', 'A favor', 'En contra'],
  [
    ['Que caduque sola en la fecha indicada',
     'El sistema se limpia solo. La fecha deja de ser decorativa.',
     'Un pedido puede perder prioridad sin que nadie se entere, justo cuando todavía hacía falta.'],
    ['Que no caduque, pero que avise',
     'Nadie pierde una prioridad por sorpresa.',
     'Requiere que alguien atienda el aviso. Si no, el problema sigue igual.'],
    ['Dejarlo como está',
     'No hay desarrollo.',
     'La fecha de caducidad en pantalla promete algo que no ocurre. Es peor que no tenerla.']
  ],
  [2800, 3400, 3400]
));
c.push(spacer(120));
c.push(note('Recomendación', [
  'Que caduque sola, y que la pantalla de Gestión de Prioridades muestre un apartado con las prioridades caducadas en los últimos días. Así el sistema se mantiene limpio y, aun así, nadie descubre por sorpresa que su urgencia ya no está.'
]));

// ── 10.4 ──
c.push(h2('10.4  Qué campo manda en los tiempos de la ruta'));
c.push(h3('Qué pasa hoy'));
c.push(p('La pantalla de Rutas de Artículo muestra un tiempo estándar por operación. El motor, sin embargo, no planifica con ese campo: planifica con la velocidad de proceso. Son dos datos distintos que se mantienen por separado.'));
c.push(h3('Por qué importa'));
c.push(p('Cualquiera que compare una fecha del plan con el tiempo estándar que ve en la pantalla de rutas encontrará que las cuentas no cuadran, y concluirá que el sistema calcula mal. Y si los dos campos se desincronizan, lo que se ve y lo que se planifica dejan de tener relación.'));
c.push(spacer(80));
c.push(p('Lo que hay que decidir es cuál de los dos es el dato oficial, quién lo mantiene y qué se hace con el otro.'));
c.push(spacer(120));
c.push(note('Recomendación', [
  'Que gobierne un solo campo y el otro se calcule a partir de él y se muestre como derivado, no como editable. Mientras los dos se puedan teclear por separado, se van a separar.'
]));

// ── 10.5 ──
c.push(h2('10.5  Hasta dónde se puede comprometer una fecha sin mirar el material'));
c.push(h3('Qué pasa hoy'));
c.push(p('El motor planifica capacidad: secciones, calendarios, rutas y tiempos. No conoce el stock ni los plazos de aprovisionamiento. Toda fecha que calcula asume, implícitamente, que el material estará disponible cuando haga falta.'));
c.push(h3('Por qué importa'));
c.push(p('Mientras esa asunción se cumpla, no pasa nada. El problema aparece en las referencias con material de plazo largo o de suministro irregular: ahí el sistema dará una fecha que la fábrica podría cumplir, pero que el almacén no.'));
c.push(spacer(80));
c.push(p('La pregunta para negocio no es si hay que integrar un módulo de materiales, que es una decisión mayor, sino una más acotada:'));
c.push(bulletRich([['¿En qué familias o referencias concretas la asunción de material disponible no se sostiene?', { b: true }]]));
c.push(bullet('¿Son suficientes como para que merezca la pena marcarlas y que el sistema avise al dar una fecha sobre ellas?'));
c.push(spacer(120));
c.push(note('Recomendación', [
  'Empezar por lo barato: marcar esas referencias en el maestro de artículos y que cualquier pantalla que proponga una fecha sobre ellas lo advierta de forma visible. No resuelve el problema, pero evita que se prometa una fecha sin saber que lleva un riesgo detrás.'
]));

// ── 10.6 ──
c.push(h2('10.6  Un pedido, ¿una orden o varias?'));
c.push(h3('Qué pasa hoy'));
c.push(p('Todo el cálculo asume que un pedido se fabrica en una sola orden. Es lo que se ha dado por bueno al diseñar la aplicación.'));
c.push(h3('Por qué importa'));
c.push(p('Si en la práctica hay pedidos que se parten, por volumen o por disponibilidad, el sistema estará dando una sola fecha para algo que en realidad llega en dos o tres entregas. La fecha que da sería la de la última, que suele ser más tardía que la que el cliente percibe.'));
c.push(spacer(80));
c.push(p('Es una pregunta que se responde mirando los datos de los últimos meses: cuántos pedidos han acabado en más de una orden, y si esos casos son excepciones puntuales o una práctica habitual en alguna familia.'));
c.push(spacer(120));
c.push(note('Recomendación', [
  'Medirlo antes de decidir. Si son casos aislados, la asunción actual vale y basta con saber que existe. Si es habitual en alguna familia, afecta al diseño de varias pantallas y conviene abordarlo antes de que el sistema esté en marcha.'
]));

// ── 10.7 ──
c.push(h2('10.7  Quién puede imponer una prioridad manual, y con qué traza'));
c.push(h3('Qué pasa hoy'));
c.push(p('Una prioridad manual se salta todos los criterios del motor: pasa por delante de los pedidos más urgentes, de los que llevan más tiempo esperando y de los que vencen antes. Es la herramienta más potente de toda la aplicación.'));
c.push(h3('Por qué importa'));
c.push(p('Cuanto más fácil sea imponerla, más se usará, y cada uso desplaza pedidos de otros. Si todo el mundo puede marcar urgencias, al cabo de unos meses la mitad de la cartera es urgente y el criterio deja de significar nada.'));
c.push(spacer(80));
c.push(p('Las preguntas concretas:'));
c.push(bullet('¿Quién puede imponer una prioridad manual? ¿Hace falta que lo autorice alguien?'));
c.push(bullet('¿Debe ser obligatorio justificar el motivo, o basta con marcarla?'));
c.push(bullet('¿Alguien revisa periódicamente cuántas hay vigentes y por qué?'));
c.push(spacer(120));
c.push(note('Recomendación', [
  'Motivo obligatorio y un contador visible de prioridades vigentes en la pantalla de Gestión de Prioridades. No hace falta un circuito de aprobación: normalmente basta con que se vea cuántas hay y quién las ha puesto para que el número se mantenga razonable.'
]));

// ── 10.8 ──
c.push(h2('10.8  Las dudas específicas del CTP'));
c.push(p('La pantalla de CTP Comercial tiene sus propias dudas abiertas, que se tratan en detalle en el documento funcional del CTP que acompaña a éste. Se enumeran aquí para que la lista de este capítulo esté completa:'));
c.push(spacer(60));
c.push(tbl(
  ['Duda', 'Situación'],
  [
    ['¿Debe una consulta de CTP reservar capacidad durante un tiempo, para que dos comerciales no ofrezcan el mismo hueco?',
     'Abierta. Es la única con impacto estructural sobre el desarrollo. La recomendación es empezar sin reserva y medir si el problema aparece de verdad.'],
    ['Comercial y producción verán cifras de saturación distintas, porque comercial cuenta los pedidos en firme sin orden lanzada y producción no.',
     'Decidido, pendiente de validar explícitamente por dirección y de comunicar a planta antes del arranque.'],
    ['¿Qué estado exacto define que un pedido está «en firme» y por tanto debe ocupar hueco en la simulación de comercial?',
     'Pendiente de concretar con el responsable del circuito comercial. Es un detalle de integración.']
  ],
  [4300, 5300]
));

// ── 10.9 resumen ──
c.push(h2('10.9  Resumen: qué hay que decidir y con qué urgencia'));
c.push(p('Las dudas no pesan lo mismo. Esta tabla las ordena por lo que bloquean, no por el esfuerzo que cuestan.'));
c.push(spacer(60));
c.push(tbl(
  ['Duda', 'Quién decide', 'Urgencia', 'Qué bloquea si no se decide'],
  [
    ['10.1  Qué se quiere maximizar', 'Dirección', 'Alta',
     'Todas las fechas del sistema. Es la única que cambia el comportamiento del motor en todas las pantallas a la vez.'],
    ['10.2  Baja de secciones y operaciones', 'Producción', 'Alta',
     'La fiabilidad del plan. Hoy una baja en el maestro no tiene efecto y nadie lo sabe.'],
    ['10.4  Qué campo manda en los tiempos', 'Producción', 'Alta',
     'La credibilidad de las fechas frente a quien las contrasta con la pantalla de rutas.'],
    ['10.3  Caducidad de prioridades manuales', 'Producción', 'Media',
     'La limpieza de la cola a medio plazo. No urge el primer mes; sí el sexto.'],
    ['10.7  Gobierno de las prioridades manuales', 'Dirección', 'Media',
     'Que el criterio de urgencia conserve su significado con el uso.'],
    ['10.5  Material y fechas comprometidas', 'Compras y comercial', 'Media',
     'El riesgo de prometer fechas que el almacén no puede sostener.'],
    ['10.8  Reserva de capacidad en el CTP', 'Comercial', 'Media',
     'El diseño del CTP. Cambiarlo después es caro; empezar sin reserva y medir, no.'],
    ['10.6  Un pedido, una o varias órdenes', 'Comercial y producción', 'Baja',
     'Nada de inmediato. Conviene medirlo para saber si la asunción actual se sostiene.']
  ],
  [2500, 1700, 1000, 4400]
));
c.push(spacer(140));
c.push(note('Por dónde empezar', [
  'Las tres primeras se pueden cerrar en una sola reunión, porque son preguntas cortas con respuesta corta: qué indicador manda, qué debe pasar al dar de baja una sección y cuál de los dos campos de tiempo es el oficial.',
  'Las tres juntas afectan a la fiabilidad de todas las fechas que el sistema vaya a dar. El resto puede esperar a tener la aplicación en marcha y datos reales encima de la mesa.'
]));

c.push(spacer(300));
c.push(new H.Paragraph({
  spacing: { before: 200 },
  border: { top: { style: H.BorderStyle.SINGLE, size: 8, color: 'C8A165' } },
  children: [new H.TextRun({ text: 'Documento funcional de referencia · SCOPE · SIKNO · Motor v5', size: 18, color: '5A5F72', italics: true })]
}));

module.exports = c;
