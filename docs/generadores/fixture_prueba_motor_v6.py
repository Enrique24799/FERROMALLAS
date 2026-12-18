# Genera un Excel de prueba mínimo pero realista para el motor SCOPE v6.
import sys
from datetime import date, timedelta
from openpyxl import Workbook

out = sys.argv[1]
wb = Workbook(); wb.remove(wb.active)

def hoja(nombre, headers, filas):
    ws = wb.create_sheet(nombre)
    ws.append(headers)
    for f in filas:
        ws.append(f)

hoja("00_PARAMETROS", ["parametro","valor"], [
    ["fecha_corte_modelo", "2025-04-11"],
    ["buffer_transferencia_interna_horas", 0],
    ["aplicar_buffer_transferencia_interna", "NO"],
])

hoja("01_MA_SECCIONES",
     ["seccion_id","seccion_nombre","tipo_seccion","driver_capacidad","turnos_default","horas_turno",
      "personas_estandar","maquinas_estandar","activa"],
     [["FUND","Fundición","PROPIA","MAQUINA",1,8,4,2,"SI"],
      ["PULI","Pulido","PROPIA","HOMBRE",1,8,6,3,"SI"],
      ["BANO","Baño de oro","SUBCONTRATA","MAQUINA",1,8,2,2,"SI"],
      ["MONT","Montaje","PROPIA","HOMBRE",1,8,5,2,"SI"]])

cal = []
d = date(2025,4,11)
while d <= date(2025,7,31):
    if d.weekday() != 6:
        for sid in ("FUND","PULI","BANO","MONT"):
            cal.append([sid, d.isoformat(), "07:00", "15:00", 480,
                        4 if sid=="PULI" else 3, 2, "SI", ""])
    d += timedelta(days=1)
hoja("02_MA_SECCION_CAPACIDAD_DIA",
     ["seccion_id","fecha","hora_inicio_jornada","hora_fin_jornada","minutos_disponibles",
      "personas_disponibles_dia","maquinas_disponibles_dia","abierta_flag","comentario_capacidad"], cal)

rutas = []
def op(ruta, art, desc, seq, oid, nom, sec, vel, unidad, setup, ultima):
    rutas.append([ruta, art, desc, seq, oid, nom, sec, 1, "UD", 0, "MIN", unidad, vel, setup, 0.9,
                  "SI" if ultima else "NO", "SI"])
op("R1","ORO-0441","Cadena oro 18k",10,"OP10","Fundición","FUND",2.0,"UN_MIN_MAQUINA",30,False)
op("R1","ORO-0441","Cadena oro 18k",20,"OP20","Pulido","PULI",3.0,"UN_MIN_HOMBRE",20,False)
op("R1","ORO-0441","Cadena oro 18k",30,"OP30","Baño","BANO",6.0,"UN_MIN_MAQUINA",15,False)
op("R1","ORO-0441","Cadena oro 18k",40,"OP40","Montaje","MONT",4.0,"UN_MIN_HOMBRE",10,True)
op("R2","PLA-1120","Pulsera plata",10,"OP10","Fundición","FUND",3.0,"UN_MIN_MAQUINA",20,False)
op("R2","PLA-1120","Pulsera plata",20,"OP20","Pulido","PULI",4.0,"UN_MIN_HOMBRE",15,False)
op("R2","PLA-1120","Pulsera plata",30,"OP40","Montaje","MONT",5.0,"UN_MIN_HOMBRE",10,True)
# ORO-7700 con DOS rutas activas, para probar el error de ruta ambigua.
op("R3","ORO-7700","Anillo sello",10,"OP10","Fundición","FUND",2.5,"UN_MIN_MAQUINA",25,True)
op("R4","ORO-7700","Anillo sello",10,"OP10","Fundición bis","FUND",2.2,"UN_MIN_MAQUINA",25,True)
hoja("03_MA_RUTA_OPERACIONES",
     ["ruta_id","articulo_id","articulo_desc","secuencia_operacion","operacion_id","operacion_nombre",
      "seccion_id","cantidad_base","unidad_base","tiempo_estandar","unidad_tiempo","unidad_velocidad",
      "velocidad_valor","setup_min","factor_eficiencia","es_ultima_operacion","activa"], rutas)

