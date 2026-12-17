const L = require("./lib.js");
const {C,FD,FB,W,p,run,code,h1,h2,h3,bullet,tbl,cl,note,sp,buildDoc,Packer,
       Paragraph,TextRun,PageBreak,AlignmentType,BorderStyle,WidthType,
       Table,TableRow,TableCell,ShadingType,noBorders} = L;
const fs = require("fs");
const PG = (()=>{ try{return JSON.parse(fs.readFileSync(__dirname+"/pg_func.json","utf8"));}catch(e){return {};} })();
const pg = k => String(PG[k]||"—");
const K = [];
const add = (...x)=>x.forEach(e=>K.push(e));

/* ══ PORTADA ══ */
add(new Paragraph({spacing:{before:2200,after:0},children:[
  new TextRun({text:"SCOPE",font:FD,size:72,bold:true,color:C.navy}),
  new TextRun({text:"  ·  SIKNO",font:FD,size:72,color:C.gold})]}));
add(new Paragraph({spacing:{after:420},
  border:{bottom:{style:BorderStyle.SINGLE,size:12,color:C.gold,space:14}},
  children:[new TextRun({text:"Planificación de producción",font:FB,size:22,color:C.tx3})]}));
add(new Paragraph({spacing:{after:140},children:[
  new TextRun({text:"Consulta CTP",font:FD,size:52,bold:true,color:C.navy})]}));
add(new Paragraph({spacing:{after:600},children:[
  new TextRun({text:"Capable To Promise · Guía funcional para el equipo comercial",
               font:FB,size:24,color:C.tx2})]}));
add(tbl(null,[
  [cl("Para qué sirve este documento",{bold:true,size:17,color:C.tx3}),
   cl("Entender, sin tecnicismos, qué pregunta responde la pantalla de CTP, cómo se lee cada bloque y qué decisiones de negocio están detrás de cada cifra.",{size:18})],
  [cl("A quién va dirigido",{bold:true,size:17,color:C.tx3}),
   cl("Equipo comercial, dirección comercial y planificación. No requiere conocimiento técnico.",{size:18})],
  [cl("Qué NO contiene",{bold:true,size:17,color:C.tx3}),
   cl("Las modificaciones que hay que hacer sobre el motor de cálculo. Eso va en el documento técnico que acompaña a éste.",{size:18})],
  [cl("Versión",{bold:true,size:17,color:C.tx3}), cl("1.0 · Diciembre de 2026",{size:18})]
],[2600,7000],{noBorders:true}));
add(new Paragraph({spacing:{before:900},children:[
  new TextRun({text:"Documento interno SIKNO · Grupo GICL",font:FB,size:16,color:C.tx3})]}));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ ÍNDICE ══ */
add(h1(null,"Índice"));
const ix = [
  ["1","Qué es el CTP y qué no es","f1"],
  ["2","La idea clave: dos fechas, no una","f2"],
  ["3","Cómo se lee la pantalla, bloque a bloque","f3"],
  ["","3.1  El sello de la consulta","f31"],
  ["","3.2  Los parámetros","f32"],
  ["","3.3  Las dos tarjetas de fecha","f33"],
  ["","3.4  La escala de cumplimiento","f34"],
  ["","3.5  Dónde se va el plazo","f35"],
  ["","3.6  El recorrido por secciones","f36"],
  ["","3.7  Los pedidos comprometidos","f37"],
  ["","3.8  La planificación ya lanzada","f38"],
  ["4","La consulta masiva: fechas conjuntas","f4"],
  ["5","Qué ve comercial y qué ve producción","f5"],
  ["6","Catálogo de indicadores de la pantalla","f6"],
  ["7","Las reglas de negocio que hay detrás","f7"],
  ["8","Preguntas frecuentes","f8"],
  ["9","Dudas pendientes de validar con negocio","f9"]
];
add(tbl(null, ix.map(r=>[
  cl(r[0],{size:18,bold:true,color:C.gold}),
  cl(r[1],{size:19,bold:!r[0]?false:true,color:r[0]?C.tx:C.tx2}),
  cl(pg(r[2]),{size:18,color:C.tx3,align:AlignmentType.RIGHT})
]),[600,8100,900],{noBorders:true}));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 1 ══ */
add(h1("1","Qué es el CTP y qué no es"));
add(p("CTP son las siglas de Capable To Promise: lo que la fábrica es capaz de prometer. La pantalla responde a una sola pregunta, y conviene tenerla muy presente porque todo lo demás se deriva de ella:"));
add(note("La pregunta",[ "Si hoy entrara este pedido, con esta referencia y esta cantidad, ¿qué fecha de entrega podríamos dar sin mentir, dada la carga que la fábrica ya tiene encima?" ],"gold"));
add(sp(160));
add(p([run("La respuesta no es una opinión ni un plazo estándar de catálogo. Sale de simular el pedido dentro del mismo motor que planifica la producción real, con el mismo calendario, las mismas capacidades por sección, las mismas rutas y los mismos pedidos que ya están comprometidos. Por eso la fecha es creíble: "),
        run("es la fecha que producción dará cuando el pedido entre de verdad.",{bold:true})]));

