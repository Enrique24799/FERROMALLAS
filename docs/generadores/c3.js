const H = require('./build.js');
const { p, rp, bullet, bulletRich, h1, h1n, h2, h3, tbl, note, spacer, W } = H;

const c = [];

c.push(h1('5. Pantalla por pantalla'));
c.push(p('Este capítulo recorre las once pantallas de la aplicación en el mismo orden en que aparecen en el menú de la izquierda. Cada una se explica con la misma estructura: para qué sirve, qué se ve, qué significa cada indicador y cómo se calcula, y cómo interpretarlo para decidir.'));
c.push(spacer(60));
c.push(tbl(
  ['Menú', 'Pantallas', 'Naturaleza'],
  [
    ['Principal', 'Dashboard General', 'Lectura. Resumen de todo.'],
    ['Maestros', 'Maestro de Secciones · Calendario de Secciones · Rutas de Artículo · Buffer Subcontratas · Gestión de Prioridades', 'Configuración. Son los datos que alimentan al motor: lo que se cambia aquí cambia el plan.'],
    ['Producción', 'Carga por Secciones · Plan de Operaciones', 'Lectura. El resultado del cálculo, para el día a día de fábrica.'],
    ['Reporting', 'Atraso de Pedidos · Gestión de Alertas', 'Lectura y gestión. Servicio al cliente y avisos.'],
    ['CTP Comercial', 'Consulta CTP (individual y masiva)', 'Simulación. Responde a comercial antes de comprometer.']
  ],
  [1400, 5200, 3000]
));