hoja("04_MA_REGLAS_SERVICIO",
     ["nivel_servicio","nombre_nivel","margen_min_horas","margen_max_horas","prioridad_numerica",
      "color_alerta","descripcion"],
     [["S0","CRITICO MANUAL",None,None,0,"ROJO","Prioridad forzada a mano"],
      ["S1","EN RIESGO",None,0,1,"ROJO","Sin margen o ya fuera de plazo"],
      ["S2","AJUSTADO",0,48,2,"NARANJA","Menos de dos días de margen"],
      ["S3","CONTROLADO",48,120,3,"AMARILLO","De dos a cinco días"],
      ["S4","COMODO",120,240,4,"VERDE","De cinco a diez días"],
      ["S5","HOLGADO",240,None,5,"AZUL","Más de diez días"]])

hoja("05_MA_SUBCONTRATAS",
     ["seccion_id","subcontrata_id","proveedor_codigo","proveedor_nombre","prioridad",
      "buffer_entrada_horas","buffer_salida_horas","capacidad_seguridad_pct","activa"],
     [["BANO","SUB-01","PRV-100","Baños Levante SL",1,24,24,1,"SI"]])

ordenes = [
    ("OF1001","PED-588","C01","Joyería Aurum","ORO-0441","R1",3000,"2025-04-22","FUND","OP10","EN_CURSO"),
    ("OF1002","PED-601","C02","Distribuciones Nix","PLA-1120","R2",4000,"2025-04-24","FUND","OP10","EN_COLA"),
    ("OF1003","PED-612","C03","Joyas del Sur","ORO-0441","R1",2500,"2025-04-28","PULI","OP20","EN_CURSO"),
    ("OF1004","PED-640","C01","Joyería Aurum","PLA-1120","R2",6000,"2025-05-06","FUND","OP10","EN_COLA"),
    ("OF1005","PED-655","C04","Metales Ibéricos","ORO-0441","R1",1500,"2025-05-12","FUND","OP10","EN_COLA"),
    ("OF1006","PED-661","C05","Plata y Diseño","PLA-1120","R2",3500,"2025-04-30","FUND","OP10","EN_COLA"),
]
hoja("10_IN_ORDENES",
     ["orden_id","pedido_venta_id","cliente_id","cliente_nombre","articulo_id","ruta_id",
      "cantidad_pendiente","fecha_entrega_pedido","seccion_actual_real","operacion_actual_real",
      "estado_real_actual","bloqueada_flag","bloqueada_hasta","prioridad_manual_flag",
      "prioridad_manual_nivel","prioridad_manual_motivo","prioridad_manual_hasta","observaciones"],
     [[o[0],o[1],o[2],o[3],o[4],o[5],o[6],o[7],o[8],o[9],o[10],"NO",None,"NO","","",None,""] for o in ordenes])

# [M2] Pedidos en firme sin OF lanzada.
hoja("11_IN_PEDIDOS_SIN_OF",
     ["pedido_venta_id","cliente_id","cliente_nombre","articulo_id","ruta_id","cantidad_pendiente",
      "fecha_entrega_pedido","observaciones"],
     [["PED-702","C02","Distribuciones Nix","ORO-0441","R1",2000,"2025-04-25",""],
      ["PED-710","C06","Oro Mediterráneo","PLA-1120","R2",2500,"2025-05-02",""],
      ["PED-715","C03","Joyas del Sur","ORO-0441","",1200,"2025-05-09","Sin ruta explícita"]])

wb.save(out)
print("fixture:", out)