add(h2("Qué no hace"));
add(bullet([run("No reserva capacidad.",{bold:true}), run(" Consultar no aparta sitio para nadie. Si dos comerciales consultan la misma semana a la misma hora, los dos reciben la misma fecha, y el hueco se lo quedará el pedido que primero se cierre.")]));
add(bullet([run("No crea nada en el sistema.",{bold:true}), run(" Ni pedido, ni orden de fabricación, ni apunte. Se puede consultar cuantas veces haga falta sin ensuciar nada.")]));
add(bullet([run("No altera la planificación de producción.",{bold:true}), run(" La simulación ocurre en un espacio aparte y se destruye al terminar. Lo que ve el jefe de planta no cambia porque un comercial haya consultado.")]));
add(bullet([run("No añade colchón comercial.",{bold:true}), run(" La fecha que se propone es la fecha técnica alcanzable. El margen de seguridad frente al cliente lo pone comercial encima, con su criterio.")]));

add(h2("Los tres estados de un pedido, y cuánto ocupa cada uno"));
add(p("Esto es lo que más confusión genera, así que conviene fijarlo. Un pedido pasa por tres estados y en cada uno pesa de forma distinta sobre la fábrica:"));
add(tbl(["Estado","Qué es","¿Ocupa hueco en el cálculo?","¿Lo ve producción?"],[
  ["Consulta CTP","Una pregunta de comercial. No existe en el sistema.",
   cl("No. Se simula y desaparece.",{color:C.ng,bold:true}), cl("No",{color:C.ng})],
  ["Pedido en firme sin OF","El cliente ha aceptado, pero todavía no se ha lanzado la orden de fabricación.",
   cl("Sí, mediante una orden previsional.",{color:C.ok,bold:true}), cl("Todavía no",{color:C.wa})],
  ["OF lanzada","La orden de fabricación existe y está en el plan.",
   cl("Sí, es carga real.",{color:C.ok,bold:true}), cl("Sí",{color:C.ok})]
],[1900,3500,2300,1900]));
add(sp(140));
add(note("Por qué importa la fila del medio",[
 "Entre que un cliente acepta y se lanza la orden de fabricación pasan unos días. Durante esos días el pedido no está en el plan de producción, pero el trabajo existe y va a consumir máquinas y personas.",
 "Si el CTP no lo tuviera en cuenta, daría fechas optimistas de forma sistemática: estaría prometiendo huecos que en realidad ya tienen dueño. Por eso el motor genera una orden previsional por cada pedido en firme sin OF y la mete en la simulación."
],"in"));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 2 ══ */
add(h1("2","La idea clave: dos fechas, no una"));
add(p("Una sola fecha obliga a elegir entre dos cosas que no se pueden tener a la vez: ser prudente con la cartera que ya está comprometida, o dar la mejor fecha posible al cliente que tenemos delante. La pantalla no elige: enseña las dos y deja la decisión donde tiene que estar, que es en comercial."));

