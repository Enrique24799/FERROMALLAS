const L = require("./lib.js");
const {C,FD,FB,FM,W,p,run,code,h1,h2,h3,bullet,tbl,cl,note,sp,buildDoc,Packer,
       Paragraph,TextRun,PageBreak,AlignmentType,BorderStyle} = L;
const fs = require("fs");
const PG = (()=>{ try{return JSON.parse(fs.readFileSync(__dirname+"/pg_tec.json","utf8"));}catch(e){return {};} })();
const pg = k => String(PG[k]||"—");
const K=[]; const add=(...x)=>x.forEach(e=>K.push(e));

/* ══ PORTADA ══ */
add(new Paragraph({spacing:{before:2200,after:0},children:[
  new TextRun({text:"SCOPE",font:FD,size:72,bold:true,color:C.navy}),
  new TextRun({text:"  ·  SIKNO",font:FD,size:72,color:C.gold})]}));
add(new Paragraph({spacing:{after:420},
  border:{bottom:{style:BorderStyle.SINGLE,size:12,color:C.gold,space:14}},
  children:[new TextRun({text:"Motor de planificación",font:FB,size:22,color:C.tx3})]}));
add(new Paragraph({spacing:{after:140},children:[
  new TextRun({text:"Incorporación del CTP",font:FD,size:52,bold:true,color:C.navy})]}));
add(new Paragraph({spacing:{after:600},children:[
  new TextRun({text:"Modificaciones necesarias sobre el motor actual",font:FB,size:24,color:C.tx2})]}));
add(tbl(null,[
  [cl("Objeto",{bold:true,size:17,color:C.tx3}),
   cl("Especificar qué hay que añadir al motor de planificación para que pueda responder consultas de CTP, individuales y masivas, sin afectar al plan de producción.",{size:18})],
  [cl("Destinatario",{bold:true,size:17,color:C.tx3}),
   cl("Equipo de desarrollo del motor y responsable funcional de SCOPE.",{size:18})],
  [cl("Alcance",{bold:true,size:17,color:C.tx3}),
   cl("Lógica de cálculo, contrato del servicio e impacto sobre el modelo de datos. No incluye diseño de interfaz, que va en el prototipo HTML que acompaña a este documento.",{size:18})],
  [cl("Versión",{bold:true,size:17,color:C.tx3}), cl("1.0 · Diciembre de 2026",{size:18})]
],[2300,7300],{noBorders:true}));
add(sp(200));
add(note("Advertencia previa sobre la base de comparación",[
 "Este documento describe las modificaciones tomando como referencia la lógica del motor validada en la especificación v5.",
 "El motor ya está implementado sobre SQL con datos reales, y esa implementación puede haber resuelto por su cuenta parte de lo que aquí se describe, o haberlo resuelto de otra forma. Antes de planificar cualquier desarrollo hay que contrastar cada punto contra el código que está en producción.",
 "Esto afecta especialmente al capítulo 7, que recoge observaciones sobre la lógica de referencia: algunas pueden estar ya corregidas."
],"wa"));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ ÍNDICE ══ */
add(h1(null,"Índice"));
const ix=[
 ["1","Punto de partida: qué hace hoy el motor","t1"],
 ["2","Principio de diseño: el CTP es el mismo motor","t2"],
 ["3","Las modificaciones, una a una","t3"],
 ["","M1  Modo simulación no persistente","m1"],
 ["","M2  Órdenes previsionales","m2"],
 ["","M3  La orden ficticia de consulta","m3"],
 ["","M4  Los dos escenarios","m4"],
 ["","M5  Diferencial de impacto","m5"],
 ["","M6  Reparto del plazo","m6"],
 ["","M7  Validación de ruta inexistente","m7"],
 ["","M8  Modo bloque para la consulta masiva","m8"],
 ["","M9  Separación de vistas comercial y producción","m9"],
 ["4","Contrato del servicio CTP","t4"],
 ["5","Impacto sobre el modelo de datos","t5"],
 ["6","Rendimiento","t6"],
 ["7","Observaciones sobre la lógica de referencia","t7"],
 ["8","Orden de implantación sugerido","t8"],
 ["9","Dudas abiertas que afectan al diseño","t9"]
];
add(tbl(null, ix.map(r=>[
  cl(r[0],{size:18,bold:true,color:C.gold}),
  cl(r[1],{size:19,bold:!!r[0],color:r[0]?C.tx:C.tx2}),
  cl(pg(r[2]),{size:18,color:C.tx3,align:AlignmentType.RIGHT})
]),[600,8100,900],{noBorders:true}));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 1 ══ */
add(h1("1","Punto de partida: qué hace hoy el motor"));
add(p("Para situar las modificaciones hace falta tener presente cómo decide el motor, porque el CTP no cambia esa lógica: la reutiliza."));
add(h2("1.1  Es una regla de despacho, no un optimizador"));
add(p("El motor no busca la mejor solución global. Recorre operaciones pendientes y, cada vez que una sección queda libre, elige la siguiente aplicando una clave de prioridad con seis niveles de desempate, en este orden:"));
add(tbl(["#","Criterio","Efecto"],[
 ["1","Prioridad numérica del nivel de servicio","Lo más crítico primero. S0 por delante de todo."],
 ["2","¿Está ya en curso?","Una operación arrancada no se abandona."],
 ["3","Fecha de entrega del pedido","A igual criticidad, lo que vence antes."],
 ["4","¿Es orden real o previsional?","Lo real por delante de lo calculado."],
 ["5","Fecha estimada de liberación","Lo que está listo antes."],
 ["6","Identificador de orden","Desempate determinista, para que dos ejecuciones iguales den el mismo plan."]
],[500,4100,5000]));
add(sp(120));
add(note("Consecuencia que condiciona todo el diseño del CTP",[
 "La clave de prioridad no mira hacia adelante. Cuando una sección queda libre, el motor elige el mejor candidato de ese momento sin evaluar si esperar un poco daría un plan mejor.",
 "Esto hace el motor rápido y predecible, y es lo que permite usarlo como simulador. Pero también significa que meter una orden nueva puede desplazar a otras de forma no trivial, y que la única manera fiable de saber a quién desplaza es volver a ejecutarlo y comparar."
],"in"));
add(h2("1.2  Ejecuta en dos pasadas"));
add(p("La clasificación de servicio depende del plan, y el plan depende de la clasificación. El motor rompe el círculo así:"));
add(bullet([run("Pasada 1. ",{bold:true}),run("Todas las órdenes entran con el mismo nivel por defecto, salvo las que llevan prioridad manual impuesta. Se ordena por fecha de entrega y se planifica.")]));
add(bullet([run("Clasificación. ",{bold:true}),run("Con las fechas de fin resultantes se calcula el margen de cada pedido frente a su fecha de entrega, y de ahí sale su nivel de servicio.")]));
add(bullet([run("Pasada 2. ",{bold:true}),run("Se vuelve a planificar desde cero, ahora con los niveles ya asignados. El resultado de esta segunda pasada es el plan definitivo.")]));
add(sp(100));
add(p([run("El CTP hereda las dos pasadas tal cual. ",{bold:true}),
       run("Una simulación es, literalmente, una ejecución completa de las dos pasadas con una orden más.")]));
