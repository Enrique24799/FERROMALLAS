const H = require('./build.js');
const { p, rp, bullet, bulletRich, h1, h1n, h2, h3, tbl, note, spacer, W } = H;

const c = [];

// ═══════════ 6. CATÁLOGO ═══════════
c.push(h1('6. Catálogo de indicadores'));
c.push(p('Resumen de todos los indicadores calculados de la aplicación. La columna «Origen» remite a las seis tablas de resultado del capítulo 3.'));
c.push(spacer(80));

c.push(h3('Indicadores de servicio al cliente'));
c.push(spacer(40));
c.push(tbl(
  ['Indicador', 'Definición', 'Cálculo', 'Origen'],
  [
    ['% de servicio', 'Pedidos entregados dentro de fecha según el plan.', 'Pedidos que cumplen ÷ total de pedidos.', '33'],
    ['Margen de servicio', 'Horas de holgura de un pedido.', 'Fecha comprometida − fecha estimada de fin.', '33'],
    ['Días Δ', 'El margen expresado en días.', 'Margen en horas ÷ 24.', '33'],
    ['Retraso', 'Cuánto se pasa de fecha un pedido incumplido.', 'Fecha estimada de fin − fecha comprometida, nunca menor que cero.', '33'],
    ['Cumple entrega', 'Indicador de sí o no por pedido.', 'Sí cuando el retraso es cero.', '33'],
    ['Nivel de servicio', 'Etiqueta de urgencia de S0 a S5.', 'Tramo de margen según la tabla de reglas de servicio. S0 se reserva a la prioridad manual.', '33'],
    ['% de cumplimiento\npor cliente', 'Calidad de servicio de cada cliente.', 'Pedidos que cumplen ÷ pedidos totales de ese cliente.', '33'],
    ['Atraso medio\npor cliente', 'Gravedad del incumplimiento por cliente.', 'Media de los días de retraso de sus pedidos.', '33']
  ],
  [1900, 3000, 3700, 1000]
));

c.push(spacer(140));
c.push(h3('Indicadores de capacidad y carga'));
c.push(spacer(40));
c.push(tbl(
  ['Indicador', 'Definición', 'Cálculo', 'Origen'],
  [
    ['Capacidad', 'Minutos de jornada abierta de una sección un día.', 'Suma de la duración de las ventanas de trabajo abiertas ese día.', '31'],
    ['Carga planificada', 'Minutos de esa jornada ocupados por el plan.', 'Suma del tiempo realmente consumido dentro de las ventanas.', '31'],
    ['Saturación\nplanificada', 'Grado de ocupación de la sección.', 'Carga planificada ÷ capacidad. Topado al 100%.', '31'],
    ['Demanda requerida', 'Trabajo que llega a la sección, quepa o no.', 'Duración de las operaciones disponibles ese día ÷ capacidad. Sin tope.', '31'],
    ['Demanda crítica', 'La parte urgente de esa demanda.', 'Igual, contando solo pedidos S0 y S1.', '31'],
    ['Carga no encajada', 'Trabajo que llegó y no cupo.', 'Demanda requerida − carga planificada, nunca menor que cero, ÷ capacidad.', '31'],
    ['No encajado crítico', 'Trabajo urgente que no cupo.', 'Demanda crítica − carga planificada, nunca menor que cero, ÷ capacidad.', '31'],
    ['Carga disponible\nal inicio del día', 'Trabajo que ya estaba esperando al abrir la jornada.', 'Duración de las operaciones liberadas antes del comienzo del día.', '31'],
    ['Carga liberada\ndurante el día', 'Trabajo que aparece con la jornada ya empezada.', 'Duración de las operaciones liberadas dentro del propio día.', '31'],
    ['Tipo de cuello', 'Diagnóstico automático de la sección y el día.', 'Según la tabla de reglas del apartado 5.7.', '31']
  ],
  [1900, 3000, 3700, 1000]
));