add(tbl(["","Fecha natural","Fecha forzada"],[
  [cl("Qué hace el motor",{bold:true,color:C.tx2}),
   "El pedido entra con la prioridad más baja. Se coloca en los huecos que quedan libres, detrás de todo lo que ya está comprometido.",
   "El pedido entra con la fecha que pide el cliente. Compite en igualdad con el resto de la cartera y puede adelantarse a pedidos menos urgentes."],
  [cl("Qué garantiza",{bold:true,color:C.tx2}),
   cl("Que nadie se mueve. Ningún pedido ya comprometido se retrasa.",{color:C.ok}),
   cl("Que se da la mejor fecha técnicamente alcanzable para este cliente.",{color:C.in})],
  [cl("Qué cuesta",{bold:true,color:C.tx2}),
   "Suele ser la fecha más tardía. A veces, demasiado tardía para el cliente.",
   cl("Puede retrasar otros pedidos. La pantalla dice exactamente cuáles y cuánto.",{color:C.wa})],
  [cl("Cuándo usarla",{bold:true,color:C.tx2}),
   "Por defecto. Es la respuesta honesta a «¿para cuándo lo tenéis?».",
   "Cuando la natural no llega y hace falta saber si merece la pena pelearlo, y a costa de quién."]
],[1700,3950,3950]));

add(sp(160));
add(note("Por qué no se llaman «al final de la cola» y «prioritario»",[
 "Porque «al final de la cola» promete algo que el motor no puede garantizar siempre, y «prioritario» suena a decisión ya tomada.",
 "«Natural» y «forzada» describen lo que realmente ocurre: una deja la cartera como está, la otra la empuja. Y las dos enseñan su lista de pedidos afectados, incluso cuando está vacía. Una lista vacía delante de los ojos convence más que una promesa teórica."
],"gold"));

add(h2("Lo que casi siempre se descubre al comparar"));
add(p("Al poner las dos fechas una al lado de la otra aparece el dato que de verdad sirve para negociar: la diferencia entre ambas casi nunca es trabajo, es espera. El pedido no tarda más porque la pieza sea más difícil, sino porque hay cola delante. Eso cambia la conversación con el cliente, y cambia la conversación interna sobre si merece la pena saltarse la cola."));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 3 ══ */
add(h1("3","Cómo se lee la pantalla, bloque a bloque"));
add(p("La pantalla tiene dos pestañas: consulta individual, para una referencia, y consulta masiva, para varias a la vez. Este capítulo recorre la individual de arriba abajo. La masiva se explica en el capítulo 4."));

add(h2("3.1  El sello de la consulta"));
add(p("En la franja azul oscura, justo debajo del menú, aparecen tres datos que no son decorativos:"));
add(tbl(["Qué dice","Qué significa"],[
  ["Cartera base: SCOPE_AAAAMMDD_HHMM","El identificador de la foto de la fábrica sobre la que se ha calculado. Si dos consultas llevan el mismo identificador, son comparables entre sí. Si llevan distinto, no."],
  ["Calculado sobre la situación a DD/MM · HH:MM","El momento exacto de esa foto. Todo lo que haya entrado después no está contado."],
  ["Incluye N órdenes previsionales","Cuántos pedidos en firme todavía sin orden de fabricación se han metido en el cálculo. Es la medida de cuánto compromiso hay ya adquirido que producción aún no ve."]
],[3200,6400]));
add(sp(120));
add(note("La regla de oro de la caducidad",[
 "La fecha vale para la cartera de ese momento. En cuanto entra otro pedido, la respuesta puede cambiar.",
 "No hay un plazo de validez oficial: lo razonable es reconsultar antes de confirmar nada al cliente, sobre todo si han pasado días desde la primera consulta."
],"wa"));

add(h2("3.2  Los parámetros"));
add(p("Tres campos y un botón. Referencia, cantidad y fecha que pide el cliente. Debajo, el motor confirma lo que ha entendido: la familia del artículo, la ruta de fabricación que le corresponde, cuántas operaciones tiene y cuántas de ellas van a subcontrata."));
add(p([run("Si la referencia no tiene ruta definida, el motor no inventa un plazo: devuelve un error explícito. ",{bold:true}),
        run("Es preferible una respuesta que diga «no puedo calcular esto» a una fecha que nadie puede cumplir. Lo que hay que hacer entonces es dar de alta la ruta en el maestro de artículos.")]));

