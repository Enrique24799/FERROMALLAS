const H = require('./build.js');
const { p, rp, bullet, bulletRich, h1, h1n, h2, h3, tbl, note, spacer, W } = H;

const c = [];

// ─────────────── 3. LO QUE PRODUCE EL MOTOR ───────────────
c.push(h1('3. Lo que produce el motor: las seis tablas de resultado'));
c.push(p('Cada vez que se pulsa «Sincronizar», el motor deja seis conjuntos de resultados. Ninguno se ve tal cual en la aplicación, pero todas las pantallas se alimentan de ellos. Esta tabla es la clave de lectura del resto del documento: cuando más adelante se diga «este KPI sale de 31», se refiere a la tercera fila.'));
c.push(spacer(60));
c.push(tbl(
  ['Resultado', 'Qué contiene', 'Qué pantallas lo usan'],
  [
    ['20 · Cálculo de operaciones\npor orden',
     'La lista de operaciones que todavía quedan por hacer en cada pedido, con la duración estimada de cada una. Es el desglose previo a colocarlas en el calendario.',
     'Uso interno. Sirve de trazabilidad para auditar por qué una orden tiene la carga que tiene.'],
    ['30 · Plan de operaciones',
     'El plan propiamente dicho: para cada operación de cada pedido, en qué sección se hace, cuándo empieza, cuándo acaba, cuánto dura, en qué posición de la cola queda y por qué.',
     'Plan de Operaciones, detalle de ruta completa, CTP Comercial.'],
    ['31 · Carga por sección y día',
     'Para cada sección y cada día: minutos disponibles, minutos ocupados, saturación, demanda que llega, demanda urgente, trabajo que no ha cabido y el diagnóstico de cuello.',
     'Dashboard (matrices y KPI de demanda), Carga por Secciones.'],
    ['33 · Resumen de pedidos',
     'Una línea por pedido: fecha comprometida, fecha estimada de fin, margen en horas, nivel de servicio, si cumple o no y cuántos días de retraso lleva.',
     'Dashboard (KPI de servicio), Atraso de Pedidos.'],
    ['34 · Alertas',
     'La lista de avisos generados automáticamente: pedidos que no llegan a fecha y secciones con cuello, cada uno con su severidad y una acción sugerida.',
     'Dashboard (contador de alertas), Gestión de Alertas.'],
    ['90 · Validaciones',
     'Los errores y avisos sobre la calidad de los datos de entrada: rutas que no existen, secciones sin calendario, tiempos mal informados.',
     'Hoy no tiene pantalla. Ver capítulo 8.']
  ],
  [1900, 4400, 3300]
));
c.push(spacer(120));
c.push(note('Por qué importa esto', [
  'Si un dato no está en una de estas seis tablas, la pantalla no puede mostrarlo por muy bien diseñada que esté. El capítulo 8 recoge la lista concreta de indicadores que la maqueta muestra y que hoy el motor todavía no calcula.'
]));

// ─────────────── 4. CÓMO DECIDE EL MOTOR ───────────────
c.push(h1('4. Cómo decide el motor el orden de la cola'));
c.push(p('Esta es la parte que más preguntas genera en negocio: «¿por qué mi pedido va detrás de ese otro?». La respuesta está en tres mecanismos encadenados.'));

c.push(h2('4.1 El nivel de servicio: el semáforo de todo el sistema'));
c.push(p('El motor calcula, para cada pedido, cuántas horas de margen le quedan:'));
c.push(spacer(40));
c.push(note('Fórmula del margen', [
  'Margen (horas) = Fecha comprometida con el cliente − Fecha en que el plan dice que estará terminado',
  'Un margen de +72 significa que el pedido acabaría tres días antes de lo prometido. Un margen de −24 significa que llegaría un día tarde.'
]));
c.push(spacer(120));
c.push(p('Ese margen se traduce en una etiqueta de S0 a S5. Los umbrales no están fijados en el programa: se configuran en la pantalla «Gestión de Prioridades», y cambiarlos repinta toda la aplicación.'));
c.push(spacer(60));
c.push(tbl(
  ['Nivel', 'Nombre', 'Margen', 'Color', 'Qué significa para negocio'],
  [
    ['S0', 'Manual crítica', '—', 'Negro', 'Alguien lo ha marcado a mano como intocable. Va primero pase lo que pase, independientemente de su fecha. Es la palanca de excepción.'],
    ['S1', 'Rojo', 'Negativo', 'Rojo', 'El plan dice que no llega. Ya está incumplido: hay que actuar o avisar al cliente.'],
    ['S2', 'Riesgo alto', '0 a 24 h', 'Naranja', 'Llega justo. Cualquier imprevisto —una avería, un retraso de proveedor— lo convierte en incumplimiento.'],
    ['S3', 'Riesgo medio', '24 a 48 h', 'Amarillo', 'Uno o dos días de colchón. Vigilancia, sin acción inmediata.'],
    ['S4', 'Controlado', '48 a 96 h', 'Verde', 'Entre dos y cuatro días de holgura. Situación normal.'],
    ['S5', 'Holgado', 'Más de 96 h', 'Azul', 'Más de cuatro días de holgura. Es el trabajo que se puede desplazar para dejar paso a lo urgente.']
  ],
  [800, 1500, 1250, 1000, 5050]
));
c.push(spacer(120));
c.push(note('Cuidado con esto', [
  'El nivel de servicio no mide la importancia comercial del cliente: mide el riesgo de incumplimiento. Un pedido de un cliente estratégico con seis semanas de plazo saldrá en azul, y es correcto. Para forzar la prioridad de un cliente hay una única palanca: marcarlo como prioridad manual (S0).'
]));