add(h2("1.3  Lo que el motor no contempla"));
add(bullet("Materiales y stock. El motor planifica capacidad: secciones, calendarios, rutas y tiempos. No hay ningún concepto de disponibilidad de materia prima."));
add(bullet("División de un pedido en varias órdenes. Se asume una orden por pedido."));
add(bullet("Franjas horarias de entrega. Se trabaja a nivel de fecha completa."));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 2 ══ */
add(h1("2","Principio de diseño: el CTP es el mismo motor"));
add(p("La decisión estructural de todo este desarrollo es ésta: el CTP no es un algoritmo nuevo que lea las salidas del motor, es el motor ejecutándose en modo simulación."));
add(h2("2.1  Por qué no vale un segundo algoritmo sobre las salidas"));
add(p("La alternativa tentadora sería escribir un cálculo ligero que, leyendo las tablas de salida del último plan, estimase dónde cabría el pedido nuevo. Es más barato, pero no puede dar la respuesta que la pantalla necesita:"));
add(tbl(["Lo que la pantalla pide","¿Puede darlo un cálculo sobre las salidas?"],[
 ["Fecha de fin estimada del pedido consultado",
  cl("Aproximadamente sí. Buscando huecos libres en la carga por sección y día se puede estimar una fecha.",{color:C.wa})],
 ["Qué pedidos concretos se retrasarían si se fuerza",
  cl("No. Desplazar un pedido cambia la cola de las secciones siguientes y provoca reordenaciones en cascada que solo aparecen reejecutando la regla de despacho.",{color:C.ng,bold:true})],
 ["Cuántos días se mueve cada uno y cómo cambia su nivel",
  cl("No. Depende de las fechas de fin del plan completo, no de la carga agregada.",{color:C.ng,bold:true})],
 ["Coherencia con lo que producción verá después",
  cl("No garantizada. Dos lógicas distintas acaban divergiendo.",{color:C.ng,bold:true})]
],[3700,5900]));
add(sp(140));
add(note("Conclusión",[
 "La lista de pedidos comprometidos es el dato que justifica la pantalla, y solo se obtiene ejecutando el motor dos veces y comparando los dos planes.",
 "Por tanto: un único motor, con un modo de ejecución adicional."
],"gold"));
add(h2("2.2  Qué implica ese principio"));
add(bullet("No se duplica lógica de planificación en ninguna parte. Si mañana cambia una regla de despacho, el CTP la hereda sin tocar nada."));
add(bullet("La fecha que da el CTP es la misma que dará producción cuando el pedido entre, salvo por los pedidos que hayan entrado entre medias."));
add(bullet("El coste del CTP es el coste de ejecutar el motor. El capítulo 6 trata cómo acotarlo."));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 3 ══ */
add(h1("3","Las modificaciones, una a una"));
add(p("Nueve modificaciones. Para cada una se indica qué hace el motor hoy, qué hay que añadir y qué consideraciones tiene."));