add(h2("3.3  Las dos tarjetas de fecha"));
add(p("El bloque central. Cada tarjeta lleva siempre los mismos cuatro datos, en el mismo sitio:"));
add(bullet([run("La fecha propuesta,",{bold:true}), run(" en grande. Es la fecha en la que la última operación del pedido termina.")]));
add(bullet([run("El semáforo",{bold:true}), run(" (En plazo / Ajustado / Inviable). Ver 3.4.")]));
add(bullet([run("El margen",{bold:true}), run(" respecto a la fecha que pide el cliente. En positivo si llegamos antes, en negativo si llegamos tarde.")]));
add(bullet([run("El impacto:",{bold:true}), run(" cuántos pedidos ya comprometidos se verían retrasados, y cuántos de ellos pasarían a incumplir su compromiso. Si no hay ninguno, lo dice así de claro: cero pedidos afectados.")]));
add(sp(100));
add(p("Al hacer clic en una tarjeta, todo lo que viene debajo (reparto del plazo, recorrido por secciones, pedidos comprometidos) se recalcula para ese escenario. Es la forma de comparar los dos caminos sin perder el hilo."));

add(h2("3.4  La escala de cumplimiento"));
add(p("El semáforo no se inventa umbrales nuevos. Usa exactamente los mismos niveles de servicio con los que SCOPE clasifica toda la cartera, para que el color que ve comercial en el CTP sea el mismo que verá planificación cuando el pedido entre de verdad:"));
add(tbl(["En la pantalla","Nivel interno","Margen sobre la fecha del cliente","Qué quiere decir"],[
  [cl("En plazo",{bold:true,color:C.ok,bg:C.okBg}),"S4 · S5","Más de 48 horas","Hay holgura. Se puede comprometer con tranquilidad."],
  [cl("Ajustado",{bold:true,color:C.wa,bg:C.waBg}),"S2 · S3","Entre 0 y 48 horas","Llega, pero sin margen. Cualquier incidencia en planta se come la holgura."],
  [cl("Inviable",{bold:true,color:C.ng,bg:C.ngBg}),"S1","Margen negativo","No llega a la fecha pedida. Hay que renegociar la fecha o forzar."]
],[1700,1500,2500,3900]));
add(sp(120));
add(p([run("Nota: ",{bold:true}), run("existe un nivel S0, reservado a los pedidos con prioridad manual impuesta por dirección. El CTP nunca asigna S0: una consulta no puede auto-declararse urgente.")],{size:18,color:C.tx2}));

add(h2("3.5  Dónde se va el plazo"));
add(p("Una barra de tres tramos que descompone el plazo total en lo que realmente lo compone:"));
add(tbl(["Tramo","Qué es","¿Se puede reducir?"],[
  [cl("Proceso efectivo",{bold:true}),"Las horas en que alguien o algo está trabajando sobre el pedido.",cl("No. Es el tiempo que cuesta hacerlo.",{color:C.ng})],
  [cl("Espera en cola",{bold:true}),"El tiempo que el pedido pasa parado esperando a que se libere una sección ocupada por otros trabajos.",cl("Sí. Es justo lo que recorta la fecha forzada.",{color:C.ok})],
  [cl("Subcontrata y transporte",{bold:true}),"El plazo pactado con el proveedor externo, ida y vuelta incluidas.",cl("No desde aquí. Depende del proveedor.",{color:C.ng})]
],[2300,4700,2600]));
add(sp(140));
add(note("Para qué sirve de verdad este bloque",[
 "Es la herramienta de negociación. Cuando un cliente pregunta por qué tardamos tres semanas, la respuesta «de esas tres semanas, día y medio es fabricar y el resto es cola» es una conversación distinta de «pues es lo que hay».",
 "También sirve hacia dentro: si el tramo de cola es enorme en el escenario natural, eso no es un problema de este pedido, es un síntoma de que la sección va saturada."
],"gold"));

add(h2("3.6  El recorrido por secciones"));
add(p("La tabla que detalla el camino del pedido por la fábrica: una línea por operación, con la sección asignada, la fecha y hora de inicio, la de fin, las horas que consume y, lo más importante, el estado de saturación de esa sección el día concreto en que cae la operación."));
add(tbl(["Estado de la sección","Qué significa para esta fecha"],[
  [cl("OK",{bold:true,color:C.ok,bg:C.okBg}),"Ese día la sección tiene capacidad de sobra. La fecha es robusta por este lado."],
  [cl("Saturado",{bold:true,color:C.wa,bg:C.waBg}),"Ese día la sección va al límite. Si entra algo urgente, esta operación se mueve."],
  [cl("Cuello",{bold:true,color:C.ng,bg:C.ngBg}),"Ese día la sección tiene más trabajo pedido que horas disponibles. Es el punto que manda sobre toda la fecha: si se quiere adelantar el pedido, hay que atacar aquí."]
],[2200,7400]));
add(sp(120));
add(p("Las operaciones que van a subcontrata aparecen con la marca «ext.» en lugar de una hora concreta, porque el proveedor no trabaja con nuestro calendario: lo que se conoce es el plazo pactado, no el horario."));

