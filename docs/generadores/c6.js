const H = require('./build.js');
const { p, rp, bullet, bulletRich, h1, h1n, h2, h3, tbl, note, spacer, W } = H;

const c = [];

// ═══════════ 10. DUDAS A VALIDAR CON NEGOCIO ═══════════
c.push(h1('10. Dudas a validar con negocio'));
c.push(p('El capítulo 8 recoge lo que falta por construir: cosas que se sabe cómo hacer y solo hay que decidir cuándo. Este capítulo recoge otra cosa distinta: las preguntas abiertas del CTP cuya respuesta no es técnica, sino de negocio. Nadie puede desarrollarlas hasta que alguien decida qué se quiere.'));
c.push(p('Son las dudas de la pantalla de CTP Comercial porque es la única que todavía está por definir. El resto de pantallas responden a reglas ya acordadas, recogidas a lo largo de este documento.'));
c.push(spacer(100));
c.push(note('Dónde está el detalle', [
  'Estas dudas se tratan con más profundidad, junto con las doce reglas de negocio ya acordadas para el CTP, en el documento funcional del CTP que acompaña a éste. Aquí se recogen para que la guía quede completa y para que quien decida sepa qué tiene encima de la mesa.'
]));

// ── 10.1 ──
c.push(h2('10.1  Si una consulta debe reservar capacidad durante un tiempo'));
c.push(p('Es la única duda abierta con impacto estructural sobre el desarrollo. Cambiarla más adelante es caro; decidirla ahora, no.'));
c.push(h3('Cómo está planteado hoy'));
c.push(p('Una consulta de CTP no reserva nada. Pregunta qué fecha es alcanzable con la cartera de ese momento y desaparece. Dos comerciales pueden consultar la misma semana a la misma hora, recibir los dos la misma fecha y ofrecérsela a dos clientes distintos. El hueco se lo quedará el pedido que primero se cierre.'));
c.push(h3('Por qué importa'));
c.push(p('Mientras haya holgura no pasa nada: los dos pedidos caben. El problema aparece en campaña, que es justo cuando la fecha se convierte en argumento de venta y cuando más consultas se hacen. Ahí sí puede ocurrir que se prometa dos veces el mismo hueco, y el segundo cliente se entere tarde.'));
c.push(spacer(80));
c.push(tbl(
  ['Opción', 'A favor', 'En contra'],
  [
    ['No reservar\n(planteamiento actual)',
     'Simple, sin mantenimiento y sin huecos bloqueados por oferta que nunca se cierra. La fábrica trabaja siempre sobre compromiso real.',
     'Riesgo de prometer dos veces el mismo hueco en los momentos de más actividad.'],
    ['Reservar con caducidad',
     'Protege la oferta durante el tiempo que el cliente tarda en decidir.',
     'Hay que decidir cuánto dura la reserva, quién puede liberarla antes y qué pasa al caducar. Y la fábrica queda con capacidad apartada que quizá no se use.']
  ],
  [2600, 3600, 3400]
));
c.push(spacer(120));
c.push(note('Recomendación', [
  'Empezar sin reserva y medir. Si en los primeros meses aparecen casos reales de doble promesa, se replantea entonces, ya con datos de cuántas veces ocurre y por qué importe.',
  'Conviene, eso sí, dejar registrada cada consulta desde el primer día: quién la hizo, cuándo, qué preguntó y qué se respondió. Sin ese registro no habrá forma de medirlo cuando llegue el momento de decidir.'
]));

// ── 10.2 ──
c.push(h2('10.2  Las dos saturaciones: comercial verá más carga que producción'));
c.push(h3('Cómo está planteado hoy'));
c.push(p('Producción solo ve las órdenes de fabricación lanzadas. Comercial, en el CTP, ve además los pedidos ya en firme que todavía no tienen orden lanzada, en forma de órdenes previsionales que ocupan hueco en la simulación.'));
c.push(h3('Por qué importa'));
c.push(p('Las dos pantallas van a enseñar cifras de saturación distintas para la misma fábrica y el mismo día. Comercial verá siempre más carga. Es correcto y está decidido así a propósito: producción planifica trabajo, y el trabajo empieza cuando hay una orden lanzada; comercial necesita contar el compromiso aunque la orden no exista todavía.'));
c.push(spacer(80));
c.push(p('La duda no es si el planteamiento es correcto, sino si está validado y comunicado. Si alguien lo descubre en una reunión sin saberlo de antes, lo interpretará como un error del sistema.'));
c.push(spacer(120));
c.push(note('Lo que hace falta', [
  'Que dirección lo valide explícitamente y que se explique a planta antes del arranque. En la pantalla ya está la pista: cada consulta indica cuántas órdenes previsionales incluye.',
  'Conviene además medir el tiempo medio entre que un pedido pasa a firme y se lanza su orden. Mientras sean pocos días, la diferencia entre las dos vistas es pequeña y el modelo se sostiene. Si ese plazo se alargase, habría que replantear si producción debe ver también las órdenes previsionales, marcadas de otra forma.'
]));