c.push(spacer(140));
c.push(h3('Indicadores de plan y alertas'));
c.push(spacer(40));
c.push(tbl(
  ['Indicador', 'Definición', 'Cálculo', 'Origen'],
  [
    ['Duración de operación', 'Tiempo de trabajo efectivo de una operación.', 'Preparación + cantidad ÷ (velocidad × recursos × rendimiento).', '30'],
    ['Fecha de liberación\nestimada', 'Cuándo queda el material disponible para la siguiente operación.', 'Fin de la operación anterior más los buffers que correspondan.', '30'],
    ['Tipo de presencia', 'Si el trabajo ya está en la sección o es una previsión.', 'Real en curso, real en cola o provisional calculada.', '30'],
    ['Posición en la cola', 'El puesto que ocupa una operación en su sección, global y dentro del día.', 'Orden de colocación resultante de los criterios de prioridad.', '30'],
    ['Alertas activas', 'Número de avisos de la última ejecución.', 'Recuento por severidad y por tipo.', '34']
  ],
  [1900, 3000, 3700, 1000]
));

// ═══════════ 7. MATICES ═══════════
c.push(h1('7. Matices de cálculo que conviene conocer'));
c.push(p('Cinco detalles del funcionamiento interno con consecuencias directas en cómo se leen las pantallas. No son errores: son decisiones de diseño de la versión v5 que explican comportamientos que, sin este contexto, resultan desconcertantes.'));

c.push(h2('7.1 La saturación mide reloj de sección, no horas-persona'));
c.push(p('La capacidad de una sección se cuenta en minutos de jornada abierta, no en horas-persona. Es decir: una sección con seis personas trabajando ocho horas tiene una capacidad de 480 minutos, no de 2.880.'));
c.push(p('Las personas no aumentan la capacidad: aumentan la velocidad. Seis personas hacen el mismo trabajo en la sexta parte del tiempo, y ese trabajo ocupa menos minutos de jornada.'));
c.push(p('El sistema es coherente consigo mismo, pero el porcentaje de saturación debe leerse como «qué proporción del reloj de la sección está comprometida», no como «cuántas horas-persona hay vendidas». Comparar este porcentaje con un dato de ocupación de personal calculado de otra forma dará cifras distintas.'));

c.push(h2('7.2 La saturación nunca supera el 100%; la demanda sí'));
c.push(p('La saturación está topada al 100% por construcción: refleja lo que el plan consiguió colocar dentro de la jornada, y no se puede colocar más jornada de la que existe. Todo el exceso se ve en la demanda y en el trabajo no encajado.'));
c.push(p('Por eso una sección puede aparecer «solo» al 100% de saturación durante toda la semana mientras acumula un retraso creciente. La señal de arrastre está en la demanda, nunca en la saturación.'));

c.push(h2('7.3 La demanda se imputa al día en que el trabajo queda disponible'));
c.push(p('Cuando el motor reparte la demanda entre los días, imputa cada operación al día en que el material queda liberado —es decir, cuando la operación podría empezar—, no al día en que finalmente se ejecuta.'));
c.push(p('Esto es lo que convierte la demanda en un indicador de anticipación: dice cuándo llega la presión a la puerta de la sección. Como contrapartida, la demanda de un día concreto y el trabajo realmente hecho ese día no coinciden, y no deben cuadrarse entre sí.'));
c.push(p('Si una operación queda liberada un día sin jornada abierta, su demanda se imputa al siguiente día con calendario en esa sección.'));

c.push(h2('7.4 El «no encajado crítico» es una aproximación'));
c.push(p('El trabajo urgente no encajado se calcula comparando la demanda crítica del día con el total de trabajo planificado, sin distinguir qué parte de ese trabajo planificado era a su vez urgente.'));
c.push(p('En la práctica esto significa que el indicador es conservador: señala correctamente los días en los que hay tensión sobre el trabajo urgente, pero el porcentaje concreto no debe interpretarse como una cifra exacta de horas urgentes perdidas. Sirve para priorizar días y secciones, no para cuantificar con precisión.'));

c.push(h2('7.5 Cada sección procesa un trabajo cada vez'));
c.push(p('El motor asume que una sección no divide su capacidad entre varios pedidos simultáneos: termina uno y empieza el siguiente. Los recursos de la sección aceleran el pedido que se está haciendo, no permiten hacer dos a la vez.'));
c.push(p('Es una simplificación razonable en secciones con un flujo de trabajo único, y es lo que hace que el orden de la cola sea tan determinante. En secciones donde en la realidad conviven varios trabajos en paralelo, el plan tenderá a ser algo más pesimista en las fechas intermedias, aunque la fecha de fin del conjunto se mantiene.'));