add(h2("3.7  Los pedidos comprometidos"));
add(p("Este bloque es el precio de forzar. Aparece cuando se selecciona la fecha forzada y lista, uno por uno, los pedidos que se retrasarían si este pedido entrara con esa prioridad."));
add(p("De cada uno se dice: el pedido, el cliente, la referencia, la fecha de fin que tiene hoy, la fecha que tendría después, cuántos días se mueve y, sobre todo, cómo cambia su nivel de servicio."));
add(sp(100));
add(note("La diferencia que hay que mirar",[
 "No todos los retrasos son iguales. Un pedido que pasa de S5 a S4 sigue llegando con holgura: se ha movido, pero no pasa nada.",
 "Un pedido que pasa a S1 es otra cosa: ese pedido deja de cumplir su compromiso con el cliente. La pantalla lo saca en un aviso aparte, en rojo y con nombre propio, porque esa es la decisión que alguien tiene que tomar conscientemente."
],"ng"));
add(p("En el escenario natural este bloque no aparece, porque por definición no hay nadie afectado. Que no aparezca es, en sí mismo, la información."));

add(h2("3.8  La planificación ya lanzada"));
add(p("La última tabla muestra las órdenes de fabricación que ya existen para esa misma referencia: cuántas unidades, cuándo empiezan, cuándo terminan, en qué sección están ahora mismo y si ya están en proceso o siguen pendientes."));
add(p("Sirve para una cosa muy concreta: ver si conviene agrupar el nuevo pedido con una orden que ya está lanzada en lugar de crear otra. Si hay una orden de la misma referencia arrancando en tres días, meter ahí las unidades nuevas suele salir mejor en fecha y en coste que abrir una orden aparte."));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 4 ══ */
add(h1("4","La consulta masiva: fechas conjuntas"));
add(p("La segunda pestaña permite consultar varias referencias de golpe, que es lo que hace falta cuando un cliente manda una oferta con diez líneas. El cálculo no es diez consultas sueltas: es una sola consulta de diez líneas."));
add(sp(100));
add(note("Lo que hay que entender antes de usarla",[
 "Las fechas que devuelve la consulta masiva son conjuntas, no individuales, y corresponden a una configuración concreta de escenarios.",
 "Se calculan metiendo todas las líneas a la vez en la misma simulación, ordenadas por la fecha que pide el cliente, compitiendo entre ellas y contra la cartera. Las fechas se sostienen si se cierran todas las líneas.",
 "Si al final solo se cierra parte del pedido, sobra sitio en la fábrica y las fechas de las líneas restantes se quedan cortas: hay que volver a consultar. La pantalla lo avisa de forma visible, en la cabecera de la pestaña."
],"wa"));
add(sp(140));
add(h2("Por qué se calculan juntas y no por separado"));
add(p("Porque si se calculasen por separado, las diez líneas se repartirían mentalmente el mismo hueco. Cada una vería la fábrica libre y todas prometerían la misma semana. Sumadas, no caben. Calculándolas en bloque, la segunda línea ya sabe que la primera ha ocupado sitio."));
add(h2("Se puede forzar solo parte de la oferta"));
add(p("El escenario no se elige para toda la oferta de golpe: se elige línea a línea. Cada línea lleva su propia marca de natural o forzada, y hay dos atajos para poner todas de una u otra forma."));
add(p([run("Lo normal es una configuración mixta: ",{bold:true}),
       run("se fuerzan solo las líneas que no llegan a la fecha que pide el cliente y el resto toma su turno. Forzar la oferta entera cuando solo fallan dos líneas desplaza a muchos más pedidos de los necesarios, y la pantalla lo enseña: el número de pedidos comprometidos crece con cada línea que se fuerza.")]));