/* M1 */
add(h2("M1 · Modo simulación no persistente"));
add(tbl(["Hoy","Hay que añadir"],[
 ["Cada ejecución del motor escribe sus seis tablas de salida (plan de operaciones, carga por sección y día, resumen de pedidos, alertas, validaciones y el detalle de operaciones calculadas) y ese resultado es el plan vigente.",
  "Un modo de ejecución que calcule exactamente igual pero no escriba en ninguna tabla de salida. El resultado vive en memoria, o en estructuras temporales con vida limitada, y se devuelve en la respuesta del servicio."]
],[4800,4800]));
add(sp(120));
add(h3("Detalle"));
add(bullet("El modo se activa por parámetro de la ejecución, no por una copia del motor."));
add(bullet([run("La ejecución de simulación recibe un identificador efímero propio, distinto del identificador del plan vigente. Nunca sustituye al plan vigente ni aparece en el histórico de planes.")]));
add(bullet("Toda escritura del motor debe pasar por un único punto que, en modo simulación, no haga nada. Es preferible eso a sembrar condicionales por todo el código."));
add(bullet("Las validaciones y alertas que el motor genere durante la simulación se devuelven en la respuesta, no se insertan en la tabla de alertas de producción."));
add(sp(100));
add(note("Riesgo a vigilar",[
 "El fallo más caro de esta modificación sería una escritura que se escape del modo simulación y contamine el plan vigente. Conviene cubrirlo con una prueba automática que ejecute una simulación y compruebe que ninguna tabla de salida ha cambiado."
],"ng"));

/* M2 */
add(h2("M2 · Órdenes previsionales"));
add(tbl(["Hoy","Hay que añadir"],[
 ["El motor ya contempla un tipo de presencia para órdenes calculadas, distinto de las órdenes reales en curso y en cola, y lo usa como criterio de desempate: lo real va por delante de lo calculado.",
  "La generación automática de una orden previsional por cada pedido de venta en firme que todavía no tenga orden de fabricación asociada, para que ocupe hueco en la simulación de comercial."]
],[4800,4800]));
add(sp(120));
add(h3("Detalle"));
add(bullet("Origen: pedidos de venta en firme sin OF. La condición exacta de «en firme» hay que fijarla contra el estado del pedido en el sistema comercial."));
add(bullet("Cada orden previsional toma la referencia, la cantidad y la fecha de entrega del pedido, y se le asigna la ruta del artículo igual que a cualquier otra orden."));
add(bullet("Se marcan con el tipo de presencia de orden calculada, de modo que la regla de despacho ya las sitúa por detrás de las órdenes reales a igualdad del resto de criterios. Esa parte no hay que programarla: ya está."));
add(bullet("Se generan en cada ejecución a partir del estado actual de la cartera. No se almacenan: en cuanto el pedido recibe su OF real, deja de generarse."));
add(bullet("El recuento de órdenes previsionales incluidas forma parte del sello de la consulta y se muestra en pantalla."));

/* M3 */
add(h2("M3 · La orden ficticia de consulta"));
add(tbl(["Hoy","Hay que añadir"],[
 ["El motor planifica el conjunto de órdenes que recibe como entrada.",
  "La inyección de una orden más, construida a partir de los parámetros de la consulta, marcada con un tipo de presencia propio para poder identificarla en la salida y filtrarla donde haga falta."]
],[4800,4800]));
add(sp(120));
add(h3("Detalle"));
add(tbl(["Campo de la orden ficticia","Valor"],[
 ["Referencia / artículo","El de la consulta."],
 ["Cantidad","La de la consulta."],
 ["Ruta","La ruta del artículo. Si no existe, se aborta la consulta (ver M7)."],
 ["Fecha de entrega del pedido","Depende del escenario. Es el único campo que cambia entre los dos (ver M4)."],
 ["Tipo de presencia","Un valor nuevo, propio de la simulación, que la distinga tanto de las reales como de las previsionales."],
 ["Identificador","Generado para la ejecución y descartado al terminar."],
 ["Prioridad manual","Nunca. Una consulta no puede auto-declararse urgente."]
],[3100,6500]));
add(new Paragraph({children:[new PageBreak()]}));