// ═══════════ 8. GAPS ═══════════
c.push(h1('8. Lo que la pantalla pide y el motor todavía no calcula'));
c.push(p('La maqueta de pantallas está diseñada por delante del motor: hay indicadores que se muestran con datos de ejemplo porque la lógica de negocio que los produce todavía no existe. Este capítulo los recoge todos en un único sitio, con lo que haría falta para cerrarlos.'));
c.push(p('No es una lista de defectos: es la hoja de ruta funcional pendiente, y sirve para decidir qué se aborda primero.'));
c.push(spacer(80));
c.push(tbl(
  ['Pantalla', 'Indicador afectado', 'Qué falta', 'Impacto'],
  [
    ['Dashboard\nAtraso de Pedidos',
     'Todo el desglose Plan vs Stock: el peso de cada cartera y el porcentaje de servicio separado.',
     'Marcar cada pedido como cartera contra pedido o cartera de reposición de stock. Es un dato de origen, no un cálculo.',
     'Alto.\nEs uno de los indicadores de cabecera de la pantalla principal.'],
    ['Dashboard\nAtraso de Pedidos',
     'Todos los filtros y agrupaciones por familia (Oro, Plata, Bisutería).',
     'Incorporar la familia comercial al artículo y arrastrarla al resumen de pedidos.',
     'Alto.\nEl filtro de familia condiciona pantallas completas.'],
    ['Dashboard\nAtraso de Pedidos',
     'Evolución de atrasos por semana.',
     'Conservar el resultado de cada ejecución para poder comparar en el tiempo. Hoy cada ejecución sustituye a la anterior.',
     'Medio.\nSin histórico no hay tendencia, solo foto fija.'],
    ['Atraso de Pedidos',
     'Columna «Estado de fabricación» (fabricado, en proceso, planificado) y el desglose del gráfico de rangos.',
     'Conectar el avance real de fabricación. El motor conoce el estado de entrada de la orden, pero no registra lo ya fabricado.',
     'Medio.\nSin él no se distingue lo hecho de lo previsto.'],
    ['Gestión de Alertas',
     'Columnas de severidad Media y Baja.',
     'Definir las reglas de negocio que generan alertas de gravedad intermedia. Hoy el motor solo emite Crítica y Alta.',
     'Medio.\nDos de las cuatro columnas quedan vacías.'],
    ['Gestión de Alertas',
     'Filtros por tipo de alerta: stock, calidad, subcontrata.',
     'El motor solo genera dos tipos: retraso de pedido y cuello de sección. Las alertas de stock y calidad requieren integrar esos ámbitos.',
     'Medio.\nDepende de módulos externos al alcance actual.'],
    ['Gestión de Alertas',
     'Gestión de la alerta: asignar responsable, marcar como resuelta, silenciar.',
     'Guardar el estado de cada alerta entre ejecuciones. Hoy se regeneran completas y con identificador nuevo cada vez.',
     'Alto.\nSin esto el kanban se lee, pero no se puede trabajar.'],
    ['Carga por Secciones',
     'La columna «Demanda requerida crítica», distinta de la «Demanda crítica».',
     'Aclarar la definición: el motor produce hoy un único indicador de demanda urgente. O se unifican en pantalla o se define la segunda métrica.',
     'Bajo.\nEs una ambigüedad de definición, no un desarrollo.'],
    ['Calendario\nde Secciones',
     'Los tres turnos independientes de mañana, tarde y noche.',
     'El motor trabaja con una única ventana de jornada por sección y día. Para gestionar tres turnos por separado hacen falta tres ventanas.',
     'Alto.\nCondiciona la fidelidad de toda la capacidad.'],
    ['CTP Comercial',
     'La consulta completa, individual y masiva.',
     'Un modo de simulación aislada: ejecutar el motor con un pedido hipotético sin guardarlo ni consumir capacidad real.',
     'Alto.\nEs el requisito que habilita la pantalla entera.'],
    ['Plan de Operaciones',
     'La columna «Multiplicador» del detalle de ruta.',
     'El motor la calcula internamente pero no la guarda en el resultado. Es solo cuestión de persistirla.',
     'Bajo.\nAfecta a trazabilidad, no a la planificación.'],
    ['(Sin pantalla)',
     'Los errores y avisos de calidad de datos que produce el motor.',
     'Una pantalla que muestre las validaciones: rutas inexistentes, secciones sin calendario, tiempos mal informados, horizonte insuficiente.',
     'Alto.\nHoy un plan calculado sobre datos defectuosos no se distingue de uno correcto.']
  ],
  [1500, 2600, 3200, 2300]
));
c.push(spacer(120));
c.push(note('La recomendación de prioridad', [
  'De toda la lista, la pantalla de validaciones es la que más riesgo elimina por menos esfuerzo: sin ella, nadie sabe si el plan que está mirando se ha calculado sobre datos completos. El resto de indicadores pueden esperar; la confianza en el dato, no.'
]));