add(sp(100));
add(note("Por qué hay que volver a calcular cada vez",[
 "Las líneas compiten entre ellas. Si se fuerza una, las demás pierden sitio y sus fechas cambian. Por eso no se puede mirar la columna de fecha natural de una línea y la de fecha forzada de otra y quedarse con las dos: pertenecen a cálculos distintos.",
 "Cada vez que se cambia el escenario de una línea, la pantalla avisa de que las fechas que se están viendo son las del cálculo anterior, y hay que pulsar Recalcular para obtener las que corresponden a la nueva configuración."
],"wa"));
add(h2("El orden dentro del bloque"));
add(p("Las líneas se ordenan por la fecha que pide el cliente: lo que se necesita antes se coloca antes. Es la regla que menos discusión genera y la que mejor resultado global da, porque es la misma lógica con la que el motor planifica el resto de la fábrica."));
add(h2("Referencias sin ruta"));
add(p("Una línea cuya referencia no tiene ruta de fabricación no bloquea el resto del bloque: las demás se calculan con normalidad y esa línea queda marcada en rojo con el motivo. Así una referencia nueva sin dar de alta no deja sin respuesta a toda la oferta."));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 5 ══ */
add(h1("5","Qué ve comercial y qué ve producción"));
add(p("Comercial y producción no miran la misma foto de la fábrica, y es deliberado:"));
add(tbl(["","Comercial, en el CTP","Producción, en carga de secciones"],[
  [cl("OF lanzadas",{bold:true,color:C.tx2}),cl("Sí",{color:C.ok,bold:true}),cl("Sí",{color:C.ok,bold:true})],
  [cl("Pedidos en firme sin OF",{bold:true,color:C.tx2}),
   cl("Sí, como órdenes previsionales",{color:C.ok,bold:true}),
   cl("No",{color:C.ng,bold:true})],
  [cl("La consulta que se está haciendo",{bold:true,color:C.tx2}),
   cl("Sí, mientras dura la simulación",{color:C.wa}),
   cl("No, nunca",{color:C.ng,bold:true})]
],[2900,3350,3350]));
add(sp(140));
add(p([run("La razón es sencilla: producción planifica trabajo, y el trabajo empieza cuando hay una orden lanzada. Meter en su pantalla de saturación pedidos que todavía no tienen orden ensuciaría su plan con carga que no pueden ejecutar. ",{}),
       run("Comercial, en cambio, necesita contar ese compromiso, porque el hueco ya tiene dueño aunque la orden no esté.",{bold:true})]));