/* M4 */
add(h2("M4 · Los dos escenarios"));
add(p("Esta es la modificación con más contenido funcional y, a la vez, la más barata de implementar, porque los dos escenarios se diferencian en un solo dato de entrada."));
add(tbl(["","Escenario natural","Escenario forzado"],[
 [cl("Fecha de entrega que se da a la orden ficticia",{bold:true,color:C.tx2}),
  "Una fecha muy posterior a todo el horizonte de planificación.",
  "La fecha que pide el cliente, tal cual."],
 [cl("Prioridad numérica",{bold:true,color:C.tx2}),
  "El valor de peor prioridad posible, por debajo de cualquier nivel de servicio real.",
  "La que le corresponda por la clasificación normal de las dos pasadas."],
 [cl("Efecto sobre la clave de despacho",{bold:true,color:C.tx2}),
  "Pierde todos los desempates. Solo entra donde queda hueco libre.",
  "Compite en igualdad. Puede ganar desempates y desplazar a otros."],
 [cl("Impacto esperable sobre la cartera",{bold:true,color:C.tx2}),
  cl("Ninguno.",{color:C.ok,bold:true}),
  cl("Posible. Hay que medirlo (ver M5).",{color:C.wa})]
],[2600,3500,3500]));
add(sp(140));
add(note("Dos decisiones funcionales importantes",[
 ["La prioridad mínima no se impone a mano sobre la clave de despacho: se consigue dándole a la orden ficticia una prioridad numérica peor que cualquier nivel real. Así no hay que tocar la función que ordena, que es código sensible y compartido con producción."],
 ["El diferencial de impacto se calcula también en el escenario natural, aunque se espere que salga vacío. Una lista vacía calculada es una prueba; una lista omitida por diseño es una suposición. Y si alguna vez no sale vacía, eso es exactamente lo que hay que saber."]
],"gold"));
add(h3("Qué devuelve cada escenario"));
add(bullet("Fecha de fin de la última operación de la orden ficticia."));
add(bullet("Margen frente a la fecha pedida por el cliente, y nivel de servicio resultante."));
add(bullet("El recorrido completo por secciones, con inicio, fin, minutos consumidos y estado de saturación de la sección ese día."));
add(bullet("El reparto del plazo (ver M6)."));
add(bullet("La lista de pedidos comprometidos (ver M5)."));

/* M5 */
add(h2("M5 · Diferencial de impacto"));
add(tbl(["Hoy","Hay que añadir"],[
 ["El motor produce un resumen por pedido con su fecha de fin estimada y su nivel de servicio.",
  "Una comparación entre dos ejecuciones: el plan base, sin la consulta, y el plan simulado, con ella. De ahí sale la lista de pedidos desplazados."]
],[4800,4800]));
add(sp(120));
add(h3("Cómo se calcula"));
add(bullet([run("Plan base. ",{bold:true}),run("Ejecución completa con la cartera actual más las órdenes previsionales, sin la orden ficticia. Es idéntico para todas las consultas que se hagan sobre la misma foto de la cartera, así que se calcula una vez y se reutiliza (ver capítulo 6).")]));
add(bullet([run("Plan simulado. ",{bold:true}),run("La misma ejecución con la orden ficticia añadida.")]));
add(bullet([run("Comparación. ",{bold:true}),run("Se cruzan los dos resúmenes por identificador de pedido de venta y se queda con los pedidos cuya fecha de fin en el plan simulado sea posterior a la del plan base.")]));
add(sp(100));
add(h3("Qué se devuelve de cada pedido desplazado"));
add(tbl(["Dato","Origen"],[
 ["Identificador de pedido y de cliente","Resumen de pedidos del plan base."],
 ["Referencia","Resumen de pedidos."],
 ["Fecha de fin actual","Plan base."],
 ["Fecha de fin tras la simulación","Plan simulado."],
 ["Días de desplazamiento","Diferencia entre ambas."],
 ["Nivel de servicio antes y después","Clasificación de cada plan."],
 [cl("Indicador de paso a incumplimiento",{bold:true}),
  cl("Verdadero cuando el pedido pasa a nivel de margen negativo por efecto de la simulación. Es el dato que la pantalla destaca en rojo.",{bold:true})]
],[3400,6200]));
add(sp(120));
add(note("Precisión necesaria",[
 "Hay que distinguir un pedido que se retrasa pero sigue cumpliendo, de uno que pasa a incumplir. El primero es ruido; el segundo es una decisión de negocio. Devolver solo «se retrasa N días» no basta: hace falta el nivel de servicio antes y después."
],"in"));
add(new Paragraph({children:[new PageBreak()]}));

