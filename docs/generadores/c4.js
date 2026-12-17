const H = require('./build.js');
const { p, rp, bullet, bulletRich, h1, h1n, h2, h3, tbl, note, spacer, W } = H;

const c = [];

// ═══════════ 5.7 CARGA POR SECCIONES ═══════════
c.push(h1('5.7 Carga por Secciones'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Ver, sección por sección y día por día, cuánto trabajo hay frente a cuánta capacidad. Es la pantalla de decisión de capacidad: aquí se decide si hay que abrir un turno, reforzar una sección o sacar trabajo fuera.']));
c.push(rp([['Qué se ve. ', { b: true }], 'Una tabla con las secciones en filas y diez días laborables en columnas, más una media a la derecha. Cuatro botones conmutan qué se está mirando. Al pulsar una sección se abre un panel con el detalle día a día; con doble clic se salta al Plan de Operaciones ya filtrado por esa sección.']));

c.push(h3('Las cuatro lecturas de la tabla'));
c.push(p('Es la misma cuadrícula vista con cuatro métricas distintas. Entender la diferencia entre ellas es entender la pantalla.'));
c.push(spacer(40));
c.push(tbl(
  ['Métrica', 'Pregunta que responde', 'Cómo se calcula', '¿Pasa de 100%?'],
  [
    ['Saturación\nplanificada',
     '¿Cuánto de la jornada está ya ocupado por trabajo colocado en el plan?',
     'Minutos de jornada efectivamente ocupados dividido entre minutos de jornada abierta.',
     'No.\nEstá topada al 100% por definición: no se puede ocupar más jornada de la que existe.'],
    ['Demanda\nrequerida',
     '¿Cuánto trabajo llega a esta sección este día, quepa o no?',
     'Suma de la duración de todas las operaciones que quedan disponibles para esta sección ese día, dividida entre la capacidad del día.',
     'Sí.\nUn 130% significa que llega un 30% más de trabajo del que cabe.'],
    ['Demanda\ncrítica',
     '¿Cuánto de ese trabajo que llega es urgente?',
     'Igual que la anterior, contando solo operaciones de pedidos en nivel S0 o S1.',
     'Sí.'],
    ['No encajado\ncrítico',
     '¿Cuánto trabajo urgente se ha quedado sin hacer hoy?',
     'Demanda crítica menos trabajo efectivamente planificado (nunca por debajo de cero), dividido entre la capacidad.',
     'En la práctica no, pero cualquier valor por encima de cero ya es una señal de acción.']
  ],
  [1500, 2400, 3400, 2300]
));
c.push(spacer(120));
c.push(note('El matiz que evita la confusión más habitual', [
  'La saturación y la demanda no son la misma cosa mirada dos veces. La saturación mide lo que el plan consiguió colocar; la demanda mide lo que pedía entrar.',
  'Una sección al 100% de saturación y al 135% de demanda no está «al 100% y ya está»: está llena y además acumulando un 35% de trabajo que se arrastra a los días siguientes. La saturación sola nunca revelaría ese arrastre, porque no puede pasar del 100%.'
]));

c.push(h3('El panel de detalle de una sección'));
c.push(p('Al pulsar sobre una sección se despliega su detalle día a día, con dos columnas adicionales que no están en la vista resumida:'));
c.push(spacer(40));
c.push(tbl(
  ['Columna', 'Qué es'],
  [
    ['Horas disponibles', 'Las horas de jornada abierta ese día para esa sección, según el calendario. Es la capacidad expresada en horas en lugar de en porcentaje.'],
    ['Horas planificadas', 'Las horas de esa jornada que el plan ha ocupado. La diferencia con las anteriores es el hueco libre real.']
  ],
  [2400, 7200]
));
c.push(spacer(100));
c.push(p('Estas dos columnas son las que sirven para dimensionar una acción concreta: si faltan 12 horas de trabajo y un turno adicional aporta 8, se sabe de inmediato que un solo turno no resuelve el día.'));

c.push(h3('El diagnóstico automático de cuello'));
c.push(p('Para cada sección y cada día, el motor emite un diagnóstico y propone una acción. Esta es la tabla completa de reglas, en orden de aplicación:'));
c.push(spacer(40));
c.push(tbl(
  ['Diagnóstico', 'Cuándo se emite', 'Lectura de negocio', 'Acción sugerida'],
  [
    ['Cuello crítico',
     'Hay trabajo urgente que no ha cabido.',
     'Lo más grave. Se está dejando sin hacer trabajo de pedidos que ya están en riesgo de incumplimiento.',
     'Revisar prioridad, abrir segundo turno o dar apoyo operativo.'],
    ['Presión con impacto\ncrítico moderado',
     'Llega más trabajo del que cabe y al menos un 20% de la capacidad corresponde a trabajo urgente.',
     'Todavía cabe lo urgente, pero el margen se ha agotado. Un imprevisto lo convierte en cuello crítico.',
     'Vigilar los pedidos S0 y S1 y proteger el hueco disponible.'],
    ['Presión sin impacto\ncrítico',
     'Llega más trabajo del que cabe, pero nada urgente.',
     'La sección acumula cola, pero de trabajo con holgura. Es un arrastre asumible mientras el servicio no se resienta.',
     'Seguimiento. No requiere acción inmediata.'],
    ['Servicio a priorizar',
     'Cabe todo, pero hay trabajo urgente en la cola.',
     'No hay problema de capacidad, sí de orden: conviene asegurar que lo urgente se hace primero.',
     'Priorizar el trabajo crítico disponible.'],
    ['OK', 'Ninguna de las anteriores.', 'Situación normal.', 'Sin acción.']
  ],
  [1700, 2500, 3100, 2300]
));
c.push(spacer(120));
c.push(note('Cómo usar esta pantalla en la reunión de planificación', [
  '1. Conmutar a «Demanda requerida» y buscar filas con varios días seguidos por encima del 100%: son los cuellos estructurales de la semana.',
  '2. Conmutar a «No encajado crítico»: cualquier celda distinta de cero es trabajo urgente que se está quedando atrás hoy.',
  '3. Abrir el detalle de la sección afectada y mirar horas disponibles frente a horas planificadas para dimensionar la acción.',
  '4. Doble clic para saltar al plan de esa sección y ver qué pedidos concretos están en juego antes de decidir.'
]));

// ═══════════ 5.8 PLAN DE OPERACIONES ═══════════
c.push(h1('5.8 Plan de Operaciones'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Es la lista de trabajo de una sección: qué hay que hacer, en qué orden y cuándo. Es la pantalla del responsable de sección y del planificador en el día a día.']));
c.push(rp([['Qué se ve. ', { b: true }], 'Se elige una sección en el desplegable y aparece la secuencia de operaciones que le corresponden, en el orden en que el motor las ha colocado. Con doble clic sobre cualquier línea se abre la ruta completa del pedido, para ver de dónde viene y a dónde va.']));

c.push(h3('Qué significa cada columna'));
c.push(spacer(40));
c.push(tbl(
  ['Columna', 'Qué es', 'De dónde sale'],
  [
    ['Semáforo', 'El nivel de servicio del pedido, con el mismo código de color de la pantalla de Prioridades. Indica la urgencia, no el estado del trabajo.', 'Nivel de servicio (33)'],
    ['Orden / Pedido / Referencia', 'La orden de fabricación, el pedido de venta al que pertenece y el artículo.', '30'],
    ['Operación', 'Qué paso concreto de la ruta se hace aquí.', '30'],
    ['Tipo', '«Real» significa que el material ya está físicamente en la sección o en su cola. «Prov.» (provisional) significa que el motor ha calculado que llegará, pero todavía no está.', 'Tipo de presencia (30)'],
    ['Inicio y Fin planificado', 'Cuándo empieza y cuándo termina esta operación concreta. En subcontratas aparece «ext.» porque no se controla el horario del proveedor.', '30'],
    ['Fecha entrega pedido', 'La fecha comprometida con el cliente. Es la referencia contra la que se mide todo.', '33'],
    ['Fecha fin total', 'Cuándo estará terminado el pedido completo, no solo esta operación. Si es posterior a la fecha de entrega, el pedido llega tarde.', '33'],
    ['H', 'Las horas de trabajo efectivo que consume esta operación, ya descontados los recursos asignados.', 'Duración (30)'],
    ['Fecha de liberación estimada', 'Cuándo queda el material disponible para empezar esta operación, una vez terminada la anterior y sumados los buffers. Es la fecha a partir de la cual la sección puede cogerlo.', '30'],
    ['Estado', 'La etiqueta de riesgo derivada del nivel de servicio: Manual, Crítico, Riesgo Alto, Riesgo Medio u OK.', '33']
  ],
  [2100, 6200, 1300]
));

c.push(h3('La ruta completa de un pedido'));
c.push(p('El doble clic abre el recorrido completo del pedido por la fábrica, con una línea por operación y cuatro columnas de trazabilidad que explican de dónde sale cada duración:'));
c.push(spacer(40));
c.push(tbl(
  ['Columna', 'Qué es'],
  [
    ['Secuencia', 'El orden de la operación dentro de la ruta (10, 20, 30…).'],
    ['Velocidad', 'Unidades por minuto que se producen con un recurso, según la ruta del artículo.'],
    ['Multiplicador', 'Cuántos recursos —personas o máquinas— se aplican. Es lo que convierte la velocidad unitaria en velocidad real de la sección.'],
    ['Cantidad pendiente', 'Las unidades que quedan por procesar.'],
    ['Duración', 'El resultado de la fórmula del apartado 5.4, en minutos.']
  ],
  [2400, 7200]
));
c.push(spacer(120));
c.push(note('La pregunta que esta pantalla contesta mejor que ninguna otra', [
  '«¿Por qué este pedido está el jueves y no el martes?»',
  'La respuesta está siempre en una de estas tres columnas: la fecha de liberación estimada (el material no estaba disponible antes), el semáforo de los pedidos que tiene por delante (había trabajo más urgente en la cola) o la duración (la operación consume más jornada de la que quedaba libre).'
]));

// ═══════════ 5.9 ATRASO DE PEDIDOS ═══════════
c.push(h1('5.9 Atraso de Pedidos'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Es la pantalla del servicio al cliente: qué pedidos llegan tarde, de qué clientes, cuánto tarde y con qué tendencia. Es la que se lleva al comité y la que usa comercial antes de llamar a un cliente.']));
c.push(rp([['Qué se ve. ', { b: true }], 'Un filtro de familia arriba a la derecha que afecta a toda la pantalla, cuatro tarjetas de indicador, dos gráficos y la tabla de detalle pedido a pedido. Las tarjetas de cartera son pulsables: al hacer clic, filtran la tabla inferior.']));

c.push(h3('Las tarjetas de cartera'));
c.push(p('Las dos primeras tarjetas descomponen el servicio separando la cartera contra pedido de la cartera contra stock. Dentro de cada una, los tres porcentajes son excluyentes entre sí y suman el total de esa cartera.'));
c.push(spacer(40));
c.push(tbl(
  ['Indicador', 'Qué significa', 'Cómo se calcula'],
  [
    ['% Servicio', 'El porcentaje de pedidos de esa cartera que el plan entrega dentro de fecha. Es el titular de la tarjeta.', 'Pedidos con «cumple entrega = SÍ» sobre el total de esa cartera.'],
    ['En fecha', 'Pedidos con holgura suficiente. No requieren atención.', 'Pedidos con margen positivo y por encima del umbral de riesgo (niveles S4 y S5).'],
    ['Atrasado', 'Pedidos que el plan no consigue entregar a tiempo. Ya están incumplidos.', 'Pedidos con margen negativo (nivel S1) o marcados como no cumplen.'],
    ['Potencial atraso', 'Pedidos que llegan justos: hoy cumplen, pero sin colchón. Son los que hay que vigilar esta semana.', 'Pedidos con margen positivo pero por debajo del umbral de riesgo (niveles S2 y S3).']
  ],
  [1700, 4200, 3700]
));
c.push(spacer(100));
c.push(p('Las dos tarjetas siguientes ordenan a los clientes por comportamiento: el Top 3 de cumplimiento (los mejor servidos, en porcentaje de pedidos en fecha) y el Top 3 de atraso (los peor servidos, en días medios de retraso). Ambas se obtienen agrupando el resumen de pedidos por cliente.'));

c.push(h3('Los gráficos y la tabla de detalle'));
c.push(spacer(40));
c.push(tbl(
  ['Elemento', 'Qué muestra y cómo se lee'],
  [
    ['Evolución de atrasos', 'El porcentaje de pedidos atrasados semana a semana, con filtro por familia. Responde a si la situación mejora o empeora; requiere conservar los resultados de ejecuciones anteriores.'],
    ['Pedidos por rango\nde cumplimiento', 'Distribución de los pedidos según cuántos días de adelanto o retraso llevan, agrupados en tramos (más de 5 días de adelanto, hoy, mañana, más de 7 días de retraso…). Al pulsar una barra se filtra la tabla inferior. Es la vista que dice si el problema son muchos pedidos poco tarde o pocos pedidos muy tarde: la acción es completamente distinta en cada caso.'],
    ['Tabla de detalle', 'Una línea por pedido con cliente, referencia, familia, fecha requerida, mejor fecha alcanzable y días de diferencia. El doble clic abre la ruta completa del pedido, para ver en qué sección concreta se está perdiendo el tiempo.']
  ],
  [2200, 7400]
));
c.push(spacer(100));
c.push(tbl(
  ['Columna de la tabla', 'Qué es', 'Origen'],
  [
    ['F. Requerida', 'La fecha comprometida con el cliente.', '33'],
    ['F. Mejor', 'La fecha más temprana en que el plan puede terminar el pedido completo.', '33'],
    ['Días Δ', 'La diferencia entre ambas, en días. Positivo es holgura; negativo, retraso.', 'Margen en horas ÷ 24 (33)'],
    ['Tipo de cartera', 'Si el pedido es contra pedido en firme o reposición de stock.', '33 (+)'],
    ['Estado fabricación', 'En qué punto está realmente: fabricado, en proceso o todavía solo planificado.', '33 (+)']
  ],
  [2100, 6200, 1300]
));

// ═══════════ 5.10 ALERTAS ═══════════
c.push(h1('5.10 Gestión de Alertas'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Convertir los números de las demás pantallas en una lista de cosas que alguien tiene que hacer. Es la traducción de «hay un problema» a «este problema, aquí, con esta gravedad».']));
c.push(rp([['Qué se ve. ', { b: true }], 'Un tablero kanban con cuatro columnas por severidad —Crítico, Alta, Media y Baja— y una tarjeta por alerta. Filtros por sección, tipo, interna o subcontrata y rango de fechas.']));

c.push(h3('Qué alertas genera hoy el motor'));
c.push(p('La versión actual del motor produce automáticamente dos tipos de alerta. Se regeneran completas en cada ejecución.'));
c.push(spacer(40));
c.push(tbl(
  ['Tipo de alerta', 'Cuándo se genera', 'Severidad asignada', 'Qué dice la tarjeta'],
  [
    ['Retraso de pedido',
     'Por cada pedido que el plan no consigue entregar dentro de fecha.',
     'Crítica si el pedido está en nivel S0 o S1; Alta en el resto de casos.',
     'Las horas de retraso estimadas y la sugerencia de revisar la cola, añadir capacidad o recurrir a subcontrata.'],
    ['Cuello de sección',
     'Por cada combinación de sección y día diagnosticada como cuello crítico o como presión con impacto crítico moderado.',
     'Crítica en el primer caso; Alta en el segundo.',
     'El porcentaje de demanda requerida y de demanda crítica de ese día, y la acción sugerida correspondiente.']
  ],
  [1700, 2700, 2400, 2800]
));
c.push(spacer(120));
c.push(note('Diferencia entre la maqueta y el motor actual', [
  'El tablero está diseñado con cuatro columnas de severidad y filtros por tipo de alerta (capacidad, stock, subcontrata, calidad). El motor v5 solo emite dos severidades —Crítica y Alta— y dos tipos —retraso de pedido y cuello de sección—. Las columnas Media y Baja y las alertas de stock y calidad requieren desarrollos adicionales, recogidos en el capítulo 8.',
  'Además, las alertas se recalculan por completo en cada ejecución y reciben un identificador nuevo. Para poder gestionarlas de verdad —asignar un responsable, marcar una como resuelta, silenciar una recurrente— hace falta guardar el estado de cada alerta entre ejecuciones.'
]));

// ═══════════ 5.11 CTP ═══════════
c.push(h1('5.11 CTP Comercial'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Responder a la pregunta que comercial hace todos los días: «¿para cuándo puedo comprometer esto?». CTP significa Capable To Promise, es decir, la fecha que la fábrica puede realmente sostener, no la que se querría prometer.']));
c.push(rp([['Qué se ve. ', { b: true }], 'Dos pestañas. La individual consulta una referencia y una cantidad. La masiva permite cargar una lista de referencias —a mano o pegándolas desde Excel— y calcularlas todas de una vez, con navegación entre ellas para ver el detalle de cada una.']));

c.push(h3('Cómo se calcula la fecha propuesta'));
c.push(p('La consulta CTP no es una estimación aparte ni una regla de plazo estándar. Es una ejecución del mismo motor con un pedido hipotético añadido a la cartera real:'));
c.push(bulletRich([['1. ', { b: true }], 'Se toma la referencia y la cantidad consultadas y se construye una orden ficticia con la ruta de ese artículo.']));
c.push(bulletRich([['2. ', { b: true }], 'Se añade a la cartera pendiente actual y se vuelve a simular la fábrica completa, con las mismas colas, la misma capacidad y las mismas prioridades.']));
c.push(bulletRich([['3. ', { b: true }], 'La fecha de fin que el plan asigna a esa orden ficticia es la mejor fecha de entrega posible.']));
c.push(bulletRich([['4. ', { b: true }], 'Esa fecha se compara con la que pide el cliente para dar el semáforo.']));
c.push(spacer(80));
c.push(tbl(
  ['Semáforo', 'Cuándo aparece', 'Qué debe hacer comercial'],
  [
    ['En plazo', 'La fecha alcanzable deja tres días o más de margen sobre la pedida.', 'Comprometer con normalidad.'],
    ['Ajustado', 'El margen está entre cero y tres días.', 'Se puede comprometer, pero sin colchón. Conviene avisar de que no admite cambios de alcance ni de cantidad.'],
    ['Inviable', 'La fecha alcanzable es posterior a la pedida.', 'No comprometer esa fecha. La pantalla indica cuántos días de retraso tendría; a partir de ahí se negocia fecha, se parte el pedido o se escala para forzar prioridad.']
  ],
  [1500, 3600, 4500]
));
c.push(spacer(100));
c.push(p('Debajo del semáforo, la pantalla desglosa el recorrido operación a operación —para ver en qué sección se concentra el plazo— y muestra la planificación ya lanzada para esa misma referencia, por si conviene agrupar la nueva demanda con una orden existente en lugar de crear otra.'));
c.push(spacer(120));
c.push(note('Condición imprescindible', [
  'La consulta CTP debe ejecutarse en modo simulación: el pedido hipotético no puede quedar guardado ni ocupar capacidad real. Si una consulta comercial consumiera hueco, dos comerciales consultando la misma referencia se bloquearían mutuamente y la cartera se llenaría de pedidos que nunca existieron. La versión v5 del motor todavía no dispone de ese modo de simulación aislada; es un desarrollo necesario antes de abrir la pantalla a comercial.'
]));

module.exports = c;