// ── 10.3 ──
c.push(h2('10.3  Qué estado define que un pedido está «en firme»'));
c.push(h3('Por qué hay que concretarlo'));
c.push(p('De esa definición depende qué pedidos generan una orden previsional y, por tanto, cuánto hueco se considera ocupado al dar una fecha. Si la condición es demasiado laxa, el CTP contará como comprometido lo que todavía es una oferta y dará fechas pesimistas. Si es demasiado estricta, dará fechas optimistas.'));
c.push(spacer(80));
c.push(p('Es una pregunta corta para quien lleva el circuito comercial: en qué estado exacto del pedido se considera que el cliente ya no se va a echar atrás.'));
c.push(spacer(120));
c.push(note('Recomendación', [
  'Elegir el estado más tardío que siga siendo fiable, y revisarlo a los pocos meses comparando cuántos pedidos en ese estado acabaron cancelándose. Es un detalle de integración, no de diseño: se puede cambiar después sin tocar nada más.'
]));

// ── 10.4 ──
c.push(h2('10.4  Hasta dónde se puede comprometer una fecha sin mirar el material'));
c.push(h3('Cómo está planteado hoy'));
c.push(p('El CTP calcula capacidad: secciones, calendarios, rutas y tiempos. No conoce el stock ni los plazos de aprovisionamiento. Toda fecha que propone asume, implícitamente, que el material estará disponible cuando haga falta.'));
c.push(h3('Por qué importa'));
c.push(p('Hasta ahora esa asunción se quedaba dentro de casa. Con el CTP en marcha, se convierte en una fecha que un comercial da a un cliente. En las referencias con material de plazo largo o suministro irregular, el sistema dará una fecha que la fábrica podría cumplir pero que el almacén no.'));
c.push(spacer(80));
c.push(p('La pregunta para negocio no es si hay que integrar un módulo de materiales, que es una decisión mayor, sino una más acotada:'));
c.push(bulletRich([['¿En qué familias o referencias concretas la asunción de material disponible no se sostiene?', { b: true }]]));
c.push(bullet('¿Son suficientes como para que merezca la pena marcarlas y que el CTP avise al dar una fecha sobre ellas?'));
c.push(spacer(120));
c.push(note('Recomendación', [
  'Empezar por lo barato: marcar esas referencias en el maestro de artículos y que el CTP lo advierta de forma visible al proponer una fecha sobre ellas. No resuelve el problema, pero evita que se prometa una fecha sin saber que lleva un riesgo detrás.'
]));

// ── 10.5 resumen ──
c.push(h2('10.5  Resumen: qué está decidido y qué no'));
c.push(p('Las decisiones ya tomadas se recogen aquí junto a las dudas abiertas, para que quede claro de un vistazo qué hay que resolver y qué no.'));
c.push(spacer(60));
c.push(tbl(
  ['Cuestión', 'Estado', 'Quién decide'],
  [
    ['10.1  ¿La consulta reserva capacidad?',
     'Abierta. Es la única con impacto estructural sobre el desarrollo.', 'Comercial'],
    ['10.4  Material y fechas comprometidas',
     'Abierta. Acotada a identificar las referencias de riesgo.', 'Compras y comercial'],
    ['10.2  Las dos saturaciones',
     'Decidida. Pendiente de validar por dirección y comunicar a planta.', 'Dirección'],
    ['10.3  Qué define «en firme»',
     'Pendiente de concretar. Detalle de integración, no de diseño.', 'Responsable del circuito comercial'],
    ['La consulta no crea nada en el sistema',
     'Decidido. Ni pedido, ni orden, ni apunte.', '—'],
    ['Todo pedido en firme ocupa hueco en la simulación de comercial',
     'Decidido. Mediante órdenes previsionales.', '—'],
    ['Una referencia sin ruta devuelve error, no una fecha estimada',
     'Decidido. Es preferible no responder a responder algo incumplible.', '—'],
    ['La fecha propuesta es la técnica, sin colchón comercial',
     'Decidido. El colchón lo añade comercial con su criterio.', '—'],
    ['La consulta masiva se calcula en bloque, ordenada por fecha solicitada',
     'Decidido. Las fechas son conjuntas, no individuales.', '—'],
    ['Cualquier comercial puede consultar, cuantas veces quiera',
     'Decidido. La consulta no modifica nada.', '—']
  ],
  [3600, 4000, 2000]
));
c.push(spacer(140));
c.push(note('Por dónde empezar', [
  'Solo dos cuestiones bloquean algo: la reserva de capacidad, porque condiciona el diseño, y la validación explícita de las dos saturaciones, porque condiciona cómo se presenta el sistema a planta. Las dos se cierran en una reunión.',
  'El resto puede esperar a tener la aplicación en marcha y datos reales encima de la mesa.'
]));

c.push(spacer(180));
c.push(new H.Paragraph({
  spacing: { before: 200 },
  border: { top: { style: H.BorderStyle.SINGLE, size: 8, color: 'C8A165' } },
  children: [new H.TextRun({ text: 'Documento funcional de referencia · SCOPE · SIKNO · Motor v5', size: 18, color: '5A5F72', italics: true })]
}));

module.exports = c;