/* M6 */
add(h2("M6 · Reparto del plazo"));
add(tbl(["Hoy","Hay que añadir"],[
 ["El plan de operaciones da, por cada operación, el inicio, el fin y los minutos de proceso consumidos.",
  "La descomposición del plazo total de la orden ficticia en tres tramos: proceso efectivo, espera en cola y plazo de subcontrata."]
],[4800,4800]));
add(sp(120));
add(h3("Cómo se calcula"));
add(tbl(["Tramo","Cálculo"],[
 ["Proceso efectivo","Suma de los minutos de proceso de todas las operaciones de la orden ficticia."],
 ["Subcontrata y transporte","Suma de los plazos de las operaciones externalizadas, según el buffer definido en el maestro de subcontratas."],
 ["Espera en cola","Plazo total, menos proceso efectivo, menos plazo de subcontrata."],
 ["Plazo total","Desde el inicio de la primera operación hasta el fin de la última."]
],[2600,7000]));
add(sp(140));
add(note("Decisión pendiente de cerrar: en qué unidad se mide la cola",[
 "Si el plazo total se mide en tiempo natural, las noches y los fines de semana caen dentro del tramo de cola y lo inflan. La barra diría que el pedido «espera» cuando en realidad la fábrica está cerrada.",
 "La recomendación es medir el plazo total en minutos de calendario laboral de las secciones implicadas, de modo que el tramo de cola represente solo espera real por sección ocupada. Así la barra dice lo que la pantalla promete que dice.",
 "La alternativa, medirlo en tiempo natural, es más sencilla pero obliga a un cuarto tramo de «fábrica cerrada» para no mentir."
],"wa"));

/* M7 */
add(h2("M7 · Validación de ruta inexistente"));
add(tbl(["Hoy","Hay que añadir"],[
 ["El motor recoge incidencias de datos en una tabla de validaciones, pensada para revisión posterior.",
  "Una validación previa y bloqueante: si el artículo consultado no tiene ruta de operaciones definida, la consulta no se ejecuta y se devuelve un error explícito con el motivo."]
],[4800,4800]));
add(sp(120));
add(bullet("El error debe identificar la referencia concreta y decir qué falta, no un mensaje genérico."));
add(bullet("En consulta masiva el error es por línea: las demás líneas se calculan con normalidad (ver M8)."));
add(bullet("Conviene aprovechar la misma validación previa para otras causas que impidan calcular: ruta sin operaciones, operación que apunta a una sección inexistente, o artículo sin velocidad de proceso definida."));

/* M8 */
add(h2("M8 · Modo bloque para la consulta masiva"));
add(tbl(["Hoy","Hay que añadir"],[
 ["No existe. El motor planifica la cartera completa, pero no hay un concepto de «grupo de órdenes que se consultan juntas».",
  "La posibilidad de inyectar N órdenes ficticias en la misma ejecución, de forma que compitan entre ellas y contra la cartera, y devolver una fecha por línea."]
],[4800,4800]));
add(sp(120));
add(h3("Detalle"));
add(bullet([run("Orden dentro del bloque: ",{bold:true}),run("por fecha solicitada por el cliente, de más temprana a más tardía. Es la misma lógica de desempate que ya usa el motor, así que no introduce un criterio nuevo.")]));
add(bullet([run("Escenario natural del bloque: ",{bold:true}),run("todas las líneas con prioridad mínima y fecha muy posterior al horizonte. Entre ellas se ordenan por la fecha solicitada original.")]));
add(bullet([run("Escenario forzado del bloque: ",{bold:true}),run("cada línea con su fecha solicitada real.")]));
add(bullet([run("Líneas inválidas: ",{bold:true}),run("se excluyen del cálculo y se devuelven con su error. No abortan el bloque.")]));
add(bullet([run("Diferencial de impacto: ",{bold:true}),run("se calcula para el bloque completo, no línea a línea. La pregunta que responde es «si acepto toda esta oferta, a quién desplazo».")]));
add(sp(100));
add(note("Lo que hay que dejar explícito en la respuesta",[
 "Las fechas del bloque son conjuntas: se sostienen si se cierran todas las líneas. Un cierre parcial libera capacidad y las fechas restantes dejan de ser válidas.",
 "La respuesta del servicio debe llevar ese carácter conjunto como un campo, no solo como un texto en pantalla, para que cualquier consumidor del servicio lo trate correctamente."
],"wa"));