c.push(h2('4.2 El orden dentro de una sección'));
c.push(p('Cuando una sección queda libre y tiene varios trabajos esperando, el motor los ordena aplicando estos criterios, en este orden y sin excepción:'));
c.push(spacer(40));
c.push(tbl(
  ['Orden', 'Criterio', 'Lectura en negocio'],
  [
    ['1º', 'Nivel de servicio', 'Lo más urgente primero: un S1 pasa siempre por delante de un S4.'],
    ['2º', 'Trabajo ya en curso', 'Lo que la sección ya tiene empezado no se interrumpe para meter otra cosa.'],
    ['3º', 'Fecha comprometida', 'A igual urgencia, primero lo que se entrega antes.'],
    ['4º', 'Presencia real', 'A igualdad de todo lo anterior, el material que ya está físicamente en la sección pasa antes que el que todavía tiene que llegar.'],
    ['5º', 'Fecha de disponibilidad', 'El que lleva más tiempo esperando en la cola.'],
    ['6º', 'Código de orden', 'Criterio de desempate final, para que dos ejecuciones con los mismos datos den exactamente el mismo plan.']
  ],
  [1000, 2100, 6500]
));
c.push(spacer(120));
c.push(note('Consecuencia operativa importante', [
  'El motor asume que cada sección procesa un trabajo cada vez: hasta que no termina una orden, no empieza la siguiente. Las personas y las máquinas de la sección no dividen el trabajo en varios pedidos en paralelo, sino que hacen más rápido el pedido que tienen delante.',
  'Por eso la posición en la cola es tan determinante, y por eso añadir gente a una sección adelanta todos los pedidos, no solo uno.'
]));

c.push(h2('4.3 Por qué el motor calcula dos veces'));
c.push(p('Hay una circularidad de fondo: para saber si un pedido es urgente hace falta saber cuándo acabará, pero para saber cuándo acabará hace falta saber en qué orden se hace, que depende de su urgencia.'));
c.push(p('El motor la resuelve calculando dos veces:'));
c.push(bulletRich([['Primera pasada. ', { b: true }], 'Planifica todo usando solo la fecha comprometida como criterio, y obtiene una primera estimación de la fecha de fin de cada pedido.']));
c.push(bulletRich([['Clasificación. ', { b: true }], 'Con esas fechas ya calcula el margen real y asigna el nivel de servicio S0–S5 a cada pedido.']));
c.push(bulletRich([['Segunda pasada. ', { b: true }], 'Vuelve a planificar desde cero, ahora sí ordenando las colas por nivel de servicio. Este segundo plan es el que se muestra en pantalla.']));
c.push(spacer(80));
c.push(p('Efecto práctico: un pedido que en la primera pasada iba a llegar tarde sube de prioridad y, en la segunda, puede acabar llegando a tiempo. Es el comportamiento buscado, y explica por qué el sistema «se autocorrige» hacia el servicio.'));

c.push(h2('4.4 Los tiempos muertos: buffers'));
c.push(p('No todo el tiempo de un pedido es tiempo de trabajo. El motor añade tres esperas:'));
c.push(spacer(60));
c.push(tbl(
  ['Tipo de buffer', 'Cuándo se aplica', 'Efecto sobre las fechas'],
  [
    ['Buffer de entrada\na subcontrata',
     'Antes de que un proveedor externo pueda empezar: preparación del envío, transporte, recepción.',
     'La operación no puede empezar hasta la fecha en que el material queda libre más estas horas. Se configura por proveedor.'],
    ['Buffer de salida\nde subcontrata',
     'Después de que el proveedor termina: retorno del material a fábrica.',
     'La operación siguiente no arranca hasta el fin del proceso más estas horas. Importante: la sección del proveedor sí queda libre antes, al terminar el proceso.'],
    ['Buffer de traslado\ninterno',
     'Entre dos secciones propias, si está activado en los parámetros generales.',
     'Añade unas horas fijas entre el fin de una operación y la disponibilidad de la siguiente.']
  ],
  [2100, 3600, 3900]
));
c.push(spacer(100));
c.push(p('En la pantalla «Plan de Operaciones» las operaciones de subcontrata aparecen con la marca «ext.» en lugar de una hora concreta: el motor sabe el día, pero no controla el horario interno del proveedor.'));

module.exports = c;