// ═══════════ 9. FAQ ═══════════
c.push(h1('9. Preguntas frecuentes'));
c.push(spacer(60));

const faqs = [
  ['¿Por qué un pedido con margen positivo aparece en naranja?',
   'Porque el semáforo no mide si se cumple, sino cuánto colchón queda. Un pedido con doce horas de margen cumple hoy, pero cualquier incidencia lo rompe. Por eso sale en naranja: es un aviso de fragilidad, no de incumplimiento.'],
  ['¿Por qué cambia el plan de una ejecución a otra si no he tocado nada?',
   'Con exactamente los mismos datos de entrada, el plan es idéntico: el motor incluye un criterio de desempate final precisamente para garantizarlo. Si cambia, es porque ha cambiado algún dato: la cartera pendiente, el avance real de las órdenes, el calendario o un maestro.'],
  ['¿Por qué la saturación de una sección es del 100% toda la semana pero los pedidos siguen retrasándose?',
   'Porque la saturación no puede pasar del 100%: mide lo que cupo, no lo que llegó. El retraso se explica en la demanda requerida, que sí puede llegar al 130% o al 150%. Ese exceso es el que se arrastra de un día al siguiente.'],
  ['¿Qué significa «ext.» en lugar de una hora en el plan?',
   'Que esa operación se hace en una subcontrata. El motor sabe qué día está el material fuera, pero no controla el horario interno del proveedor, así que no muestra una hora concreta.'],
  ['¿Qué diferencia hay entre una operación «Real» y una «Prov.»?',
   'Real significa que el material ya está físicamente en esa sección o en su cola. Provisional significa que el motor ha calculado que llegará ahí en esa fecha, pero todavía no ha llegado. Cuanto más lejos en el tiempo, más operaciones provisionales y más sensible es la previsión a cualquier desviación.'],
  ['Si añado una persona a una sección, ¿cuánto adelanto los pedidos?',
   'La forma de saberlo es hacerlo: se cambia el dato en el maestro o en el calendario, se relanza el motor y se compara el porcentaje de servicio y las fechas de fin. Esa es una de las utilidades principales del sistema: cuantificar la decisión antes de tomarla.'],
  ['¿Por qué un pedido urgente no se pone el primero de la cola inmediatamente?',
   'Porque el motor no interrumpe un trabajo ya empezado en la sección, y porque la operación anterior del propio pedido tiene que haber terminado. Si aun así el orden no cuadra, la ruta completa del pedido muestra en qué punto se está perdiendo el tiempo.'],
  ['¿Puedo forzar que un cliente concreto vaya siempre primero?',
   'Sí, marcando sus pedidos como prioridad manual: pasan a nivel S0 y adelantan a todo lo demás. Conviene usarlo con moderación: cada pedido que se adelanta retrasa a otros, y si todo es prioritario el mecanismo pierde su efecto.'],
  ['¿Qué pasa si el calendario no llega hasta donde llega la carga?',
   'El motor prolonga automáticamente el calendario repitiendo el último patrón conocido de la sección, para poder terminar el cálculo, y deja registrada una advertencia. Las fechas de esa zona son estimaciones sobre una capacidad supuesta y no deben comprometerse con clientes.'],
  ['¿Cada cuánto hay que pulsar «Sincronizar»?',
   'Al menos una vez al día, y siempre después de cambiar un maestro, el calendario o una prioridad. Hasta que no se relanza el motor, todas las pantallas siguen mostrando el resultado de la ejecución anterior; la fecha y hora de esa ejecución están siempre visibles en la barra superior.']
];
faqs.forEach(f => {
  c.push(new H.Paragraph({
    spacing: { before: 160, after: 50, line: 260 },
    children: [new H.TextRun({ text: f[0], bold: true, size: 21, color: H.NAVY })]
  }));
  c.push(p(f[1], { after: 60 }));
});


module.exports = c;