/* M9 */
add(h2("M9 · Separación de vistas comercial y producción"));
add(tbl(["Hoy","Hay que añadir"],[
 ["La carga por sección y día se calcula sobre todas las órdenes del plan.",
  "Dos lecturas de esa misma carga: la de producción, que excluye las órdenes previsionales, y la de comercial, que las incluye."]
],[4800,4800]));
add(sp(120));
add(bullet("No son dos cálculos: es un filtro sobre el mismo resultado, por tipo de presencia de la orden que genera cada segmento de carga."));
add(bullet("La orden ficticia de consulta se excluye siempre de ambas vistas de producción, y solo aparece dentro del resultado de la consulta."));
add(bullet("Cualquier pantalla que muestre carga debe declarar qué vista está usando. El sello del CTP ya lo hace indicando cuántas órdenes previsionales incluye."));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 4 ══ */
add(h1("4","Contrato del servicio CTP"));
add(h2("4.1  Entrada"));
add(tbl(["Campo","Tipo","Obligatorio","Observaciones"],[
 ["lineas","Lista","Sí","Una o varias. Una sola línea es la consulta individual."],
 ["lineas[].articulo_id","Texto","Sí","Referencia del artículo."],
 ["lineas[].cantidad","Número","Sí","Unidades."],
 ["lineas[].fecha_requerida","Fecha","Sí","La que pide el cliente."],
 ["escenarios","Lista","No","Por defecto, los dos. Permite pedir solo uno si interesa ahorrar una ejecución."],
 ["incluir_impacto","Booleano","No","Por defecto verdadero. Permite desactivar el diferencial cuando solo se quiere la fecha."]
],[2500,1100,1400,4600]));
add(h2("4.2  Salida"));
add(tbl(["Campo","Observaciones"],[
 ["sello.plan_base_id","Identificador del plan base sobre el que se ha simulado."],
 ["sello.fecha_hora_cartera","Momento de la foto de la cartera."],
 ["sello.ordenes_previsionales","Cuántas se han incluido."],
 ["resultados[]","Una entrada por línea de la consulta."],
 ["resultados[].error","Presente solo si la línea no ha podido calcularse. Con código y motivo."],
 ["resultados[].escenarios.natural","Bloque de resultado del escenario natural."],
 ["resultados[].escenarios.forzado","Bloque de resultado del escenario forzado."],
 ["…fecha_propuesta","Fin de la última operación."],
 ["…margen_dias","Frente a la fecha requerida. Negativo si no llega."],
 ["…nivel_servicio","Nivel resultante, que la pantalla traduce a semáforo."],
 ["…recorrido[]","Una entrada por operación: sección, inicio, fin, minutos, estado de saturación de la sección ese día."],
 ["…reparto_plazo","Proceso, cola y subcontrata."],
 ["…impacto[]","Pedidos desplazados, con fecha antes y después, días y nivel antes y después."],
 ["…impacto_resumen","Número de afectados y número de los que pasan a incumplir."],
 ["fechas_conjuntas","Verdadero cuando la consulta tiene más de una línea."]
],[3000,6600]));
add(sp(140));
add(note("Sobre la persistencia de la respuesta",[
 "La respuesta no se guarda como plan. Sí conviene guardar un registro de la consulta (quién, cuándo, qué se preguntó y qué se respondió), por dos motivos: poder reconstruir después por qué se prometió una fecha, y tener datos para decidir la duda abierta sobre si las consultas deberían reservar capacidad."
],"in"));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 5 ══ */
add(h1("5","Impacto sobre el modelo de datos"));
add(p("El CTP añade poco al modelo. Lo que añade es esto:"));
add(tbl(["Elemento","Cambio","Comentario"],[
 ["Tipo de presencia de orden",cl("Nuevo valor",{color:C.ok,bold:true}),"Uno para la orden ficticia de consulta, que la distinga de las reales y de las previsionales."],
 ["Tablas de salida del motor",cl("Sin cambios",{color:C.tx2}),"El modo simulación no escribe en ellas."],
 ["Tabla de consultas CTP",cl("Nueva, opcional",{color:C.wa,bold:true}),"Registro de auditoría de consultas. Recomendada, no imprescindible para que la pantalla funcione."],
 ["Caché del plan base",cl("Nueva estructura",{color:C.wa,bold:true}),"Resultado del plan base por foto de cartera, para no recalcularlo en cada consulta. Ver capítulo 6."],
 ["Maestro de artículos",cl("Sin cambios",{color:C.tx2}),"Pero la calidad de las rutas pasa a ser crítica: una ruta mal dada de alta deja de ser un problema interno y pasa a producir una fecha que se promete a un cliente."]
],[2500,2000,5100]));
add(sp(140));
add(note("Consecuencia indirecta que conviene anticipar",[
 "Hasta ahora, un artículo sin ruta o con tiempos mal mantenidos generaba una incidencia en la tabla de validaciones que alguien revisaba cuando podía.",
 "Con el CTP en marcha, ese mismo dato mal mantenido se convierte en un error delante de un comercial que tiene un cliente al teléfono. Merece la pena revisar la cobertura y la calidad del maestro de rutas antes de abrir la pantalla a todo el equipo comercial."
],"wa"));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 6 ══ */
add(h1("6","Rendimiento"));
add(p("Una consulta de CTP cuesta ejecuciones completas del motor. Sin precauciones, una consulta con los dos escenarios y su diferencial costaría tres ejecuciones: base, natural y forzada."));
add(h2("6.1  Reutilizar el plan base"));
add(p("El plan base no depende de la consulta: depende solo de la foto de la cartera. Todas las consultas que se hagan entre dos cambios de cartera comparten exactamente el mismo plan base."));
add(bullet("Calcularlo una vez por foto de cartera y guardarlo. El coste por consulta baja de tres ejecuciones a dos."));
add(bullet("Invalidarlo cuando entre un pedido nuevo, se lance una OF, se cierre un parte de producción o cambie un maestro que afecte al plan."));
add(bullet("El identificador de ese plan base es el que aparece en el sello de la consulta, lo que hace el sello útil también para depurar: dos consultas con el mismo sello tienen que dar el mismo resultado."));
add(h2("6.2  Acotar el horizonte"));
add(p("La simulación no necesita planificar un año si la consulta pregunta por tres semanas. Acotar el horizonte de simulación a un margen razonable sobre la fecha requerida reduce el volumen de operaciones a despachar. Hay que elegir el margen con cuidado: demasiado corto y la fecha propuesta queda artificialmente al final del horizonte."));
add(h2("6.3  Acotar la comparación, no la ejecución"));
add(p("El diferencial de impacto puede restringirse a los pedidos que comparten al menos una sección con la ruta del artículo consultado: un pedido que no pasa por ninguna sección en común no puede verse desplazado. Esto reduce el cruce de resúmenes, no la ejecución del motor, que sigue teniendo que ser completa."));
add(h2("6.4  Consulta masiva"));
add(p("Una consulta de N líneas sigue costando dos ejecuciones, no 2N, porque todas las líneas van en la misma simulación. Esto es una ventaja de rendimiento además de una exigencia funcional."));
add(sp(140));
add(note("Qué medir antes de abrir la pantalla",[
 "El tiempo de una ejecución completa del motor con la cartera real, que es el que marca el techo de todo lo demás.",
 "Si una consulta tarda más de unos pocos segundos, la pantalla necesitará un indicador de progreso real y habrá que plantearse limitar quién puede lanzar consultas masivas grandes."
],"in"));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 7 ══ */
add(h1("7","Observaciones sobre la lógica de referencia"));
add(note("Leer esto antes que la tabla",[
 "Lo que sigue son observaciones hechas sobre la lógica de la especificación v5, no sobre el código SQL que está hoy en producción.",
 "Es muy posible que parte de esto ya esté corregido, o resuelto de otra manera. No son incidencias abiertas: son puntos a contrastar. Se incluyen porque varios de ellos afectan directamente a lo que la pantalla de CTP muestra."
],"wa"));
add(sp(140));
add(tbl(["#","Observación","Por qué afecta al CTP"],[
 ["1","El indicador de carga crítica no encajada compara la demanda crítica contra la carga total planificada, en lugar de contra la carga crítica planificada. Cuando una sección está llena de trabajo no crítico, el indicador devuelve cero aunque haya demanda crítica sin cubrir.",
     "El CTP muestra el estado de saturación de cada sección. Si ese estado se apoya en este indicador, puede pintar como correcta una sección que tiene trabajo urgente sin sitio."],
 ["2","El indicador de sección activa no filtra ni secciones ni operaciones de ruta en la planificación: se lee pero no se aplica.",
     "Una sección dada de baja seguiría recibiendo carga en la simulación, y el CTP daría una fecha que pasa por una sección que ya no existe."],
 ["3","La pantalla de rutas muestra un tiempo estándar por operación, pero el motor planifica con la velocidad de proceso. Son dos campos distintos.",
     "Si comercial contrasta la fecha del CTP con lo que ve en la pantalla de rutas, las cuentas no cuadrarán."],
 ["4","Los minutos disponibles declarados en el calendario de secciones se leen pero no intervienen en ningún cálculo; la capacidad sale de las ventanas abiertas.",
     "Afecta a cómo se interpreta la capacidad mostrada junto a la saturación en el recorrido por secciones."],
 ["5","Las prioridades manuales llevan una fecha de caducidad que no se aplica: una prioridad impuesta no expira sola.",
     "Una prioridad manual caducada seguiría desplazando pedidos en la simulación, y el CTP daría fechas peores de lo real."],
 ["6","Un pedido que ya ha incumplido su fecha tiene más prioridad que uno que todavía se puede salvar. Es coherente si el objetivo es minimizar el retraso acumulado, pero contraproducente si el objetivo es maximizar el porcentaje de pedidos servidos a tiempo.",
     "El CTP da fechas según esa regla. Si el indicador de negocio es el porcentaje de cumplimiento, conviene decidirlo explícitamente, porque afecta a todas las fechas que se prometan."]
],[400,5200,4000]));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 8 ══ */
add(h1("8","Orden de implantación sugerido"));
add(p("Las modificaciones no son independientes. Este orden permite tener algo utilizable antes de haberlo hecho todo."));
add(tbl(["Fase","Contenido","Qué se consigue al terminarla"],[
 [cl("1",{bold:true,color:C.gold}),"M1 (modo simulación) y M3 (orden ficticia).",
  "Se puede pedir una fecha para un artículo y una cantidad, con la cartera actual. Sin escenarios y sin impacto, pero ya es una fecha calculada con el motor real."],
 [cl("2",{bold:true,color:C.gold}),"M2 (órdenes previsionales) y M7 (validación de ruta).",
  "La fecha pasa a ser creíble, porque cuenta el compromiso que todavía no tiene OF, y deja de inventarse plazos para artículos sin ruta."],
 [cl("3",{bold:true,color:C.gold}),"M4 (dos escenarios) y M5 (diferencial de impacto).",
  "La pantalla ya hace lo que justifica su existencia: dos fechas y el precio de forzar."],
 [cl("4",{bold:true,color:C.gold}),"M6 (reparto del plazo) y M9 (separación de vistas).",
  "La pantalla pasa de dar una fecha a explicarla, que es lo que la hace útil para negociar."],
 [cl("5",{bold:true,color:C.gold}),"M8 (consulta masiva) y la caché del plan base.",
  "Se cubre el caso de la oferta con varias líneas y el rendimiento deja de ser un problema."]
],[700,3500,5400]));
add(sp(140));
add(note("Dependencia que conviene no saltarse",[
 "La fase 2 debería ir antes que la 3. Dar dos escenarios y una lista de pedidos afectados calculada sobre una cartera incompleta, sin las órdenes previsionales, produciría listas de impacto demasiado optimistas. Es mejor una fecha sola y correcta que dos fechas y un impacto que subestima."
],"ng"));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 9 ══ */
add(h1("9","Dudas abiertas que afectan al diseño"));
add(tbl(["#","Duda","Estado","Qué cambiaría en el desarrollo"],[
 ["1","¿Debe una consulta reservar capacidad durante un tiempo?",
   cl("Pendiente de negocio",{color:C.wa,bold:true}),
   "Si la respuesta fuera que sí, haría falta persistir las reservas, darles caducidad, incluirlas en el cálculo como un tipo de presencia más y gestionar su liberación. Es la única duda abierta con impacto estructural."],
 ["2","¿En qué unidad se mide el tramo de espera en cola?",
   cl("Recomendación hecha",{color:C.in,bold:true}),
   "Minutos de calendario laboral, para que el tramo no incluya noches ni fines de semana. Decisión de M6."],
 ["3","¿Qué estado exacto define un pedido «en firme»?",
   cl("Pendiente de concretar",{color:C.wa,bold:true}),
   "Determina qué pedidos generan orden previsional. Es un detalle de integración, no de diseño."],
 ["4","¿Se mantiene la asunción de una sola OF por pedido?",
   cl("Asumido",{color:C.ok,bold:true}),
   "Si se admitiera división, la orden ficticia pasaría a ser un conjunto de órdenes y el reparto del plazo tendría que agregarse."],
 ["5","¿Hay que limitar quién puede lanzar consultas masivas?",
   cl("Abierta",{color:C.tx2}),
   "Solo si el tiempo de ejecución lo exige. Depende de lo que salga de las mediciones del capítulo 6."]
],[400,3000,1700,4500]));
add(sp(300));
add(new Paragraph({
  border:{top:{style:BorderStyle.SINGLE,size:6,color:C.gold,space:10}},
  spacing:{before:200},
  children:[new TextRun({text:"SCOPE · SIKNO — Incorporación del CTP al motor · v1.0",font:FB,size:16,color:C.tx3})]}));

const doc = buildDoc({title:"SCOPE · SIKNO — Incorporación del CTP al motor",
  subtitle:"Modificaciones necesarias sobre el motor de planificación",
  runHead:"SCOPE · SIKNO — Incorporación del CTP", runHeadR:"Especificación técnica", children:K});
Packer.toBuffer(doc).then(b=>{fs.writeFileSync(process.argv[2],b);console.log("OK",b.length);});