add(sp(140));
add(note("El efecto secundario, dicho sin rodeos",[
 "Las dos pantallas enseñan cifras de saturación distintas para la misma fábrica. Comercial verá siempre más carga que producción.",
 "Esto es correcto, pero hay que explicarlo antes de que alguien lo descubra en una reunión. La etiqueta del sello («incluye N órdenes previsionales») está precisamente para eso: deja claro, en cada consulta, cuánta de la carga mostrada todavía no es una orden.",
 "El riesgo real es bajo mientras pasen pocos días entre que el pedido se cierra y se lanza la OF. Si ese plazo se alargase, la diferencia entre las dos vistas crecería y habría que revisarlo."
],"in"));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 6 ══ */
add(h1("6","Catálogo de indicadores de la pantalla"));
add(p("Resumen de todos los datos que la pantalla muestra, qué significa cada uno y de dónde sale."));
add(sp(60));
add(tbl(["Indicador","Qué significa","De dónde sale"],[
  ["Fecha propuesta","La fecha en que terminaría la última operación del pedido.","Fin de la última operación del plan simulado."],
  ["Margen","Días de holgura frente a la fecha que pide el cliente.","Fecha pedida por el cliente menos fecha propuesta."],
  ["Semáforo","En plazo / Ajustado / Inviable.","El margen, clasificado con los umbrales de nivel de servicio (ver 3.4)."],
  ["Pedidos afectados","Cuántos pedidos ya comprometidos se retrasan en este escenario.","Comparación del plan sin la consulta contra el plan con la consulta."],
  ["Pasan a incumplir","De los afectados, cuántos pierden su compromiso con el cliente.","Los que cambian a nivel S1 por efecto de la simulación."],
  ["Proceso efectivo","Horas de trabajo real sobre el pedido.","Suma de la duración de todas las operaciones de la ruta."],
  ["Espera en cola","Tiempo parado esperando sección libre.","Plazo total menos proceso efectivo menos plazo de subcontrata."],
  ["Subcontrata y transporte","Plazo externo pactado, ida y vuelta.","Buffer de la subcontrata definido en el maestro."],
  ["Estado de sección","OK / Saturado / Cuello el día de la operación.","Carga prevista de esa sección ese día frente a su capacidad."],
  ["Δ del pedido afectado","Días que se mueve un pedido ya comprometido.","Fecha de fin con la consulta menos fecha de fin sin ella."],
  ["Nivel antes → después","Cómo cambia la clasificación de servicio de ese pedido.","Niveles calculados en los dos planes."],
  ["Órdenes previsionales","Pedidos en firme que ocupan hueco sin tener OF.","Pedidos en firme sin orden de fabricación asociada."]
],[2200,4000,3400]));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 7 ══ */
add(h1("7","Las reglas de negocio que hay detrás"));
add(p("Estas son las decisiones que se han tomado para que la pantalla funcione como funciona. Están aquí para que cualquiera pueda cuestionarlas con conocimiento de causa."));
add(sp(60));
add(tbl(["#","Decisión","Motivo"],[
  ["1","La consulta no reserva capacidad ni crea nada en el sistema.","Una consulta no es un compromiso. Reservar por consultar bloquearía la fábrica con oferta que no se cierra."],
  ["2","Todos los pedidos en firme ocupan hueco, tengan OF o no.","Si no, el CTP daría fechas optimistas de forma sistemática."],
  ["3","Una referencia sin ruta devuelve error, no una fecha estimada.","Es preferible no responder a responder algo que nadie puede cumplir."],
  ["4","La consulta masiva se calcula en bloque, ordenada por fecha solicitada.","Calcularlas por separado haría que todas las líneas se prometieran el mismo hueco."],
  ["5","Se asume que el pedido se fabrica en una sola orden.","Es lo habitual. Los casos de división se tratarán, si aparecen, como una ampliación posterior."],
  ["6","La fecha que propone el CTP es la fecha técnica, sin colchón.","El colchón comercial es una decisión comercial, y varía por cliente."],
  ["7","Se trabaja con fecha completa, sin franjas de mañana o tarde.","Añadir franjas exigiría una precisión que el calendario de secciones hoy no tiene."],
  ["8","Se reutilizan los umbrales de nivel de servicio existentes.","Para que el color que ve comercial sea el mismo que verá producción."],
  ["9","El escenario natural entra con la prioridad mínima.","Es la única forma de garantizar que no mueve a nadie."],
  ["10","La lista de pedidos afectados se muestra en los dos escenarios.","Una lista vacía es mejor prueba de que no hay impacto que una promesa."],
  ["11","La consulta está disponible para cualquier comercial.","No se ha visto motivo para restringirla; no modifica nada."],
  ["12","Se puede reconsultar cuantas veces se quiera.","El coste es solo de cálculo y la cartera cambia constantemente."]
],[500,4400,4700]));
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 8 ══ */
add(h1("8","Preguntas frecuentes"));
const faq=[
 ["Si consulto hoy y el cliente acepta dentro de una semana, ¿sigue valiendo la fecha?",
  "No necesariamente. Durante esa semana habrán entrado otros pedidos que habrán ocupado huecos. Hay que reconsultar antes de confirmar."],
 ["Dos comerciales consultamos a la vez para la misma semana. ¿Quién se queda el hueco?",
  "El que cierre primero. La consulta no reserva. Si esto se convierte en un problema real, está planteado como duda abierta (ver capítulo 9)."],
 ["El escenario forzado dice que no afecta a nadie. ¿Entonces por qué hay dos fechas?",
  "Porque esta vez había hueco. En otra consulta, con la fábrica más cargada, la misma referencia puede dar un escenario forzado con tres pedidos afectados. Las dos fechas se calculan siempre; que coincidan es una buena noticia, no un error."],
 ["¿Puedo prometer la fecha forzada directamente al cliente?",
  "Técnicamente sí, pero implica aceptar el impacto que la pantalla muestra. Si hay un pedido que pasa a incumplir, esa decisión debería estar hablada con quien lleva a ese cliente."],
 ["La fecha me sale un mes más tarde de lo que esperaba. ¿Está mal el cálculo?",
  "Mira el reparto del plazo. Si la mayor parte es espera en cola, el cálculo es correcto y lo que está pasando es que la fábrica va cargada. Si la mayor parte es proceso efectivo, puede que la ruta o los tiempos del artículo estén mal dados de alta."],
 ["¿Qué pasa si el artículo es nuevo y nunca se ha fabricado?",
  "Si no tiene ruta, el CTP devuelve error. Hay que dar de alta la ruta primero. No hay forma de estimar un plazo sin saber por qué secciones pasa."],
 ["¿Por qué producción me dice que la sección está al 60% y aquí me sale saturada?",
  "Porque comercial ve también los pedidos en firme sin orden lanzada, y producción no. Está explicado en el capítulo 5."],
 ["¿El CTP tiene en cuenta si hay material?",
  "No. El motor planifica capacidad: secciones, calendarios, rutas y tiempos. La disponibilidad de materia prima no entra en el cálculo. Es una limitación conocida que conviene tener presente al comprometer fechas de artículos con material crítico."],
 ["¿Puedo consultar una cantidad mayor de la que el cliente va a pedir, por si acaso?",
  "Sí, y de hecho es útil para ver a partir de qué volumen la fecha se dispara. No tiene ningún efecto sobre el sistema."]
];
faq.forEach(([q,a],i)=>{
  add(new Paragraph({spacing:{before:i?240:60,after:70},children:[
    new TextRun({text:q,font:FB,size:19,bold:true,color:C.navy})]}));
  add(p(a,{size:19,color:C.tx}));
});
add(new Paragraph({children:[new PageBreak()]}));