// ═══════════ 5.1 DASHBOARD ═══════════
c.push(h1('5.1 Dashboard General'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Es la pantalla de arranque y la foto de un vistazo: en treinta segundos debe responder si la semana está bajo control o no. No sirve para trabajar en detalle, sino para decidir a qué pantalla hay que ir después.']));
c.push(rp([['Qué se ve. ', { b: true }], 'Una fila superior con cinco tarjetas de indicador y, debajo, cuatro gráficos. Arriba a la derecha se elige el periodo (semana o mes).']));

c.push(h3('Los indicadores de la fila superior'));
c.push(spacer(40));
c.push(tbl(
  ['Indicador', 'Qué significa', 'Cómo se calcula', 'Origen'],
  [
    ['Servicio\nFabricación /\nLogístico',
     'El porcentaje de pedidos de la cartera que el plan entrega en fecha o antes. Es el indicador de cabecera de la compañía.',
     'Pedidos con «cumple entrega = SÍ» dividido entre el total de pedidos del periodo. Un pedido cumple cuando su fecha estimada de fin no supera la fecha comprometida.',
     '33'],
    ['— desglose\nPlan / Stock',
     'El mismo porcentaje separando la cartera que se fabrica contra pedido en firme de la que se fabrica para reponer stock.',
     'Mismo cálculo, filtrando por el tipo de cartera de cada pedido.',
     '33 (+)'],
    ['Peso cartera\nPlan vs Stock',
     'Cuánto pesa cada tipo de cartera sobre el total, y su reparto por familia (Oro, Plata, Bisutería). Contextualiza el dato anterior: un 50% de servicio pesa muy distinto si esa cartera es el 10% o el 60% del negocio.',
     'Reparto de pedidos por tipo de cartera y por familia sobre el total del periodo.',
     '33 (+)'],
    ['Demanda\nRequerida\n(Top 3)',
     'Las tres secciones que más presión reciben. Es el trabajo que llega a la sección, quepa o no quepa en la jornada.',
     'Minutos de trabajo que aterrizan en la sección ese día, divididos entre los minutos de jornada abierta. Puede superar el 100%: por encima de 100 significa que llega más de lo que cabe.',
     '31'],
    ['Demanda\nCrítica\n(Top 3)',
     'Las tres secciones que más presión reciben contando únicamente trabajo urgente. Es la señal de alarma real: presión alta con trabajo holgado se absorbe, presión alta con trabajo urgente rompe el servicio.',
     'Igual que la anterior, pero sumando solo el trabajo de pedidos clasificados como S0 o S1.',
     '31'],
    ['No Encajado\nCrítico',
     'La parte del trabajo urgente que llegó a la sección y no cupo en la jornada. Es trabajo urgente que se arrastra al día siguiente.',
     'Trabajo urgente que llega menos trabajo efectivamente planificado (nunca menos de cero), dividido entre la capacidad del día. La tarjeta muestra la media de las secciones y las tres peores.',
     '31'],
    ['Alertas\nActivas',
     'Cuántos avisos ha generado la última ejecución y de qué gravedad. Es el enlace directo a la pantalla de Alertas.',
     'Recuento de alertas de la ejecución, agrupadas por severidad.',
     '34']
  ],
  [1500, 3050, 3900, 1150]
));
c.push(spacer(80));
c.push(p('(+) Indica que el cálculo requiere un dato que hoy el motor todavía no produce. Ver capítulo 8.', { size: 18, italics: true, color: '5A5F72' }));

c.push(h3('Los cuatro gráficos'));
c.push(spacer(40));
c.push(tbl(
  ['Gráfico', 'Qué muestra y cómo se lee', 'Origen'],
  [
    ['Saturación por sección',
     'Una cuadrícula de secciones (filas) por días (columnas) con el porcentaje de ocupación de cada sección cada día. Verde por debajo del 75%, ámbar entre 75 y 90%, rojo por encima del 90%.\nSe lee en horizontal: una fila roja de lado a lado es una sección estructuralmente llena; una celda roja aislada es un pico.',
     '31'],
    ['Demanda por sección',
     'La misma cuadrícula, pero conmutable entre tres lecturas: demanda requerida, demanda crítica y no encajado crítico. A diferencia de la saturación, aquí los valores pueden pasar del 100%.\nEs la vista de anticipación: la saturación dice lo que ya está lleno; la demanda dice lo que va a desbordar.',
     '31'],
    ['Estado de pedidos por familia',
     'Barras apiladas por familia con tres bloques: en plazo, en riesgo y en atraso. Responde a «¿dónde se concentra el problema de servicio?».\nEn plazo corresponde a los niveles S4 y S5; en riesgo, a S2 y S3; en atraso, a S1 y a cualquier pedido que no cumple.',
     '33 (+)'],
    ['Evolución de atrasos',
     'La línea del porcentaje de pedidos atrasados en las últimas semanas, con filtro por familia. Es el único gráfico que mira hacia atrás: dice si la situación mejora o empeora.\nRequiere conservar el resultado de las ejecuciones anteriores; una única ejecución no genera tendencia.',
     '33 (+)']
  ],
  [1900, 6550, 1150]
));

c.push(h3('Cómo leer esta pantalla en dos minutos'));
c.push(bulletRich([['1. ', { b: true }], 'Mirar el porcentaje de servicio. Si está por debajo del objetivo, el problema existe; el resto de la pantalla dice dónde.']));
c.push(bulletRich([['2. ', { b: true }], 'Mirar «No Encajado Crítico». Si es mayor que cero, hay trabajo urgente que se está quedando sin hacer hoy. Es el indicador más accionable de la pantalla.']));
c.push(bulletRich([['3. ', { b: true }], 'Mirar la cuadrícula de demanda. Si una sección aparece por encima del 100% varios días seguidos, no es un pico: es un cuello estructural y no se resuelve con horas extra puntuales.']));
c.push(bulletRich([['4. ', { b: true }], 'Bajar al detalle: a «Carga por Secciones» si el problema es de capacidad, a «Atraso de Pedidos» si el problema es de servicio a cliente concreto.']));

// ═══════════ 5.2 MAESTRO SECCIONES ═══════════
c.push(h1('5.2 Maestro de Secciones'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Declarar qué puntos de trabajo existen en la fábrica y con qué recursos cuenta cada uno. Es una pantalla de configuración: aquí no hay indicadores calculados, pero lo que se define aquí condiciona todo lo demás.']));
c.push(rp([['Qué se ve. ', { b: true }], 'Una tabla con una línea por sección, buscador y filtros por familia y por tipo. Cada línea se puede editar y se pueden dar de alta secciones nuevas.']));
c.push(spacer(60));
c.push(tbl(
  ['Campo', 'Qué es', 'Cómo afecta al plan'],
  [
    ['Código', 'El identificador corto de la sección (FUN-01, PUL-01…).', 'Es la referencia que usan las rutas para decir dónde se hace cada operación.'],
    ['Familia', 'Agrupación funcional: Fundición, Acabado, Ensamblado, Control.', 'Solo se usa para filtrar y agrupar en pantalla.'],
    ['Tipo', 'Interna o Subcontrata.', 'Si es subcontrata, el motor le aplica los buffers de entrada y salida del proveedor y no cuenta personas ni máquinas propias.'],
    ['Personas / Máquinas', 'Los recursos estándar de la sección.', 'Multiplican la velocidad de trabajo: seis personas hacen la misma operación en la sexta parte del tiempo que una. Si la operación se mide por máquina, el multiplicador son las máquinas.'],
    ['Turnos / Horas día', 'La jornada estándar.', 'Es solo el valor de referencia. La capacidad real que usa el motor es la del calendario diario (pantalla siguiente), no esta.'],
    ['Estado', 'Activo, Parcial o Inactivo.', 'Una sección activa sin calendario cargado genera un error de validación y bloquea el cálculo de las rutas que pasen por ella.']
  ],
  [1700, 3300, 4600]
));
c.push(spacer(120));
c.push(note('Palanca de negocio', [
  'Cambiar el número de personas de una sección es la palanca más directa sobre el plan: reduce proporcionalmente la duración de todas las operaciones que pasan por ella y, con ello, adelanta la fecha de fin de todos los pedidos que la atraviesan. Antes de aprobar una contratación o un refuerzo, esta pantalla y la de Carga por Secciones permiten cuantificar el efecto.'
]));

// ═══════════ 5.3 CALENDARIO ═══════════
c.push(h1('5.3 Calendario de Secciones'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Decir, día a día y turno a turno, cuándo trabaja realmente cada sección y con cuánta gente. Es la fuente de la capacidad: para el motor, el tiempo que no está marcado aquí sencillamente no existe.']));
c.push(rp([['Qué se ve. ', { b: true }], 'Una cuadrícula de secciones por días, con tres casillas por día correspondientes a los turnos de mañana, tarde y noche. Dos pestañas:']));
c.push(bulletRich([['Turnos habilitados. ', { b: true }], 'Se marca o desmarca cada turno. Una marca verde significa jornada abierta; una cruz, cerrada.']));
c.push(bulletRich([['Asignación de personas. ', { b: true }], 'Para cada turno abierto, cuántas personas hay realmente ese día. Permite reflejar vacaciones, bajas o refuerzos puntuales sin tocar el maestro.']));
c.push(spacer(80));
c.push(p('Las secciones de subcontrata aparecen marcadas en dorado y solo admiten el turno de mañana: no se controla el calendario interno del proveedor, solo se sabe si el día está disponible o no.'));
c.push(spacer(100));
c.push(tbl(
  ['Lo que se configura', 'Lo que el motor entiende'],
  [
    ['Un turno marcado', 'Una ventana de trabajo con hora de inicio y fin. Los minutos de esa ventana son la capacidad del día para esa sección.'],
    ['Un turno sin marcar', 'Ese tiempo no existe. Si un pedido llega a la sección un día cerrado, espera hasta la siguiente ventana abierta.'],
    ['Personas asignadas a cero', 'La ventana se salta aunque esté abierta, y queda registrado un aviso: hay jornada pero no hay quien la trabaje.'],
    ['Un día festivo o de paro técnico', 'Se refleja cerrando todos los turnos de ese día. El motor desplaza automáticamente el trabajo al siguiente día hábil.']
  ],
  [3000, 6600]
));
c.push(spacer(120));
c.push(note('Aviso sobre el horizonte de planificación', [
  'Si el calendario no llega tan lejos como la carga pendiente, el motor no se detiene: prolonga automáticamente el calendario repitiendo el último patrón conocido de la sección (excluyendo domingos) para poder terminar la simulación, y deja registrada una advertencia.',
  'Las fechas calculadas más allá del calendario cargado son, por tanto, estimaciones sobre una capacidad supuesta. Conviene mantener el calendario cargado con varias semanas de antelación.'
]));

// ═══════════ 5.4 RUTAS ═══════════
c.push(h1('5.4 Rutas de Artículo'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Definir por qué operaciones pasa cada artículo, en qué orden, en qué sección y a qué ritmo. Es la receta de fabricación y, con diferencia, el dato que más influye en la fiabilidad del plan.']));
c.push(rp([['Qué se ve. ', { b: true }], 'Un árbol desplegable: cada artículo se abre y muestra sus operaciones en orden, con la sección donde se hacen, el tiempo por unidad, el rendimiento y si son internas o de subcontrata. Incluye una función de actualización masiva para cambiar tiempos o rendimientos de un conjunto de operaciones a la vez.']));
c.push(spacer(80));
c.push(h3('Cómo se convierte una ruta en tiempo de fábrica'));
c.push(p('Esta es la fórmula que el motor aplica a cada operación. Es la única fórmula del documento que conviene entender en detalle, porque explica casi todas las duraciones que se ven en pantalla.'));
c.push(spacer(40));
c.push(note('Duración de una operación', [
  'Duración = Tiempo de preparación + ( Cantidad pendiente ÷ ( Velocidad × Recursos × Rendimiento ) )',
  '· Tiempo de preparación: los minutos de puesta a punto, se pagan una sola vez por operación, independientemente de la cantidad.',
  '· Velocidad: unidades por minuto que se hacen con un recurso.',
  '· Recursos: las personas o las máquinas asignadas ese día a esa sección, según cómo se mida la operación.',
  '· Rendimiento: el factor de eficiencia real frente al teórico (un 97% significa que se rinde un 3% menos de lo nominal).'
]));
c.push(spacer(120));
c.push(p('Consecuencias prácticas de esta fórmula:'));
c.push(bullet('El tiempo de preparación penaliza mucho los lotes pequeños y casi nada los grandes. Es el argumento cuantitativo para agrupar pedidos de la misma referencia.'));
c.push(bullet('Doblar las personas de la sección no reduce el tiempo a la mitad exacta: la preparación no se divide.'));
c.push(bullet('Un rendimiento mal informado desplaza todas las fechas en la misma dirección. Si el plan «siempre va optimista», este suele ser el motivo.'));
c.push(bullet('Las operaciones de subcontrata no tienen velocidad: su duración es el plazo comprometido con el proveedor más los buffers de transporte.'));

// ═══════════ 5.5 BUFFER SUBCONTRATAS ═══════════
c.push(h1('5.5 Buffer Subcontratas'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Registrar los proveedores externos y, sobre todo, el tiempo logístico que hay que reservar alrededor de ellos. Sin este dato el plan sería sistemáticamente optimista con todo lo que sale de fábrica.']));
c.push(rp([['Qué se ve. ', { b: true }], 'Una tabla de proveedores con la sección externa que cubren, la familia de producto, los dos buffers en horas —editables directamente en la celda— y si están activos.']));
c.push(spacer(60));
c.push(tbl(
  ['Campo', 'Qué significa', 'Efecto en el plan'],
  [
    ['Buffer de entrada', 'Horas desde que el material queda listo en fábrica hasta que el proveedor puede empezar a trabajarlo.', 'Retrasa el inicio de la operación externa. Un buffer de 48 h significa que el trabajo no arranca hasta dos días después de estar disponible.'],
    ['Buffer de salida', 'Horas desde que el proveedor termina hasta que el material está de vuelta y disponible para la siguiente operación.', 'Retrasa el inicio de la operación siguiente, pero no ocupa al proveedor: su sección queda libre en cuanto acaba el proceso.'],
    ['Prioridad', 'El orden de preferencia cuando varios proveedores cubren la misma sección.', 'El motor asigna siempre el proveedor activo de mayor preferencia. No reparte volumen entre varios.'],
    ['Activa', 'Si el proveedor está operativo.', 'Un proveedor inactivo no se considera. Si ninguno queda activo para una sección externa, las operaciones que la necesiten no se pueden planificar.']
  ],
  [1750, 3550, 4300]
));
c.push(spacer(120));
c.push(note('Limitación conocida', [
  'El maestro de subcontratas contempla un porcentaje de capacidad de seguridad por proveedor, pero la versión v5 del motor todavía no lo utiliza para limitar el volumen que se le envía. En la práctica, esto significa que el plan puede asignar a un proveedor más trabajo del que realmente aceptaría. Conviene contrastar las cargas externas con el proveedor antes de darlas por buenas.'
]));

// ═══════════ 5.6 PRIORIDADES ═══════════
c.push(h1('5.6 Gestión de Prioridades'));
c.push(rp([['Para qué sirve. ', { b: true }], 'Definir dónde está la frontera entre «tranquilo», «vigilar» y «actuar». Es la pantalla que traduce la política de servicio de la compañía en umbrales concretos.']));
c.push(rp([['Qué se ve. ', { b: true }], 'La tabla de los seis niveles de servicio con su rango de margen en horas, su prioridad numérica, su color y su descripción. Es la leyenda de todos los semáforos de la aplicación.']));
c.push(spacer(80));
c.push(p('Los umbrales que se ven en la tabla (24, 48 y 96 horas) no están grabados en el programa: son configuración. Modificarlos tiene tres efectos simultáneos que conviene anticipar antes de tocar nada:'));
c.push(bulletRich([['Repinta la aplicación. ', { b: true }], 'Todos los semáforos de todas las pantallas cambian de color a la vez.']));
c.push(bulletRich([['Cambia el orden de las colas. ', { b: true }], 'El nivel de servicio es el primer criterio de prioridad, así que mover un umbral reordena físicamente el trabajo en las secciones y cambia las fechas de entrega.']));
c.push(bulletRich([['Cambia el volumen de alertas. ', { b: true }], 'Los indicadores de demanda crítica y el kanban de alertas se alimentan de los niveles S0 y S1.']));
c.push(spacer(100));
c.push(note('Recomendación', [
  'Endurecer los umbrales (por ejemplo, considerar «riesgo alto» todo lo que tenga menos de 48 horas de margen en lugar de 24) hace que el sistema avise antes, pero también multiplica el número de pedidos marcados como urgentes. Si casi todo es crítico, nada lo es: la demanda crítica pierde poder de discriminación y el kanban de alertas se satura. Conviene ajustarlos una vez, con datos reales de varias semanas, y dejarlos estables.'
]));

module.exports = c;