/* ══ 9 ══ */
add(h1("9","Dudas pendientes de validar con negocio"));
add(p("Dos cuestiones se han dejado conscientemente abiertas porque la respuesta es una decisión de negocio, no técnica."));
add(h2("D1 · ¿Debe una consulta reservar capacidad durante un tiempo?"));
add(p("Hoy no reserva. Eso significa que dos comerciales pueden ofrecer la misma semana al mismo tiempo y solo uno la tendrá."));
add(tbl(["Opción","A favor","En contra"],[
  [cl("No reservar (actual)",{bold:true}),"Simple, sin mantenimiento, sin huecos bloqueados por oferta que no se cierra.","Riesgo de prometer dos veces el mismo hueco en campañas de mucha actividad."],
  [cl("Reservar con caducidad",{bold:true}),"Protege la oferta durante el tiempo de decisión del cliente.","Hay que decidir cuánto dura, quién puede liberar antes y qué pasa al caducar. Y la fábrica queda con hueco apartado que quizá no se use."]
],[2400,3600,3600]));
add(sp(120));
add(p([run("Recomendación: ",{bold:true}),run("empezar sin reserva y medir. Si en los primeros meses se detectan casos reales de doble promesa, se plantea entonces, ya con datos de cuántas veces pasa y con qué importe.")]));

add(h2("D2 · La diferencia de saturación entre comercial y producción"));
add(p("Las dos pantallas enseñarán cifras distintas (capítulo 5). Está asumido y el motivo es sólido, pero conviene que dirección lo valide explícitamente y que se comunique a planta antes del arranque, para que nadie lo interprete como un error del sistema."));
add(sp(120));
add(p([run("Punto de control sugerido: ",{bold:true}),run("medir el tiempo medio entre que un pedido pasa a firme y se lanza su OF. Mientras sean pocos días, la diferencia entre las dos vistas es pequeña y el modelo aguanta. Si ese plazo se alargase, habría que replantear si producción debe ver también las órdenes previsionales, marcadas de otra forma.")]));
add(sp(300));
add(new Paragraph({
  border:{top:{style:BorderStyle.SINGLE,size:6,color:C.gold,space:10}},
  spacing:{before:200},
  children:[new TextRun({text:"SCOPE · SIKNO — Consulta CTP · Guía funcional · v1.0",font:FB,size:16,color:C.tx3})]}));

const doc = buildDoc({title:"SCOPE · SIKNO — Consulta CTP · Guía funcional",
  subtitle:"Guía funcional del CTP para el equipo comercial",
  runHead:"SCOPE · SIKNO — Consulta CTP", runHeadR:"Guía funcional", children:K});
Packer.toBuffer(doc).then(b=>{fs.writeFileSync(process.argv[2],b);console.log("OK",b.length);});
