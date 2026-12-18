# -*- coding: utf-8 -*-
"""
SCOPE-SIKNO · Motor de referencia Python v6 · con CTP
=====================================================

Propósito
---------
Este script es una referencia ejecutable del algoritmo SCOPE. No es el código
productivo final. La implantación definitiva se transcribirá a .NET/C# en
Visual Studio y accederá a SQL Server para leer entradas y persistir salidas.

Contexto de arquitectura
------------------------
FASE 1 · Excel + Python:
    Excel de entrada -> script Python -> Excel con outputs.

FASE 2 · SQL Server + .NET:
    SQL Server -> servicios .NET/C# -> SQL Server -> Blazor.

Principio de diseño
-------------------
El motor se ha escrito separando, en la medida de lo posible:
    1. Lectura de datos.
    2. Validación.
    3. Expansión de operaciones.
    4. Planificación finita por sección.
    5. Cálculo de outputs.
    6. Escritura de resultados.

Esta separación facilita la transcripción futura a clases/servicios .NET.

Limitaciones conocidas heredadas de v5
--------------------------------------
- No implementa optimización matemática global.
- No implementa selección óptima entre secciones alternativas para una misma operación.
- La reserva inteligente de capacidad crítica queda preparada conceptualmente,
  pero no fuerza esperas de forma agresiva para evitar paradas artificiales.
- El cálculo de demanda requerida por día es una aproximación operativa basada
  en la fecha de liberación de cada operación y su carga planificada equivalente.

Entradas Excel esperadas
------------------------
00_PARAMETROS
01_MA_SECCIONES
02_MA_SECCION_CAPACIDAD_DIA
03_MA_RUTA_OPERACIONES
04_MA_REGLAS_SERVICIO
05_MA_SUBCONTRATAS
10_IN_ORDENES
11_IN_PEDIDOS_SIN_OF   (opcional, nueva en v6)   [M2]

Salidas generadas
-----------------
20_CALC_ORDEN_OPERACIONES
30_OUT_PLAN_OPERACIONES
31_OUT_CARGA_SECCION_DIA
32_OUT_CARGA_SECCION_COMERCIAL   (nueva en v6)   [M9]
33_OUT_RESUMEN_PEDIDOS
34_OUT_ALERTAS
90_OUT_VALIDACIONES

Modificaciones del CTP incorporadas en v6
-----------------------------------------
Todo lo añadido va marcado en el código con  # [CTP Mn] .  Lo que no lleva
marca es el motor v5 tal cual: la regla de despacho, las dos pasadas y la
clave de prioridad NO se han tocado.

    M1  Modo simulación no persistente.  ScopeEngine(modo=...) y un único
        punto de escritura, run_engine; la rama de consulta (run_ctp) no
        escribe nada en el modelo.
    M2  Órdenes previsionales.  Hoja opcional 11_IN_PEDIDOS_SIN_OF: cada
        pedido en firme sin OF genera una orden que ocupa hueco.
    M3  Orden ficticia de consulta, con clase CLASE_CTP y tipo de presencia
        CTP_SIMULADA, para poder identificarla y filtrarla en la salida.
    M4  Los dos escenarios.  Lo único que cambia entre ellos es la fecha de
        entrega que se da a la orden ficticia, más una prioridad numérica
        peor que cualquier nivel real en el escenario natural.
    M5  Diferencial de impacto: se comparan el plan base y el simulado.
    M6  Reparto del plazo en proceso, cola y subcontrata.
    M7  Validación previa bloqueante de ruta inexistente.
    M8  Modo bloque: N líneas en la misma ejecución, con escenario POR LÍNEA.
    M9  Separación de vistas: la carga por sección y día se publica en vista
        de producción (solo órdenes reales) y en vista de comercial (además,
        las previsionales).  Nueva hoja 32_OUT_CARGA_SECCION_COMERCIAL.

Lo que NO se ha tocado, a propósito
-----------------------------------
- priority_key, run_schedule_once y el ciclo de dos pasadas.
- Las fórmulas de 31_OUT_CARGA_SECCION_DIA, incluida la aproximación de
  carga_no_encajada_critica documentada en la v5.
- Los umbrales de nivel de servicio: el CTP reutiliza 04_MA_REGLAS_SERVICIO.

Coste
-----
Una consulta de CTP ejecuta el motor una vez por configuración, más el plan
base.  El plan base se cachea por foto de cartera (CtpService), así que una
consulta de dos escenarios cuesta dos ejecuciones, no tres.

Uso
---
    # Planificación normal, igual que en v5
    python scope_engine_reference_v6_ctp.py entrada.xlsx salida.xlsx

    # Consulta CTP.  No escribe nada en el modelo: imprime el resultado y,
    # con --salida-json, lo vuelca a un fichero.
    python scope_engine_reference_v6_ctp.py entrada.xlsx --ctp \
        --linea "ORO-0441:5000:2025-04-20" \
        --linea "PLA-1120:2000:2025-04-25" \
        --salida-json consulta.json

    # Formato de --linea:  ARTICULO:CANTIDAD:AAAA-MM-DD[:RUTA]
    # La ruta solo hace falta si el artículo tiene más de una ruta activa.
    # Cada consulta calcula SIEMPRE los dos escenarios, natural y forzada.
"""

from __future__ import annotations

import sys
import json
import math
import uuid
import heapq
import argparse
from dataclasses import dataclass, field
from datetime import datetime, date, time, timedelta
from typing import Any, Dict, List, Optional, Tuple, Iterable

from openpyxl import load_workbook, Workbook
from openpyxl.styles import Font, PatternFill, Border, Side, Alignment
from openpyxl.formatting.rule import CellIsRule
from openpyxl.utils import get_column_letter

EXCEL_EPOCH = datetime(1899, 12, 30)
ENGINE_VERSION = "SCOPE_PY_REF_V6_CTP"

# [CTP] Constantes del modo CTP. Agrupadas aquí para que la transcripción a
# .NET las recoja como enumerados.
MODO_PRODUCCION = "PRODUCCION"
MODO_SIMULACION_CTP = "SIMULACION_CTP"

CLASE_REAL = "REAL"                 # orden de fabricación lanzada
CLASE_PREVISIONAL = "PREVISIONAL"   # pedido en firme sin OF              [M2]
CLASE_CTP = "CTP"                   # orden ficticia de una consulta      [M3]

TIPO_CTP_SIMULADA = "CTP_SIMULADA"  # nuevo valor de tipo_presencia       [M3]

VISTA_PRODUCCION = "PRODUCCION"     # carga: solo órdenes reales          [M9]
VISTA_COMERCIAL = "COMERCIAL"       # carga: reales + previsionales + CTP  [M9]

ESCENARIO_NATURAL = "natural"       # al final de la cola                  [M4]
ESCENARIO_FORZADO = "forzada"       # intentando la fecha del cliente      [M4]

# [M5] Umbral por debajo del cual un retraso no se considera impacto. Evita
# que ruido de minutos llene la lista de pedidos comprometidos.
UMBRAL_IMPACTO_HORAS = 1.0
# Margen, en días, por debajo del cual una fecha se marca como "ajustada".
DIAS_AJUSTADO = 2.0

# [M4] Prioridad peor que cualquier nivel de servicio real. El escenario
# natural se consigue con esto, SIN tocar priority_key.
PEOR_PRIORIDAD = 999
NIVEL_CTP_NATURAL = "S9"
FECHA_LEJANA = datetime(2099, 12, 31)

# =============================================================================
# 1. Utilidades generales
# =============================================================================

def excel_serial_to_datetime(value: Any) -> Optional[datetime]:
    """Convierte fechas Excel serial o datetime a datetime de Python."""
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        return value
    if isinstance(value, date):
        return datetime.combine(value, time.min)
    if isinstance(value, (int, float)):
        return EXCEL_EPOCH + timedelta(days=float(value))
    if isinstance(value, str):
        text = value.strip()
        if not text:
            return None
        # Intentos comunes de parseo. En producción, normalizar desde SQL.
        for fmt in ["%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M", "%d/%m/%Y %H:%M", "%d/%m/%Y", "%Y-%m-%d"]:
            try:
                return datetime.strptime(text, fmt)
            except ValueError:
                pass
    return None


def parse_time_value(value: Any) -> Optional[time]:
    """Convierte hora en texto, número Excel o time a time."""
    if value is None or value == "":
        return None
    if isinstance(value, time):
        return value
    if isinstance(value, datetime):
        return value.time()
    if isinstance(value, (int, float)):
        # Si viene como fracción de día Excel.
        frac = float(value) % 1
        total_seconds = int(round(frac * 86400))
        hh = total_seconds // 3600
        mm = (total_seconds % 3600) // 60
        ss = total_seconds % 60
        return time(hh % 24, mm, ss)
    if isinstance(value, str):
        txt = value.strip()
        for fmt in ["%H:%M:%S", "%H:%M"]:
            try:
                return datetime.strptime(txt, fmt).time()
            except ValueError:
                pass
    return None


def as_float(value: Any, default: float = 0.0) -> float:
    try:
        if value is None or value == "":
            return default
        return float(value)
    except Exception:
        return default


def as_int(value: Any, default: int = 0) -> int:
    try:
        if value is None or value == "":
            return default
        return int(float(value))
    except Exception:
        return default


def as_text(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip()


def yes(value: Any) -> bool:
    return as_text(value).upper() in {"SI", "SÍ", "YES", "Y", "TRUE", "1"}


def dt_date(dt: datetime) -> date:
    return dt.date()


def combine_date_time(d: date, t: time) -> datetime:
    return datetime.combine(d, t)

# =============================================================================
# 2. Modelos de datos equivalentes a futuras entidades .NET/SQL
# =============================================================================

@dataclass
class ValidationMessage:
    tipo: str          # ERROR / WARNING / INFO
    severidad: str     # ALTA / MEDIA / BAJA
    tabla: str
    campo: str
    clave: str
    detalle: str


@dataclass
class Section:
    seccion_id: str
    seccion_nombre: str
    tipo_seccion: str
    driver_capacidad: str
    turnos_default: int
    horas_turno: float
    personas_estandar: int
    maquinas_estandar: int
    activa: bool


@dataclass
class CalendarWindow:
    fecha: date
    seccion_id: str
    start: datetime
    end: datetime
    minutos_disponibles: float
    personas: int
    maquinas: int
    abierta: bool
    comentario: str = ""


@dataclass
class RouteOperation:
    ruta_id: str
    articulo_id: str
    articulo_desc: str
    secuencia_operacion: int
    operacion_id: str
    operacion_nombre: str
    seccion_id: str
    cantidad_base: float
    unidad_base: str
    tiempo_estandar: float
    unidad_tiempo: str
    unidad_velocidad: str
    velocidad_valor: float
    setup_min: float
    factor_eficiencia: float
    es_ultima_operacion: bool
    activa: bool


@dataclass
class ServiceRule:
    nivel_servicio: str
    nombre_nivel: str
    margen_min_horas: Optional[float]
    margen_max_horas: Optional[float]
    prioridad_numerica: int
    color_alerta: str
    descripcion: str


@dataclass
class Subcontractor:
    subcontrata_id: str
    seccion_id: str
    proveedor_codigo: str
    proveedor_nombre: str
    prioridad: int
    buffer_entrada_horas: float
    buffer_salida_horas: float
    capacidad_seguridad_pct: float
    activa: bool


@dataclass
class OrderInput:
    orden_id: str
    pedido_venta_id: str
    cliente_id: str
    cliente_nombre: str
    articulo_id: str
    ruta_id: str
    cantidad_pendiente: float
    fecha_entrega_pedido: datetime
    seccion_actual_real: str
    operacion_actual_real: str
    estado_real_actual: str
    bloqueada_flag: bool
    bloqueada_hasta: Optional[datetime]
    prioridad_manual_flag: bool
    prioridad_manual_nivel: str
    prioridad_manual_motivo: str
    prioridad_manual_hasta: Optional[datetime]
    observaciones: str
    # [CTP M2/M3] Clase de la orden. Por defecto REAL, de modo que todo el
    # comportamiento v5 queda intacto cuando no hay CTP ni previsionales.
    clase: str = CLASE_REAL
    ctp_forzar: bool = False
    ctp_linea_id: int = 0


@dataclass(order=True)
class EventItem:
    release_time: datetime
    seq: int
    job_id: str = field(compare=False)


@dataclass
class OperationJob:
    job_id: str
    orden: OrderInput
    route_op: RouteOperation
    route_index: int
    total_route_len: int
    tipo_presencia: str
    fecha_liberacion_estimada: datetime
    nivel_servicio: str = "S5"
    prioridad_numerica: int = 5
    origen_prioridad: str = "Fecha entrega"


@dataclass
class PlannedOperation:
    run_id: str
    orden_id: str
    pedido_venta_id: str
    cliente_id: str
    cliente_nombre: str
    articulo_id: str
    ruta_id: str
    secuencia_operacion: int
    operacion_id: str
    operacion_nombre: str
    seccion_id: str
    tipo_presencia: str
    nivel_servicio: str
    prioridad_numerica: int
    fecha_liberacion_estimada: datetime
    buffer_entrada_horas: float
    fecha_inicio_plan: datetime
    fecha_fin_proceso: datetime
    buffer_salida_horas: float
    fecha_fin_plan: datetime
    duracion_proceso_min: float
    cantidad_pendiente: float
    proveedor_codigo: str = ""
    posicion_global_seccion: int = 0
    posicion_dia_seccion: int = 0
    fecha_trabajo_seccion: Optional[date] = None
    origen_prioridad: str = ""
    motivo_posicion: str = ""
    cumple_entrega_flag: str = ""
    retraso_dias: float = 0.0
    comentario_plan: str = ""
    # [CTP M9] Permite filtrar la carga por clase de orden sin depender de
    # tipo_presencia, que en v5 marca el estado de la OPERACIÓN y no el de
    # la orden (las operaciones siguientes de una orden real se marcan como
    # PROVISIONAL_CALCULADA).
    clase_orden: str = CLASE_REAL


@dataclass
class ScopeInputs:
    parametros: Dict[str, Any]
    sections: Dict[str, Section]
    calendar_by_section: Dict[str, List[CalendarWindow]]
    routes_by_key: Dict[Tuple[str, str], List[RouteOperation]]
    service_rules: List[ServiceRule]
    subcontractors_by_section: Dict[str, List[Subcontractor]]
    orders: List[OrderInput]


@dataclass
class ScopeOutputs:
    run_id: str
    calc_rows: List[Dict[str, Any]]
    plan_rows: List[PlannedOperation]
    carga_rows: List[Dict[str, Any]]
    resumen_rows: List[Dict[str, Any]]
    alerta_rows: List[Dict[str, Any]]
    validaciones: List[ValidationMessage]
    # [CTP M9] Segunda lectura de la misma carga, para comercial.
    carga_rows_comercial: List[Dict[str, Any]] = field(default_factory=list)


# [CTP M3/M8] Una línea de consulta. Varias líneas = consulta masiva.
@dataclass
class CtpLinea:
    articulo_id: str
    cantidad: float
    fecha_requerida: datetime
    ruta_id: str = ""
    forzar: bool = False      # [M4] único campo que distingue los escenarios
    linea_id: int = 0


# [CTP M7] Línea que no se ha podido calcular.
@dataclass
class CtpError:
    linea_id: int
    articulo_id: str
    codigo: str
    motivo: str

# =============================================================================
# 3. Lectura de Excel. Futura equivalencia: repositorios SQL en .NET.
# =============================================================================

class ExcelInputRepository:
    def __init__(self, path: str):
        self.path = path
        self.wb = load_workbook(path, data_only=True)

    def read_sheet(self, sheet_name: str) -> List[Dict[str, Any]]:
        if sheet_name not in self.wb.sheetnames:
            return []
        ws = self.wb[sheet_name]
        rows = list(ws.iter_rows(values_only=True))
        if not rows:
            return []
        headers = [as_text(h) for h in rows[0]]
        # Eliminar columnas finales vacías.
        while headers and headers[-1] == "":
            headers.pop()
        data = []
        for raw in rows[1:]:
            if not any(v is not None and v != "" for v in raw):
                continue
            item = {}
            for idx, h in enumerate(headers):
                item[h] = raw[idx] if idx < len(raw) else None
            data.append(item)
        return data

    def load_all(self) -> Tuple[ScopeInputs, List[ValidationMessage]]:
        validations: List[ValidationMessage] = []

        params_rows = self.read_sheet("00_PARAMETROS")
        parametros: Dict[str, Any] = {}
        for r in params_rows:
            key = as_text(r.get("parametro"))
            if key:
                parametros[key] = r.get("valor")

        sections: Dict[str, Section] = {}
        for r in self.read_sheet("01_MA_SECCIONES"):
            sid = as_text(r.get("seccion_id"))
            if not sid:
                continue
            sections[sid] = Section(
                seccion_id=sid,
                seccion_nombre=as_text(r.get("seccion_nombre")),
                tipo_seccion=as_text(r.get("tipo_seccion")).upper(),
                driver_capacidad=as_text(r.get("driver_capacidad")).upper(),
                turnos_default=as_int(r.get("turnos_default"), 1),
                horas_turno=as_float(r.get("horas_turno"), 8.0),
                personas_estandar=as_int(r.get("personas_estandar"), 0),
                maquinas_estandar=as_int(r.get("maquinas_estandar"), 0),
                activa=yes(r.get("activa")),
            )

        calendar_by_section: Dict[str, List[CalendarWindow]] = {}
        for r in self.read_sheet("02_MA_SECCION_CAPACIDAD_DIA"):
            sid = as_text(r.get("seccion_id"))
            fecha_dt = excel_serial_to_datetime(r.get("fecha"))
            start_t = parse_time_value(r.get("hora_inicio_jornada"))
            end_t = parse_time_value(r.get("hora_fin_jornada"))
            if not sid or fecha_dt is None or start_t is None or end_t is None:
                validations.append(ValidationMessage("ERROR", "ALTA", "02_MA_SECCION_CAPACIDAD_DIA", "fecha/hora/seccion", sid, "Fila de calendario incompleta."))
                continue
            start = combine_date_time(fecha_dt.date(), start_t)
            end = combine_date_time(fecha_dt.date(), end_t)
            if end <= start:
                # Permite noche; si en v1 no se usa, queda preparado.
                end = end + timedelta(days=1)
            cw = CalendarWindow(
                fecha=fecha_dt.date(),
                seccion_id=sid,
                start=start,
                end=end,
                minutos_disponibles=as_float(r.get("minutos_disponibles"), (end-start).total_seconds()/60),
                personas=as_int(r.get("personas_disponibles_dia"), 0),
                maquinas=as_int(r.get("maquinas_disponibles_dia"), 0),
                abierta=yes(r.get("abierta_flag")),
                comentario=as_text(r.get("comentario_capacidad")),
            )
            calendar_by_section.setdefault(sid, []).append(cw)
        for sid in calendar_by_section:
            calendar_by_section[sid].sort(key=lambda x: x.start)

        routes_by_key: Dict[Tuple[str, str], List[RouteOperation]] = {}
        for r in self.read_sheet("03_MA_RUTA_OPERACIONES"):
            ruta_id = as_text(r.get("ruta_id"))
            art = as_text(r.get("articulo_id"))
            if not ruta_id or not art:
                continue
            rop = RouteOperation(
                ruta_id=ruta_id,
                articulo_id=art,
                articulo_desc=as_text(r.get("articulo_desc")),
                secuencia_operacion=as_int(r.get("secuencia_operacion"), 0),
                operacion_id=as_text(r.get("operacion_id")),
                operacion_nombre=as_text(r.get("operacion_nombre")),
                seccion_id=as_text(r.get("seccion_id")),
                cantidad_base=as_float(r.get("cantidad_base"), 1.0),
                unidad_base=as_text(r.get("unidad_base")),
                tiempo_estandar=as_float(r.get("tiempo_estandar"), 0.0),
                unidad_tiempo=as_text(r.get("unidad_tiempo")),
                unidad_velocidad=as_text(r.get("unidad_velocidad")).upper(),
                velocidad_valor=as_float(r.get("velocidad_valor"), 0.0),
                setup_min=as_float(r.get("setup_min"), 0.0),
                factor_eficiencia=as_float(r.get("factor_eficiencia"), 1.0),
                es_ultima_operacion=yes(r.get("es_ultima_operacion")),
                activa=yes(r.get("activa")),
            )
            routes_by_key.setdefault((ruta_id, art), []).append(rop)
        for key in routes_by_key:
            routes_by_key[key].sort(key=lambda x: x.secuencia_operacion)

        service_rules: List[ServiceRule] = []
        for r in self.read_sheet("04_MA_REGLAS_SERVICIO"):
            lvl = as_text(r.get("nivel_servicio"))
            if not lvl:
                continue
            service_rules.append(ServiceRule(
                nivel_servicio=lvl,
                nombre_nivel=as_text(r.get("nombre_nivel")),
                margen_min_horas=None if r.get("margen_min_horas") is None else as_float(r.get("margen_min_horas")),
                margen_max_horas=None if r.get("margen_max_horas") is None else as_float(r.get("margen_max_horas")),
                prioridad_numerica=as_int(r.get("prioridad_numerica"), 99),
                color_alerta=as_text(r.get("color_alerta")),
                descripcion=as_text(r.get("descripcion")),
            ))
        service_rules.sort(key=lambda x: x.prioridad_numerica)

        subcontractors_by_section: Dict[str, List[Subcontractor]] = {}
        for r in self.read_sheet("05_MA_SUBCONTRATAS"):
            sid = as_text(r.get("seccion_id"))
            if not sid:
                continue
            sc = Subcontractor(
                subcontrata_id=as_text(r.get("subcontrata_id")),
                seccion_id=sid,
                proveedor_codigo=as_text(r.get("proveedor_codigo")),
                proveedor_nombre=as_text(r.get("proveedor_nombre")),
                prioridad=as_int(r.get("prioridad"), 999),
                buffer_entrada_horas=as_float(r.get("buffer_entrada_horas"), 0.0),
                buffer_salida_horas=as_float(r.get("buffer_salida_horas"), 0.0),
                capacidad_seguridad_pct=as_float(r.get("capacidad_seguridad_pct"), 1.0),
                activa=yes(r.get("activa")),
            )
            subcontractors_by_section.setdefault(sid, []).append(sc)
        for sid in subcontractors_by_section:
            subcontractors_by_section[sid].sort(key=lambda x: x.prioridad)

        orders: List[OrderInput] = []
        for r in self.read_sheet("10_IN_ORDENES"):
            oid = as_text(r.get("orden_id"))
            if not oid:
                continue
            due = excel_serial_to_datetime(r.get("fecha_entrega_pedido"))
            if due is None:
                validations.append(ValidationMessage("ERROR", "ALTA", "10_IN_ORDENES", "fecha_entrega_pedido", oid, "Fecha de entrega no válida."))
                due = datetime.max.replace(year=2099)
            orders.append(OrderInput(
                orden_id=oid,
                pedido_venta_id=as_text(r.get("pedido_venta_id")),
                cliente_id=as_text(r.get("cliente_id")),
                cliente_nombre=as_text(r.get("cliente_nombre")),
                articulo_id=as_text(r.get("articulo_id")),
                ruta_id=as_text(r.get("ruta_id")),
                cantidad_pendiente=as_float(r.get("cantidad_pendiente"), 0.0),
                fecha_entrega_pedido=due,
                seccion_actual_real=as_text(r.get("seccion_actual_real")),
                operacion_actual_real=as_text(r.get("operacion_actual_real")),
                estado_real_actual=as_text(r.get("estado_real_actual")).upper() or "EN_COLA",
                bloqueada_flag=yes(r.get("bloqueada_flag")),
                bloqueada_hasta=excel_serial_to_datetime(r.get("bloqueada_hasta")),
                prioridad_manual_flag=yes(r.get("prioridad_manual_flag")),
                prioridad_manual_nivel=as_text(r.get("prioridad_manual_nivel")),
                prioridad_manual_motivo=as_text(r.get("prioridad_manual_motivo")),
                prioridad_manual_hasta=excel_serial_to_datetime(r.get("prioridad_manual_hasta")),
                observaciones=as_text(r.get("observaciones")),
            ))

        # [CTP M2] Órdenes previsionales. Cada pedido de venta en firme que
        # todavía no tiene orden de fabricación genera una orden sintética que
        # ocupa hueco. No se almacenan: se regeneran en cada ejecución, y en
        # cuanto el pedido recibe su OF real dejan de generarse.
        #
        # La hoja es opcional: sin ella el motor se comporta exactamente como
        # en v5. En producción esto no es una hoja, es una consulta al circuito
        # comercial, y la condición de "en firme" está pendiente de concretar.
        for r in self.read_sheet("11_IN_PEDIDOS_SIN_OF"):
            pv = as_text(r.get("pedido_venta_id"))
            art = as_text(r.get("articulo_id"))
            if not pv or not art:
                continue
            ruta_id = as_text(r.get("ruta_id"))
            ruta = routes_by_key.get((ruta_id, art), [])
            if not ruta:
                # Sin ruta_id explícito, se busca la única ruta del artículo.
                candidatas = [(k, v) for k, v in routes_by_key.items() if k[1] == art]
                if len(candidatas) == 1:
                    ruta_id, ruta = candidatas[0][0][0], candidatas[0][1]
            if not ruta:
                validations.append(ValidationMessage(
                    "WARNING", "MEDIA", "11_IN_PEDIDOS_SIN_OF", "ruta_id/articulo_id", pv,
                    "Pedido en firme sin ruta; no genera orden previsional y no ocupa hueco."))
                continue
            due = excel_serial_to_datetime(r.get("fecha_entrega_pedido"))
            if due is None:
                validations.append(ValidationMessage(
                    "ERROR", "ALTA", "11_IN_PEDIDOS_SIN_OF", "fecha_entrega_pedido", pv,
                    "Fecha de entrega no válida."))
                continue
            orders.append(OrderInput(
                orden_id=f"PREV-{pv}",
                pedido_venta_id=pv,
                cliente_id=as_text(r.get("cliente_id")),
                cliente_nombre=as_text(r.get("cliente_nombre")),
                articulo_id=art,
                ruta_id=ruta_id,
                cantidad_pendiente=as_float(r.get("cantidad_pendiente"), as_float(r.get("cantidad"), 0.0)),
                fecha_entrega_pedido=due,
                seccion_actual_real="",
                operacion_actual_real=ruta[0].operacion_id,
                estado_real_actual="EN_COLA",
                bloqueada_flag=False,
                bloqueada_hasta=None,
                prioridad_manual_flag=False,
                prioridad_manual_nivel="",
                prioridad_manual_motivo="",
                prioridad_manual_hasta=None,
                observaciones=as_text(r.get("observaciones")) or "Orden previsional generada por SCOPE",
                clase=CLASE_PREVISIONAL,
            ))

        inputs = ScopeInputs(parametros, sections, calendar_by_section, routes_by_key, service_rules, subcontractors_by_section, orders)
        return inputs, validations

# =============================================================================
# 4. Validación de contrato de datos
# =============================================================================

class ScopeValidator:
    def validate(self, inputs: ScopeInputs) -> List[ValidationMessage]:
        msgs: List[ValidationMessage] = []
        for sid, sec in inputs.sections.items():
            if sec.activa and sid not in inputs.calendar_by_section:
                msgs.append(ValidationMessage("ERROR", "ALTA", "02_MA_SECCION_CAPACIDAD_DIA", "seccion_id", sid, "Sección activa sin calendario."))
        for key, ops in inputs.routes_by_key.items():
            seen_seq = set()
            for op in ops:
                if op.seccion_id not in inputs.sections:
                    msgs.append(ValidationMessage("ERROR", "ALTA", "03_MA_RUTA_OPERACIONES", "seccion_id", f"{op.ruta_id}/{op.articulo_id}/{op.operacion_id}", f"Sección {op.seccion_id} no existe en 01_MA_SECCIONES."))
                if op.velocidad_valor <= 0:
                    msgs.append(ValidationMessage("ERROR", "ALTA", "03_MA_RUTA_OPERACIONES", "velocidad_valor", f"{op.ruta_id}/{op.articulo_id}/{op.operacion_id}", "Velocidad no positiva."))
                if op.factor_eficiencia <= 0:
                    msgs.append(ValidationMessage("ERROR", "ALTA", "03_MA_RUTA_OPERACIONES", "factor_eficiencia", f"{op.ruta_id}/{op.articulo_id}/{op.operacion_id}", "Factor de eficiencia no positivo."))
                if op.secuencia_operacion in seen_seq:
                    msgs.append(ValidationMessage("WARNING", "MEDIA", "03_MA_RUTA_OPERACIONES", "secuencia_operacion", f"{op.ruta_id}/{op.articulo_id}", "Secuencia duplicada; si son alternativas, falta regla explícita de alternativa."))
                seen_seq.add(op.secuencia_operacion)
        for order in inputs.orders:
            key = (order.ruta_id, order.articulo_id)
            route = inputs.routes_by_key.get(key, [])
            if not route:
                msgs.append(ValidationMessage("ERROR", "ALTA", "10_IN_ORDENES", "ruta_id/articulo_id", order.orden_id, "No existe ruta para la orden."))
                continue
            if order.cantidad_pendiente <= 0:
                msgs.append(ValidationMessage("ERROR", "ALTA", "10_IN_ORDENES", "cantidad_pendiente", order.orden_id, "Cantidad pendiente no positiva."))
            if order.operacion_actual_real not in {op.operacion_id for op in route}:
                msgs.append(ValidationMessage("ERROR", "ALTA", "10_IN_ORDENES", "operacion_actual_real", order.orden_id, "La operación actual no existe en la ruta."))
            if order.seccion_actual_real and order.seccion_actual_real not in inputs.sections:
                msgs.append(ValidationMessage("ERROR", "ALTA", "10_IN_ORDENES", "seccion_actual_real", order.orden_id, "Sección actual no existe en maestro."))
        return msgs

# =============================================================================
# 5. Servicios de calendario, prioridad y planificación
# =============================================================================

class CalendarService:
    def __init__(self, inputs: ScopeInputs, validations: List[ValidationMessage]):
        self.inputs = inputs
        self.validations = validations
        self._extended_sections: set[str] = set()

    def _extend_calendar_until(self, section_id: str, earliest: datetime, extra_days: int = 45) -> None:
        """
        Extensión defensiva del calendario.

        En implantación real, el calendario debería venir completo desde SQL.
        En la fase Excel, si el horizonte se queda corto, se generan ventanas
        virtuales usando el último patrón conocido de la sección para que el
        motor pueda terminar la simulación y deje warning en 90_OUT_VALIDACIONES.
        """
        windows = self.inputs.calendar_by_section.get(section_id, [])
        section = self.inputs.sections.get(section_id)
        if not windows or section is None:
            return

        last = windows[-1]
        base_start = last.start.time()
        base_end = last.end.time()
        personas = last.personas if last.personas > 0 else section.personas_estandar
        maquinas = last.maquinas if last.maquinas > 0 else section.maquinas_estandar
        start_day = max(last.fecha + timedelta(days=1), earliest.date())

        if section_id not in self._extended_sections:
            self.validations.append(ValidationMessage(
                "WARNING", "MEDIA", "02_MA_SECCION_CAPACIDAD_DIA", "horizonte",
                section_id,
                "Calendario extendido virtualmente para finalizar simulación. En SQL/productivo debe cargarse calendario suficiente."
            ))
            self._extended_sections.add(section_id)

        for i in range(extra_days):
            d = start_day + timedelta(days=i)
            if d.weekday() == 6:
                continue
            start = datetime.combine(d, base_start)
            end = datetime.combine(d, base_end)
            if end <= start:
                end += timedelta(days=1)
            cw = CalendarWindow(
                fecha=d,
                seccion_id=section_id,
                start=start,
                end=end,
                minutos_disponibles=(end - start).total_seconds() / 60.0,
                personas=personas,
                maquinas=maquinas,
                abierta=True,
                comentario="EXTENSION_AUTOMATICA_HORIZONTE"
            )
            windows.append(cw)
        windows.sort(key=lambda x: x.start)

    def find_next_window_index(self, section_id: str, earliest: datetime) -> Optional[int]:
        windows = self.inputs.calendar_by_section.get(section_id, [])
        for idx, w in enumerate(windows):
            if w.abierta and w.end > earliest:
                return idx
        if windows:
            self._extend_calendar_until(section_id, earliest)
            windows = self.inputs.calendar_by_section.get(section_id, [])
            for idx, w in enumerate(windows):
                if w.abierta and w.end > earliest:
                    return idx
        return None

    def resource_multiplier(self, unit: str, window: CalendarWindow) -> int:
        if unit == "UN_MIN_HOMBRE":
            return max(0, window.personas)
        if unit == "UN_MIN_MAQUINA":
            return max(0, window.maquinas)
        return 1

    def schedule_operation(self, job: OperationJob, earliest_start: datetime) -> Tuple[datetime, datetime, float, List[Dict[str, Any]]]:
        """
        Consume trabajo dentro de ventanas abiertas.

        Devuelve:
            fecha_inicio_proceso,
            fecha_fin_proceso,
            minutos_activos_consumidos,
            segmentos por fecha/sección para cálculo de carga planificada.
        """
        op = job.route_op
        section = op.seccion_id
        windows = self.inputs.calendar_by_section.get(section, [])
        if not windows:
            self.validations.append(ValidationMessage("ERROR", "ALTA", "02_MA_SECCION_CAPACIDAD_DIA", "seccion_id", section, "No hay calendario para la sección."))
            return earliest_start, earliest_start, 0.0, []

        # Trabajo a procesar: primero setup en minutos, después unidades pendientes.
        setup_remaining = max(0.0, op.setup_min)
        units_remaining = max(0.0, job.orden.cantidad_pendiente)
        start_time: Optional[datetime] = None
        current = earliest_start
        total_active = 0.0
        segments: List[Dict[str, Any]] = []
        guard = 0

        while (setup_remaining > 1e-9 or units_remaining > 1e-9) and guard < 100000:
            guard += 1
            idx = self.find_next_window_index(section, current)
            if idx is None:
                self.validations.append(ValidationMessage("ERROR", "ALTA", "02_MA_SECCION_CAPACIDAD_DIA", "horizonte", f"{job.orden.orden_id}/{op.operacion_id}", "No hay ventana futura suficiente para terminar la operación."))
                break
            w = windows[idx]
            current = max(current, w.start)
            if current >= w.end:
                current = w.end + timedelta(seconds=1)
                continue
            mult = self.resource_multiplier(op.unidad_velocidad, w)
            if mult <= 0:
                self.validations.append(ValidationMessage("WARNING", "MEDIA", "02_MA_SECCION_CAPACIDAD_DIA", "personas/maquinas", f"{section}/{w.fecha}", f"Ventana abierta sin recurso para {op.unidad_velocidad}; se salta la ventana."))
                current = w.end + timedelta(seconds=1)
                continue
            if start_time is None:
                start_time = current

            available_min = (w.end - current).total_seconds() / 60.0
            if available_min <= 0:
                current = w.end + timedelta(seconds=1)
                continue

            consumed_this_window = 0.0
            # Consumir setup.
            if setup_remaining > 1e-9:
                c = min(setup_remaining, available_min)
                setup_remaining -= c
                available_min -= c
                current += timedelta(minutes=c)
                consumed_this_window += c
                total_active += c

            # Consumir unidades según velocidad base * multiplicador * eficiencia.
            if available_min > 1e-9 and units_remaining > 1e-9:
                rate = op.velocidad_valor * mult * op.factor_eficiencia
                if rate <= 0:
                    self.validations.append(ValidationMessage("ERROR", "ALTA", "03_MA_RUTA_OPERACIONES", "velocidad/recurso", f"{op.ruta_id}/{op.operacion_id}", "Tasa efectiva no positiva."))
                    break
                possible_units = rate * available_min
                if possible_units >= units_remaining:
                    cmin = units_remaining / rate
                    units_remaining = 0.0
                    current += timedelta(minutes=cmin)
                    consumed_this_window += cmin
                    total_active += cmin
                else:
                    units_remaining -= possible_units
                    current = w.end
                    consumed_this_window += available_min
                    total_active += available_min

            if consumed_this_window > 1e-9:
                segments.append({
                    "fecha": w.fecha,
                    "seccion_id": section,
                    "minutos": consumed_this_window,
                    "orden_id": job.orden.orden_id,
                    "pedido_venta_id": job.orden.pedido_venta_id,
                    "nivel_servicio": job.nivel_servicio,
                    "critica": job.nivel_servicio in {"S0", "S1"},
                    "clase_orden": job.orden.clase,     # [CTP M9]
                })
            if current >= w.end and (setup_remaining > 1e-9 or units_remaining > 1e-9):
                current = w.end + timedelta(seconds=1)

        if guard >= 100000:
            self.validations.append(ValidationMessage("ERROR", "ALTA", "MOTOR", "loop", job.job_id, "Guardia anti-bucle alcanzada en schedule_operation."))

        if start_time is None:
            start_time = earliest_start
        return start_time, current, total_active, segments


class PriorityService:
    def __init__(self, rules: List[ServiceRule]):
        self.rules = rules
        self.rule_map = {r.nivel_servicio: r for r in rules}

    def classify(self, order: OrderInput, final_date: datetime) -> Tuple[str, int]:
        if order.prioridad_manual_flag:
            return "S0", 0
        margin_h = (order.fecha_entrega_pedido - final_date).total_seconds() / 3600.0
        # Excluir S0 porque se reserva a manual.
        for r in sorted([x for x in self.rules if x.nivel_servicio != "S0"], key=lambda x: x.prioridad_numerica):
            mn = -math.inf if r.margen_min_horas is None else r.margen_min_horas
            mx = math.inf if r.margen_max_horas is None else r.margen_max_horas
            if margin_h > mn and margin_h <= mx:
                return r.nivel_servicio, r.prioridad_numerica
        return "S5", self.rule_map.get("S5", ServiceRule("S5", "HOLGADO", None, None, 5, "AZUL", "")).prioridad_numerica

    def priority_key(self, job: OperationJob, section_available: datetime) -> Tuple[Any, ...]:
        # Menor tupla = más prioridad.
        real_weight = 0 if job.tipo_presencia in {"REAL_EN_CURSO", "REAL_EN_COLA"} else 1
        in_course_weight = 0 if job.tipo_presencia == "REAL_EN_CURSO" else 1
        return (
            job.prioridad_numerica,
            in_course_weight,
            job.orden.fecha_entrega_pedido,
            real_weight,
            job.fecha_liberacion_estimada,
            job.orden.orden_id,
        )


class ScopeEngine:
    def __init__(self, inputs: ScopeInputs, validations: List[ValidationMessage],
                 modo: str = MODO_PRODUCCION,
                 ordenes_ctp: Optional[List[OrderInput]] = None):
        self.inputs = inputs
        self.validations = validations
        self.priority_service = PriorityService(inputs.service_rules)
        self.calendar_service = CalendarService(inputs, validations)
        self.fecha_corte = excel_serial_to_datetime(inputs.parametros.get("fecha_corte_modelo")) or datetime.now()
        self.buffer_interno_horas = as_float(inputs.parametros.get("buffer_transferencia_interna_horas"), 0.0)
        self.apply_internal_buffer = yes(inputs.parametros.get("aplicar_buffer_transferencia_interna"))
        # [CTP M1] El modo no cambia el cálculo, solo si el resultado se
        # persiste. La decisión de escribir o no se toma en un único sitio,
        # run_engine, en lugar de sembrar condicionales por el motor.
        self.modo = modo
        prefijo = "SCOPE" if modo == MODO_PRODUCCION else "CTPSIM"
        self.run_id = f"{prefijo}_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
        # [CTP M3] Las órdenes ficticias se añaden a la cartera de ESTA
        # ejecución. inputs.orders no se toca, para que el mismo ScopeInputs
        # pueda reutilizarse en varias simulaciones.
        self.ordenes_ctp = list(ordenes_ctp or [])
        self.orders: List[OrderInput] = list(inputs.orders) + self.ordenes_ctp
        self.ids_ctp = {o.orden_id for o in self.ordenes_ctp}
        self.last_segments: List[Dict[str, Any]] = []

    def initial_release_for_order(self, order: OrderInput) -> datetime:
        release = self.fecha_corte
        if order.bloqueada_flag and order.bloqueada_hasta and order.bloqueada_hasta > release:
            release = order.bloqueada_hasta
        return release

    def pending_route(self, order: OrderInput) -> List[RouteOperation]:
        route = self.inputs.routes_by_key.get((order.ruta_id, order.articulo_id), [])
        idx = None
        for i, op in enumerate(route):
            if op.operacion_id == order.operacion_actual_real:
                idx = i
                break
        if idx is None:
            return []
        return route[idx:]

    def minutos_laborales(self, secciones: Any, inicio: datetime, fin: datetime) -> float:
        """
        [CTP M6] Minutos de calendario abierto entre dos instantes, contando
        una sola vez los tramos solapados de varias secciones.

        El plazo se mide en minutos de calendario, no en horas de reloj: si se
        midiera en reloj, las noches y los fines de semana se sumarían al
        tramo de cola y el reparto diría que el pedido "está esperando" cuando
        en realidad la fábrica está cerrada.
        """
        if fin <= inicio:
            return 0.0
        tramos: List[Tuple[datetime, datetime]] = []
        for sid in set(secciones):
            for w in self.inputs.calendar_by_section.get(sid, []):
                if not w.abierta:
                    continue
                a = max(w.start, inicio)
                b = min(w.end, fin)
                if b > a:
                    tramos.append((a, b))
        if not tramos:
            # Sin calendario no hay nada que repartir; se devuelve el reloj.
            return (fin - inicio).total_seconds() / 60.0
        tramos.sort()
        total = 0.0
        ca, cb = tramos[0]
        for a, b in tramos[1:]:
            if a <= cb:
                cb = max(cb, b)
            else:
                total += (cb - ca).total_seconds() / 60.0
                ca, cb = a, b
        total += (cb - ca).total_seconds() / 60.0
        return total

    def dias_abiertos(self, secciones: Any, inicio: datetime, fin: datetime) -> int:
        """[CTP M6] Días distintos con calendario abierto en el intervalo."""
        dias = set()
        for sid in set(secciones):
            for w in self.inputs.calendar_by_section.get(sid, []):
                if w.abierta and w.end > inicio and w.start < fin:
                    dias.add(w.fecha)
        return len(dias)

    def provider_for_section(self, section_id: str) -> Optional[Subcontractor]:
        providers = [p for p in self.inputs.subcontractors_by_section.get(section_id, []) if p.activa]
        return providers[0] if providers else None

    def levels_for(self, order: OrderInput, prior_levels: Dict[str, Tuple[str, int]],
                   fallback: Optional[Tuple[str, int]] = None) -> Tuple[str, int]:
        """
        [CTP M4] Nivel y prioridad numérica con los que entra una orden.

        Una línea de CTP en escenario natural lleva SIEMPRE la peor prioridad,
        por encima de lo que diga la clasificación de la pasada anterior. Así
        pierde todos los desempates de priority_key sin tener que tocar esa
        función, que es código compartido con producción.
        """
        if order.clase == CLASE_CTP and not order.ctp_forzar:
            return (NIVEL_CTP_NATURAL, PEOR_PRIORIDAD)
        if fallback is None:
            fallback = ("S0", 0) if order.prioridad_manual_flag else ("S5", 5)
        return prior_levels.get(order.orden_id, fallback)

    def tipo_presencia_inicial(self, order: OrderInput) -> str:
        """[CTP M2/M3] Tipo de presencia de la primera operación de la orden."""
        if order.clase == CLASE_CTP:
            return TIPO_CTP_SIMULADA
        if order.clase == CLASE_PREVISIONAL:
            # Ya existía como valor. priority_key la sitúa por detrás de lo
            # real sin necesidad de programar nada para ella.
            return "PROVISIONAL_CALCULADA"
        if order.estado_real_actual == "EN_CURSO":
            return "REAL_EN_CURSO"
        if order.bloqueada_flag:
            return "BLOQUEADA" if (order.bloqueada_hasta and order.bloqueada_hasta > self.fecha_corte) else "REAL_EN_COLA"
        return "REAL_EN_COLA"

    def build_first_jobs(self, prior_levels: Dict[str, Tuple[str, int]]) -> Tuple[List[EventItem], Dict[str, OperationJob], Dict[str, List[RouteOperation]]]:
        events: List[EventItem] = []
        jobs: Dict[str, OperationJob] = {}
        routes_by_order: Dict[str, List[RouteOperation]] = {}
        seq = 0
        for order in self.orders:                       # [CTP M3] incluye ficticias
            route = self.pending_route(order)
            routes_by_order[order.orden_id] = route
            if not route:
                continue
            first_op = route[0]
            tipo = self.tipo_presencia_inicial(order)   # [CTP M2/M3]
            lvl, prio = self.levels_for(order, prior_levels)   # [CTP M4]
            job_id = f"{order.orden_id}|{first_op.operacion_id}|0"
            job = OperationJob(job_id, order, first_op, 0, len(route), tipo, self.initial_release_for_order(order), lvl, prio)
            jobs[job_id] = job
            heapq.heappush(events, EventItem(job.fecha_liberacion_estimada, seq, job_id))
            seq += 1
        return events, jobs, routes_by_order

    def run_schedule_once(self, prior_levels: Dict[str, Tuple[str, int]]) -> Tuple[List[PlannedOperation], List[Dict[str, Any]]]:
        events, jobs, routes_by_order = self.build_first_jobs(prior_levels)
        ready_by_section: Dict[str, List[str]] = {}
        section_available: Dict[str, datetime] = {sid: self.fecha_corte for sid in self.inputs.sections}
        planned: List[PlannedOperation] = []
        load_segments: List[Dict[str, Any]] = []
        event_seq = len(events) + 1
        global_section_pos: Dict[str, int] = {}
        max_loop = 200000
        loop = 0

        while (events or any(ready_by_section.values())) and loop < max_loop:
            loop += 1

            # Pasar a ready los eventos cuya liberación ya ha llegado respecto al mínimo de disponibilidad.
            if not any(ready_by_section.values()):
                # Si no hay nada listo, avanzar al evento más temprano.
                next_event = heapq.heappop(events)
                ready_by_section.setdefault(jobs[next_event.job_id].route_op.seccion_id, []).append(next_event.job_id)
                current_barrier = next_event.release_time
                # Mover eventos empatados o anteriores.
                while events and events[0].release_time <= current_barrier:
                    ev = heapq.heappop(events)
                    ready_by_section.setdefault(jobs[ev.job_id].route_op.seccion_id, []).append(ev.job_id)
            else:
                # Mover eventos cuya liberación ya está antes de la sección disponible mínima.
                min_avail = min(section_available.values()) if section_available else self.fecha_corte
                while events and events[0].release_time <= min_avail:
                    ev = heapq.heappop(events)
                    ready_by_section.setdefault(jobs[ev.job_id].route_op.seccion_id, []).append(ev.job_id)

            # Elegir sección con tarea lista que pueda arrancar antes.
            candidate_sections = [sid for sid, ids in ready_by_section.items() if ids]
            if not candidate_sections:
                continue
            chosen_sid = min(candidate_sections, key=lambda sid: section_available.get(sid, self.fecha_corte))
            ids = ready_by_section[chosen_sid]
            # Elegir el job de mayor prioridad entre disponibles para esa sección.
            ids.sort(key=lambda jid: self.priority_service.priority_key(jobs[jid], section_available.get(chosen_sid, self.fecha_corte)))
            job_id = ids.pop(0)
            if not ids:
                ready_by_section.pop(chosen_sid, None)
            job = jobs[job_id]
            op = job.route_op
            section = self.inputs.sections.get(op.seccion_id)
            if section is None:
                self.validations.append(ValidationMessage("ERROR", "ALTA", "03_MA_RUTA_OPERACIONES", "seccion_id", job_id, "Sección inexistente. Job omitido."))
                continue

            provider = self.provider_for_section(op.seccion_id) if section.tipo_seccion == "SUBCONTRATA" else None
            buffer_entrada = provider.buffer_entrada_horas if provider else 0.0
            buffer_salida = provider.buffer_salida_horas if provider else 0.0
            proveedor_codigo = provider.proveedor_codigo if provider else ""

            earliest_process_start = max(job.fecha_liberacion_estimada + timedelta(hours=buffer_entrada), section_available.get(op.seccion_id, self.fecha_corte))
            start, fin_proceso, active_min, segments = self.calendar_service.schedule_operation(job, earliest_process_start)
            fin_plan = fin_proceso + timedelta(hours=buffer_salida)
            section_available[op.seccion_id] = fin_proceso  # la sección se libera al fin de proceso, no al retorno logístico.
            global_section_pos[op.seccion_id] = global_section_pos.get(op.seccion_id, 0) + 1

            pl = PlannedOperation(
                run_id=self.run_id,
                orden_id=job.orden.orden_id,
                pedido_venta_id=job.orden.pedido_venta_id,
                cliente_id=job.orden.cliente_id,
                cliente_nombre=job.orden.cliente_nombre,
                articulo_id=job.orden.articulo_id,
                ruta_id=job.orden.ruta_id,
                secuencia_operacion=op.secuencia_operacion,
                operacion_id=op.operacion_id,
                operacion_nombre=op.operacion_nombre,
                seccion_id=op.seccion_id,
                tipo_presencia=job.tipo_presencia if job.tipo_presencia != "BLOQUEADA" else "REAL_EN_COLA",
                nivel_servicio=job.nivel_servicio,
                prioridad_numerica=job.prioridad_numerica,
                fecha_liberacion_estimada=job.fecha_liberacion_estimada,
                buffer_entrada_horas=buffer_entrada,
                fecha_inicio_plan=start,
                fecha_fin_proceso=fin_proceso,
                buffer_salida_horas=buffer_salida,
                fecha_fin_plan=fin_plan,
                duracion_proceso_min=active_min,
                cantidad_pendiente=job.orden.cantidad_pendiente,
                proveedor_codigo=proveedor_codigo,
                posicion_global_seccion=global_section_pos[op.seccion_id],
                fecha_trabajo_seccion=start.date(),
                origen_prioridad="Prioridad manual" if job.orden.prioridad_manual_flag else "Regla servicio + fecha entrega",
                motivo_posicion=f"Nivel {job.nivel_servicio}; disponible desde {job.fecha_liberacion_estimada:%Y-%m-%d %H:%M}",
                comentario_plan=f"Operación generada por {ENGINE_VERSION}",
                clase_orden=job.orden.clase,            # [CTP M9]
            )
            planned.append(pl)
            for seg in segments:
                seg["run_id"] = self.run_id
                seg["job_id"] = job.job_id
                load_segments.append(seg)

            # Liberar operación siguiente si existe.
            route = routes_by_order.get(job.orden.orden_id, [])
            next_index = job.route_index + 1
            if next_index < len(route):
                next_op = route[next_index]
                release = fin_plan
                if self.apply_internal_buffer and section.tipo_seccion != "SUBCONTRATA":
                    release = release + timedelta(hours=self.buffer_interno_horas)
                # [CTP M4] La orden ficticia natural conserva la peor prioridad
                # también en sus operaciones siguientes.
                lvl, prio = self.levels_for(job.orden, prior_levels,
                                            fallback=(job.nivel_servicio, job.prioridad_numerica))
                # [CTP M3] Una línea de CTP se mantiene marcada en toda su ruta.
                next_tipo = TIPO_CTP_SIMULADA if job.orden.clase == CLASE_CTP else "PROVISIONAL_CALCULADA"
                next_job_id = f"{job.orden.orden_id}|{next_op.operacion_id}|{next_index}"
                next_job = OperationJob(next_job_id, job.orden, next_op, next_index, len(route), next_tipo, release, lvl, prio)
                jobs[next_job_id] = next_job
                heapq.heappush(events, EventItem(release, event_seq, next_job_id))
                event_seq += 1

        if loop >= max_loop:
            self.validations.append(ValidationMessage("ERROR", "ALTA", "MOTOR", "loop", "global", "Guardia anti-bucle global alcanzada."))

        # Posición por día/sección.
        by_sec_day: Dict[Tuple[str, date], int] = {}
        for pl in sorted(planned, key=lambda x: (x.seccion_id, x.fecha_inicio_plan, x.orden_id)):
            key = (pl.seccion_id, pl.fecha_inicio_plan.date())
            by_sec_day[key] = by_sec_day.get(key, 0) + 1
            pl.posicion_dia_seccion = by_sec_day[key]
        return planned, load_segments

    def classify_levels_from_plan(self, plan: List[PlannedOperation]) -> Dict[str, Tuple[str, int]]:
        final_by_order: Dict[str, PlannedOperation] = {}
        order_by_id: Dict[str, OrderInput] = {o.orden_id: o for o in self.orders}
        for pl in plan:
            cur = final_by_order.get(pl.orden_id)
            if cur is None or pl.fecha_fin_plan > cur.fecha_fin_plan:
                final_by_order[pl.orden_id] = pl
        levels: Dict[str, Tuple[str, int]] = {}
        for oid, pl in final_by_order.items():
            order = order_by_id[oid]
            levels[oid] = self.priority_service.classify(order, pl.fecha_fin_plan)
        return levels

    def build_calc_rows(self, plan: List[PlannedOperation]) -> List[Dict[str, Any]]:
        rows = []
        for pl in plan:
            rows.append({
                "run_id": pl.run_id,
                "orden_id": pl.orden_id,
                "pedido_venta_id": pl.pedido_venta_id,
                "cliente_id": pl.cliente_id,
                "cliente_nombre": pl.cliente_nombre,
                "articulo_id": pl.articulo_id,
                "ruta_id": pl.ruta_id,
                "secuencia_operacion": pl.secuencia_operacion,
                "operacion_id": pl.operacion_id,
                "operacion_nombre": pl.operacion_nombre,
                "seccion_id": pl.seccion_id,
                "tipo_presencia": pl.tipo_presencia,
                "fecha_liberacion_estimada": pl.fecha_liberacion_estimada,
                "duracion_proceso_min": pl.duracion_proceso_min,
                "nivel_servicio": pl.nivel_servicio,
                "prioridad_numerica": pl.prioridad_numerica,
                "proveedor_codigo": pl.proveedor_codigo,
            })
        return rows

    def build_resumen_and_update_plan(self, plan: List[PlannedOperation]) -> List[Dict[str, Any]]:
        final_by_order: Dict[str, PlannedOperation] = {}
        order_by_id = {o.orden_id: o for o in self.orders}
        for pl in plan:
            cur = final_by_order.get(pl.orden_id)
            if cur is None or pl.fecha_fin_plan > cur.fecha_fin_plan:
                final_by_order[pl.orden_id] = pl
        resumen = []
        for oid, final in final_by_order.items():
            order = order_by_id[oid]
            if order.clase == CLASE_CTP and not order.ctp_forzar:
                # [CTP M4] La línea natural ha entrado con una fecha de entrega
                # lejana. Clasificarla por margen le daría el mejor nivel de
                # servicio y la contaría como demanda crítica en la carga, que
                # es justo lo contrario de lo que representa. Se queda fuera de
                # la escala.
                nivel, prio = NIVEL_CTP_NATURAL, PEOR_PRIORIDAD
            else:
                nivel, prio = self.priority_service.classify(order, final.fecha_fin_plan)
            retraso_h = max(0.0, (final.fecha_fin_plan - order.fecha_entrega_pedido).total_seconds() / 3600.0)
            retraso_d = retraso_h / 24.0
            margen_h = (order.fecha_entrega_pedido - final.fecha_fin_plan).total_seconds() / 3600.0
            for pl in plan:
                if pl.orden_id == oid:
                    pl.nivel_servicio = nivel
                    pl.prioridad_numerica = prio
                    pl.cumple_entrega_flag = "SI" if retraso_h <= 0 else "NO"
                    pl.retraso_dias = retraso_d
            resumen.append({
                "run_id": self.run_id,
                "orden_id": oid,
                "pedido_venta_id": order.pedido_venta_id,
                "cliente_id": order.cliente_id,
                "cliente_nombre": order.cliente_nombre,
                "articulo_id": order.articulo_id,
                "fecha_entrega_pedido": order.fecha_entrega_pedido,
                "fecha_fin_estimada_final": final.fecha_fin_plan,
                "margen_servicio_horas": margen_h,
                "nivel_servicio": nivel,
                "cumple_entrega_flag": "SI" if retraso_h <= 0 else "NO",
                "retraso_horas": retraso_h,
                "retraso_dias": retraso_d,
                "seccion_final": final.seccion_id,
                "observaciones": order.observaciones,
            })
        return sorted(resumen, key=lambda r: (r["nivel_servicio"], r["fecha_entrega_pedido"]))

    def build_carga_rows(self, plan: List[PlannedOperation], load_segments: List[Dict[str, Any]],
                         vista: str = VISTA_PRODUCCION) -> List[Dict[str, Any]]:
        """
        Carga por sección y día.

        [CTP M9] El cálculo es el mismo de v5. Lo único que cambia es QUÉ
        órdenes entran: producción solo ve las reales (OF lanzada), comercial
        ve además las previsionales y la consulta simulada. El filtro va por
        clase_orden y NO por tipo_presencia: tipo_presencia describe el estado
        de la operación, y las operaciones siguientes de una orden real se
        marcan igualmente como PROVISIONAL_CALCULADA.
        """
        clases = {CLASE_REAL} if vista == VISTA_PRODUCCION else {CLASE_REAL, CLASE_PREVISIONAL, CLASE_CTP}
        # Capacidad por sección/día desde calendario.
        rows: Dict[Tuple[str, date], Dict[str, Any]] = {}
        for sid, windows in self.inputs.calendar_by_section.items():
            sec = self.inputs.sections.get(sid)
            for w in windows:
                if not w.abierta:
                    continue
                key = (sid, w.fecha)
                r = rows.setdefault(key, {
                    "run_id": self.run_id,
                    "fecha": w.fecha,
                    "seccion_id": sid,
                    "seccion_nombre": sec.seccion_nombre if sec else sid,
                    "capacidad_min": 0.0,
                    "carga_planificada_min": 0.0,
                    "saturacion_planificada_pct": 0.0,
                    "carga_disponible_inicio_dia_min": 0.0,
                    "carga_liberada_durante_dia_min": 0.0,
                    "demanda_requerida_min": 0.0,
                    "demanda_requerida_pct": 0.0,
                    "demanda_critica_min": 0.0,
                    "demanda_critica_pct": 0.0,
                    "carga_no_encajada_min": 0.0,
                    "carga_no_encajada_pct": 0.0,
                    "carga_no_encajada_critica_min": 0.0,
                    "carga_no_encajada_critica_pct": 0.0,
                    "tipo_cuello": "OK",
                    "accion_sugerida": "Sin acción",
                })
                r["capacidad_min"] += (w.end - w.start).total_seconds() / 60.0
        # Carga planificada por segmentos reales.
        for seg in load_segments:
            if seg.get("clase_orden", CLASE_REAL) not in clases:   # [CTP M9]
                continue
            key = (seg["seccion_id"], seg["fecha"])
            if key not in rows:
                continue
            rows[key]["carga_planificada_min"] += seg["minutos"]
        # Demanda requerida por fecha de liberación de la operación.
        for pl in plan:
            if pl.clase_orden not in clases:                       # [CTP M9]
                continue
            key = (pl.seccion_id, pl.fecha_liberacion_estimada.date())
            if key not in rows:
                # Si se libera en un día sin calendario, registramos demanda en el siguiente día disponible de la sección.
                future_keys = [k for k in rows if k[0] == pl.seccion_id and k[1] >= pl.fecha_liberacion_estimada.date()]
                if future_keys:
                    key = min(future_keys, key=lambda k: k[1])
                else:
                    continue
            day_start = datetime.combine(key[1], time.min)
            if pl.fecha_liberacion_estimada <= day_start:
                rows[key]["carga_disponible_inicio_dia_min"] += pl.duracion_proceso_min
            else:
                rows[key]["carga_liberada_durante_dia_min"] += pl.duracion_proceso_min
            rows[key]["demanda_requerida_min"] += pl.duracion_proceso_min
            if pl.nivel_servicio in {"S0", "S1"}:
                rows[key]["demanda_critica_min"] += pl.duracion_proceso_min
        # Porcentajes y no encajada.
        for r in rows.values():
            cap = r["capacidad_min"] or 1.0
            r["saturacion_planificada_pct"] = min(1.0, r["carga_planificada_min"] / cap)
            r["demanda_requerida_pct"] = r["demanda_requerida_min"] / cap
            r["demanda_critica_pct"] = r["demanda_critica_min"] / cap
            r["carga_no_encajada_min"] = max(0.0, r["demanda_requerida_min"] - r["carga_planificada_min"])
            r["carga_no_encajada_pct"] = r["carga_no_encajada_min"] / cap
            # Aproximación: si demanda crítica excede carga planificada prioritaria, estimamos no encajada crítica.
            r["carga_no_encajada_critica_min"] = max(0.0, r["demanda_critica_min"] - r["carga_planificada_min"])
            r["carga_no_encajada_critica_pct"] = r["carga_no_encajada_critica_min"] / cap
            dr = r["demanda_requerida_pct"]
            dc = r["demanda_critica_pct"]
            necrit = r["carga_no_encajada_critica_min"]
            if necrit > 0:
                r["tipo_cuello"] = "CUELLO_CRITICO"
                r["accion_sugerida"] = "Revisar prioridad / abrir 2T / apoyo operativo"
            elif dr > 1.0 and dc >= 0.2:
                r["tipo_cuello"] = "PRESION_CON_IMPACTO_CRITICO_MODERADO"
                r["accion_sugerida"] = "Monitorizar S0/S1 y proteger hueco"
            elif dr > 1.0:
                r["tipo_cuello"] = "PRESION_SIN_IMPACTO_CRITICO"
                r["accion_sugerida"] = "Arrastre asumible si servicio sigue controlado"
            elif dc > 0:
                r["tipo_cuello"] = "SERVICIO_A_PRIORIZAR"
                r["accion_sugerida"] = "Priorizar crítica disponible"
            else:
                r["tipo_cuello"] = "OK"
                r["accion_sugerida"] = "Sin acción"
        return sorted(rows.values(), key=lambda r: (r["fecha"], r["seccion_id"]))

    def build_alertas(self, resumen: List[Dict[str, Any]], carga: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        alerts = []
        n = 1
        for r in resumen:
            if r["cumple_entrega_flag"] == "NO":
                alerts.append({
                    "run_id": self.run_id,
                    "alerta_id": f"A{n:04d}",
                    "tipo_alerta": "RETRASO_PEDIDO",
                    "severidad": "CRITICA" if r["nivel_servicio"] in {"S0", "S1"} else "ALTA",
                    "orden_id": r["orden_id"],
                    "pedido_venta_id": r["pedido_venta_id"],
                    "seccion_id": r["seccion_final"],
                    "fecha_alerta": datetime.now(),
                    "descripcion": f"Pedido con retraso estimado de {r['retraso_horas']:.1f} h.",
                    "accion_sugerida": "Revisar cola, capacidad adicional o subcontrata.",
                })
                n += 1
        for r in carga:
            if r["tipo_cuello"] in {"CUELLO_CRITICO", "PRESION_CON_IMPACTO_CRITICO_MODERADO"}:
                alerts.append({
                    "run_id": self.run_id,
                    "alerta_id": f"A{n:04d}",
                    "tipo_alerta": "CUELLO_SECCION",
                    "severidad": "CRITICA" if r["tipo_cuello"] == "CUELLO_CRITICO" else "ALTA",
                    "orden_id": "",
                    "pedido_venta_id": "",
                    "seccion_id": r["seccion_id"],
                    "fecha_alerta": datetime.combine(r["fecha"], time.min),
                    "descripcion": f"{r['tipo_cuello']} · demanda requerida {r['demanda_requerida_pct']:.0%}, crítica {r['demanda_critica_pct']:.0%}.",
                    "accion_sugerida": r["accion_sugerida"],
                })
                n += 1
        return alerts

    def run(self) -> ScopeOutputs:
        # Primera pasada: prioridad inicial por fecha/manual.
        prior: Dict[str, Tuple[str, int]] = {}
        plan1, _segs1 = self.run_schedule_once(prior)
        prior = self.classify_levels_from_plan(plan1)
        # Segunda pasada: usa nivel de servicio calculado para priorizar mejor.
        plan2, segs2 = self.run_schedule_once(prior)
        resumen = self.build_resumen_and_update_plan(plan2)
        calc = self.build_calc_rows(plan2)
        # [CTP M9] Dos lecturas de la MISMA ejecución, no dos ejecuciones.
        carga = self.build_carga_rows(plan2, segs2, vista=VISTA_PRODUCCION)
        carga_comercial = self.build_carga_rows(plan2, segs2, vista=VISTA_COMERCIAL)
        # Las alertas siguen construyéndose sobre la vista de producción: son
        # las que se accionan en planta.
        alertas = self.build_alertas(resumen, carga)
        self.last_segments = segs2
        return ScopeOutputs(self.run_id, calc, plan2, carga, resumen, alertas,
                            self.validations, carga_comercial)


# =============================================================================
# 6. Servicio CTP. Orquestación de la consulta comercial.
#
#    Esta sección es la única parte verdaderamente nueva del fichero. No
#    contiene reglas de secuenciación: todas siguen estando en ScopeEngine.
#    Lo que hace es preparar entradas, lanzar el motor en modo simulación y
#    leer sus salidas.
# =============================================================================

class CtpService:
    """
    [CTP] Servicio de consulta de fechas.

    Responsabilidades:
      - validar las líneas antes de calcular nada            [M7]
      - construir la orden ficticia de cada línea             [M3]
      - lanzar una ejecución por escenario                    [M4]
      - comparar contra el plan base para medir el impacto    [M5]
      - repartir el plazo en proceso, cola y subcontrata      [M6]
      - resolver la consulta masiva línea a línea             [M8]

    Nada de lo que produce se persiste.                       [M1]
    """

    def __init__(self, inputs: ScopeInputs, validaciones_base: Optional[List[ValidationMessage]] = None):
        self.inputs = inputs
        self.validaciones_base = list(validaciones_base or [])
        self._plan_base: Optional[ScopeOutputs] = None

    # -------------------------------------------------------------------
    # Plan base en caché.
    #
    # [M5] El diferencial de impacto necesita comparar contra la cartera sin
    # la consulta. Ese plan no depende de lo que pregunte comercial, así que
    # se calcula una vez y se reutiliza. En producción vive en caché con la
    # marca de tiempo del último recálculo; se invalida cuando entra una OF
    # nueva, cambia una prioridad manual o se toca el calendario.
    # -------------------------------------------------------------------
    def plan_base(self) -> ScopeOutputs:
        if self._plan_base is None:
            engine = ScopeEngine(self.inputs, list(self.validaciones_base), modo=MODO_PRODUCCION)
            self._plan_base = engine.run()
        return self._plan_base

    def invalidar_plan_base(self) -> None:
        self._plan_base = None

    # -------------------------------------------------------------------
    # [M7] Validación previa. Bloqueante y por línea.
    # -------------------------------------------------------------------
    def _ruta_de(self, linea: CtpLinea) -> Tuple[str, List[RouteOperation], str, str]:
        """Devuelve (ruta_id, operaciones, codigo_error, motivo)."""
        if linea.ruta_id:
            ops = [o for o in self.inputs.routes_by_key.get((linea.ruta_id, linea.articulo_id), []) if o.activa]
            if ops:
                return linea.ruta_id, ops, "", ""
            return "", [], "RUTA_INEXISTENTE", (
                f"La ruta {linea.ruta_id} no existe para el artículo {linea.articulo_id} "
                f"o no tiene operaciones activas.")
        candidatas = [(k[0], [o for o in v if o.activa])
                      for k, v in self.inputs.routes_by_key.items() if k[1] == linea.articulo_id]
        candidatas = [(rid, ops) for rid, ops in candidatas if ops]
        if len(candidatas) == 1:
            return candidatas[0][0], candidatas[0][1], "", ""
        if not candidatas:
            return "", [], "ARTICULO_SIN_RUTA", (
                f"El artículo {linea.articulo_id} no tiene ruta de fabricación definida. "
                f"No se puede proponer fecha.")
        return "", [], "RUTA_AMBIGUA", (
            f"El artículo {linea.articulo_id} tiene {len(candidatas)} rutas activas. "
            f"Hay que indicar cuál se utiliza.")

    def validar_lineas(self, lineas: List[CtpLinea]) -> Tuple[List[CtpLinea], List[CtpError]]:
        """
        [M7] Una línea sin ruta no recibe fecha estimada: recibe un error. Dar
        una fecha inventada para una referencia que no se sabe fabricar es peor
        que no dar ninguna.

        Las líneas correctas se calculan igualmente: un error en la línea 4 no
        invalida las otras tres.
        """
        correctas: List[CtpLinea] = []
        errores: List[CtpError] = []
        for i, l in enumerate(lineas, start=1):
            if not l.linea_id:
                l.linea_id = i
            if not l.articulo_id:
                errores.append(CtpError(l.linea_id, l.articulo_id, "ARTICULO_VACIO",
                                        "Falta la referencia."))
                continue
            if l.cantidad is None or l.cantidad <= 0:
                errores.append(CtpError(l.linea_id, l.articulo_id, "CANTIDAD_NO_VALIDA",
                                        "La cantidad tiene que ser mayor que cero."))
                continue
            if l.fecha_requerida is None:
                errores.append(CtpError(l.linea_id, l.articulo_id, "FECHA_NO_VALIDA",
                                        "Falta la fecha solicitada por el cliente."))
                continue
            ruta_id, _ops, codigo, motivo = self._ruta_de(l)
            if codigo:
                errores.append(CtpError(l.linea_id, l.articulo_id, codigo, motivo))
                continue
            l.ruta_id = ruta_id
            correctas.append(l)
        return correctas, errores

    # -------------------------------------------------------------------
    # [M3] Orden ficticia.
    # -------------------------------------------------------------------
    def _orden_ficticia(self, linea: CtpLinea, forzar: bool) -> OrderInput:
        """
        La consulta entra en la cartera como una orden más. Es la única forma
        de que compita por capacidad con el resto con las MISMAS reglas.

        [M4] Entre los dos escenarios solo cambian dos cosas: la fecha de
        entrega con la que entra y la prioridad (esta última la resuelve
        ScopeEngine.levels_for). Ni una línea de la secuenciación es distinta.
        """
        ops = [o for o in self.inputs.routes_by_key.get((linea.ruta_id, linea.articulo_id), []) if o.activa]
        ops.sort(key=lambda o: o.secuencia_operacion)
        return OrderInput(
            orden_id=f"CTP-{linea.linea_id:03d}",
            pedido_venta_id=f"CTP-{linea.linea_id:03d}",
            cliente_id="CTP",
            cliente_nombre="Consulta comercial",
            articulo_id=linea.articulo_id,
            ruta_id=linea.ruta_id,
            cantidad_pendiente=linea.cantidad,
            # Escenario forzado: entra con la fecha del cliente y compite por
            # ella. Escenario natural: entra con una fecha lejana, de modo que
            # el desempate por fecha de entrega la deja siempre la última.
            fecha_entrega_pedido=linea.fecha_requerida if forzar else FECHA_LEJANA,
            seccion_actual_real="",
            operacion_actual_real=ops[0].operacion_id if ops else "",
            estado_real_actual="EN_COLA",
            bloqueada_flag=False,
            bloqueada_hasta=None,
            prioridad_manual_flag=False,
            prioridad_manual_nivel="",
            prioridad_manual_motivo="",
            prioridad_manual_hasta=None,
            observaciones="Orden ficticia de consulta CTP. No se persiste.",
            clase=CLASE_CTP,
            ctp_forzar=forzar,
            ctp_linea_id=linea.linea_id,
        )

    def _simular(self, lineas: List[CtpLinea],
                 forzar_por_linea: Dict[int, bool]) -> Tuple[ScopeEngine, ScopeOutputs]:
        """[M1/M8] Una ejecución del motor con una configuración concreta."""
        ordenes = [self._orden_ficticia(l, bool(forzar_por_linea.get(l.linea_id, False))) for l in lineas]
        engine = ScopeEngine(self.inputs, list(self.validaciones_base),
                             modo=MODO_SIMULACION_CTP, ordenes_ctp=ordenes)
        return engine, engine.run()

    # -------------------------------------------------------------------
    # [M5] Diferencial de impacto.
    # -------------------------------------------------------------------
    def _impacto(self, base: ScopeOutputs, simulado: ScopeOutputs,
                 ids_ctp: Any) -> Dict[str, Any]:
        """
        Compara pedido a pedido el plan base con el simulado. Un pedido está
        comprometido si se retrasa, si baja de nivel de servicio o si pasa de
        cumplir a no cumplir.

        No hace falta inventar una lógica de "a quién desplazo": basta con
        ejecutar las dos veces y restar.
        """
        base_por_orden = {r["orden_id"]: r for r in base.resumen_rows}
        detalle: List[Dict[str, Any]] = []
        incumplen = 0
        for r in simulado.resumen_rows:
            oid = r["orden_id"]
            if oid in ids_ctp:
                continue
            b = base_por_orden.get(oid)
            if b is None:
                continue
            dif_h = (r["fecha_fin_estimada_final"] - b["fecha_fin_estimada_final"]).total_seconds() / 3600.0
            baja_nivel = r["nivel_servicio"] > b["nivel_servicio"]     # S1 -> S3 empeora
            pasa_a_incumplir = (b["cumple_entrega_flag"] == "SI" and r["cumple_entrega_flag"] == "NO")
            if dif_h < UMBRAL_IMPACTO_HORAS and not baja_nivel and not pasa_a_incumplir:
                continue
            if pasa_a_incumplir:
                incumplen += 1
            detalle.append({
                "orden_id": oid,
                "pedido_venta_id": r["pedido_venta_id"],
                "cliente_nombre": r["cliente_nombre"],
                "fecha_entrega_pedido": r["fecha_entrega_pedido"],
                "fecha_fin_base": b["fecha_fin_estimada_final"],
                "fecha_fin_simulada": r["fecha_fin_estimada_final"],
                "retraso_horas": dif_h,
                "retraso_dias": dif_h / 24.0,
                "nivel_base": b["nivel_servicio"],
                "nivel_simulado": r["nivel_servicio"],
                "pasa_a_incumplir": "SI" if pasa_a_incumplir else "NO",
            })
        detalle.sort(key=lambda d: (d["pasa_a_incumplir"] != "SI", -d["retraso_horas"]))
        return {
            "pedidos_afectados": len(detalle),
            "pedidos_que_incumplen": incumplen,
            "detalle": detalle,
        }

    # -------------------------------------------------------------------
    # [M6] Reparto del plazo.
    # -------------------------------------------------------------------
    def _reparto(self, engine: ScopeEngine, salida: ScopeOutputs, orden_id: str) -> Dict[str, Any]:
        """
        Descompone el plazo propuesto en tres partes: proceso (máquina y mano
        de obra), subcontrata (proceso del proveedor más sus buffers
        logísticos) y cola (todo lo demás: esperar turno detrás de otras
        órdenes).

        Es la cifra que explica una fecha mala. Si la cola se lleva el 80 %,
        el problema es de carga, no de tiempos de fabricación.
        """
        ops = [pl for pl in salida.plan_rows if pl.orden_id == orden_id]
        if not ops:
            return {}
        ops.sort(key=lambda p: p.secuencia_operacion)
        inicio = min(p.fecha_liberacion_estimada for p in ops)
        fin = max(p.fecha_fin_plan for p in ops)
        secciones = {p.seccion_id for p in ops}

        def es_subcontrata(pl: PlannedOperation) -> bool:
            sec = engine.inputs.sections.get(pl.seccion_id)
            return bool(sec and sec.tipo_seccion == "SUBCONTRATA")

        # Proceso: minutos reales de máquina y mano de obra en casa.
        proceso_min = sum(p.duracion_proceso_min for p in ops if not es_subcontrata(p))
        # Subcontrata: todo el tiempo que el material está fuera, desde que se
        # libera para el proveedor hasta que vuelve. Se mide sobre el mismo
        # calendario que el total, no en horas de reloj: los buffers de
        # entrada y salida son horas naturales y, convertidas a jornadas,
        # inflarían este tramo y vaciarían el de cola.
        subcontrata_min = sum(
            engine.minutos_laborales(secciones, p.fecha_liberacion_estimada, p.fecha_fin_plan)
            for p in ops if es_subcontrata(p))
        total_min = engine.minutos_laborales(secciones, inicio, fin)
        # El total no puede quedar por debajo de lo que ya se sabe que se
        # consume: si el calendario es incompleto, se ajusta hacia arriba.
        total_min = max(total_min, proceso_min + subcontrata_min)
        cola_min = max(0.0, total_min - proceso_min - subcontrata_min)

        dias = engine.dias_abiertos(secciones, inicio, fin)
        jornada = (total_min / dias) if dias else 0.0
        def a_dias(x: float) -> float:
            return round(x / jornada, 2) if jornada else 0.0

        return {
            "fecha_inicio": inicio,
            "fecha_fin": fin,
            "proceso_min": round(proceso_min, 1),
            "cola_min": round(cola_min, 1),
            "subcontrata_min": round(subcontrata_min, 1),
            "total_min": round(total_min, 1),
            # La conversión a días es informativa: usa la jornada media
            # abierta de las secciones implicadas en ese intervalo.
            "jornada_min_referencia": round(jornada, 1),
            "proceso_dias": a_dias(proceso_min),
            "cola_dias": a_dias(cola_min),
            "subcontrata_dias": a_dias(subcontrata_min),
            "cola_pct": round(cola_min / total_min, 4) if total_min else 0.0,
        }

    # -------------------------------------------------------------------
    # Recorrido por secciones.
    # -------------------------------------------------------------------
    def _recorrido(self, salida: ScopeOutputs, orden_id: str,
                   engine: ScopeEngine) -> List[Dict[str, Any]]:
        """
        Una fila por operación: cuándo entra, cuándo sale, cuánto espera y con
        qué saturación se encuentra la sección ese día.

        La saturación se lee de la vista COMERCIAL, que es la que incluye las
        órdenes previsionales: es la cola real con la que se va a encontrar.
        """
        ops = [pl for pl in salida.plan_rows if pl.orden_id == orden_id]
        ops.sort(key=lambda p: p.secuencia_operacion)
        sat = {(r["seccion_id"], r["fecha"]): r for r in salida.carga_rows_comercial}
        filas = []
        for pl in ops:
            fila_carga = sat.get((pl.seccion_id, pl.fecha_trabajo_seccion), {})
            sec = engine.inputs.sections.get(pl.seccion_id)
            filas.append({
                "secuencia_operacion": pl.secuencia_operacion,
                "seccion_id": pl.seccion_id,
                "seccion_nombre": sec.seccion_nombre if sec else pl.seccion_id,
                "tipo_seccion": sec.tipo_seccion if sec else "",
                "operacion_id": pl.operacion_id,
                "operacion_nombre": pl.operacion_nombre,
                "proveedor_codigo": pl.proveedor_codigo,
                "fecha_liberacion_estimada": pl.fecha_liberacion_estimada,
                "fecha_inicio_plan": pl.fecha_inicio_plan,
                "fecha_fin_plan": pl.fecha_fin_plan,
                "duracion_proceso_min": round(pl.duracion_proceso_min, 1),
                "espera_min": round(engine.minutos_laborales(
                    [pl.seccion_id], pl.fecha_liberacion_estimada, pl.fecha_inicio_plan), 1),
                "saturacion_dia_pct": fila_carga.get("saturacion_planificada_pct", 0.0),
                "tipo_cuello": fila_carga.get("tipo_cuello", ""),
            })
        return filas

    # -------------------------------------------------------------------
    # Resultado de una línea dentro de un escenario.
    # -------------------------------------------------------------------
    def _resultado_linea(self, linea: CtpLinea, forzar: bool, engine: ScopeEngine,
                         salida: ScopeOutputs) -> Dict[str, Any]:
        orden_id = f"CTP-{linea.linea_id:03d}"
        fila = next((r for r in salida.resumen_rows if r["orden_id"] == orden_id), None)
        if fila is None:
            return {
                "linea_id": linea.linea_id,
                "articulo_id": linea.articulo_id,
                "cantidad": linea.cantidad,
                "escenario": ESCENARIO_FORZADO if forzar else ESCENARIO_NATURAL,
                "calculada": False,
                "motivo": "El motor no ha podido planificar la orden ficticia.",
            }
        propuesta = fila["fecha_fin_estimada_final"]
        margen_dias = (linea.fecha_requerida - propuesta).total_seconds() / 86400.0
        if margen_dias < 0:
            estado = "INVIABLE"
        elif margen_dias < DIAS_AJUSTADO:
            estado = "AJUSTADO"
        else:
            estado = "EN_PLAZO"
        return {
            "linea_id": linea.linea_id,
            "articulo_id": linea.articulo_id,
            "cantidad": linea.cantidad,
            "ruta_id": linea.ruta_id,
            "escenario": ESCENARIO_FORZADO if forzar else ESCENARIO_NATURAL,
            "calculada": True,
            "fecha_requerida": linea.fecha_requerida,
            "fecha_propuesta": propuesta,
            "margen_dias": round(margen_dias, 2),
            "estado": estado,
            # El nivel de servicio del escenario natural no es informativo:
            # la orden entra con fecha lejana, así que siempre cumple.
            "nivel_servicio": fila["nivel_servicio"] if forzar else "",
            "cumple_fecha_cliente": "SI" if margen_dias >= 0 else "NO",
            "recorrido": self._recorrido(salida, orden_id, engine),
            "reparto_plazo": self._reparto(engine, salida, orden_id),
        }

    # -------------------------------------------------------------------
    # Entrada pública.
    # -------------------------------------------------------------------
    def consultar(self, lineas: List[CtpLinea],
                  configuraciones: Optional[Dict[str, Dict[int, bool]]] = None,
                  incluir_impacto: bool = True) -> Dict[str, Any]:
        """
        Resuelve una consulta de una o varias líneas.

        Por defecto calcula los dos extremos: todas las líneas en natural y
        todas en forzada. `configuraciones` permite añadir combinaciones
        mixtas, que es lo que necesita la pantalla masiva: cada línea puede ir
        en un escenario distinto y cada combinación es una ejecución propia
        del motor.                                                        [M8]

        Importante: las fechas de una consulta masiva son CONJUNTAS. Forzar la
        línea 1 cambia la fecha de la línea 3, porque compiten por la misma
        capacidad. Por eso no se puede cachear por línea ni mezclar resultados
        de ejecuciones distintas.
        """
        base = self.plan_base()
        correctas, errores = self.validar_lineas(lineas)

        previsionales = sum(1 for o in self.inputs.orders if o.clase == CLASE_PREVISIONAL)
        sello = {
            "run_id_base": base.run_id,
            "fecha_corte": excel_serial_to_datetime(self.inputs.parametros.get("fecha_corte_modelo")),
            "ordenes_previsionales": previsionales,
            "ordenes_reales": sum(1 for o in self.inputs.orders if o.clase == CLASE_REAL),
            "motor": ENGINE_VERSION,
        }

        resultado: Dict[str, Any] = {
            "sello": sello,
            "errores": [e.__dict__ for e in errores],
            "lineas_calculadas": len(correctas),
            "escenarios": {},
        }
        if not correctas:
            return resultado

        combinaciones: Dict[str, Dict[int, bool]] = {
            ESCENARIO_NATURAL: {l.linea_id: False for l in correctas},
            ESCENARIO_FORZADO: {l.linea_id: True for l in correctas},
        }
        for nombre, conf in (configuraciones or {}).items():
            combinaciones[nombre] = {l.linea_id: bool(conf.get(l.linea_id, False)) for l in correctas}

        ids_ctp = {f"CTP-{l.linea_id:03d}" for l in correctas}
        for nombre, conf in combinaciones.items():
            engine, salida = self._simular(correctas, conf)
            lineas_res = [self._resultado_linea(l, conf[l.linea_id], engine, salida) for l in correctas]
            calculadas = [r for r in lineas_res if r.get("calculada")]
            bloque = {
                "run_id": salida.run_id,
                "configuracion": {str(k): ("forzada" if v else "natural") for k, v in conf.items()},
                "lineas": lineas_res,
                # Fecha a la que se puede servir la oferta completa, si se
                # entrega en un solo envío.
                "fecha_conjunta": max((r["fecha_propuesta"] for r in calculadas), default=None),
                "lineas_inviables": sum(1 for r in calculadas if r["estado"] == "INVIABLE"),
            }
            if incluir_impacto:
                bloque["impacto"] = self._impacto(base, salida, ids_ctp)
            resultado["escenarios"][nombre] = bloque
        return resultado

# =============================================================================
# 7. Escritura Excel
# =============================================================================

class ExcelOutputWriter:
    def __init__(self, template_path: str, output_path: str):
        self.template_path = template_path
        self.output_path = output_path
        self.wb = load_workbook(template_path)

    def reset_sheet(self, name: str):
        if name in self.wb.sheetnames:
            idx = self.wb.sheetnames.index(name)
            del self.wb[name]
            ws = self.wb.create_sheet(name, idx)
        else:
            ws = self.wb.create_sheet(name)
        return ws

    def write_table(self, sheet_name: str, rows: List[Dict[str, Any]], headers: List[str]):
        ws = self.reset_sheet(sheet_name)
        ws.append(headers)
        for r in rows:
            ws.append([r.get(h) for h in headers])
        self.style_table(ws)
        return ws

    def style_table(self, ws):
        header_fill = PatternFill("solid", fgColor="1F4E78")
        header_font = Font(color="FFFFFF", bold=True)
        thin = Side(style="thin", color="D9E2F3")
        border = Border(left=thin, right=thin, top=thin, bottom=thin)
        for cell in ws[1]:
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        for row in ws.iter_rows():
            for cell in row:
                cell.border = border
                cell.alignment = Alignment(vertical="top", wrap_text=False)
        ws.freeze_panes = "A2"
        ws.auto_filter.ref = ws.dimensions
        for col_idx in range(1, ws.max_column + 1):
            max_len = 10
            for row_idx in range(1, min(ws.max_row, 200) + 1):
                v = ws.cell(row_idx, col_idx).value
                if v is not None:
                    max_len = max(max_len, min(42, len(str(v)) + 2))
            ws.column_dimensions[get_column_letter(col_idx)].width = max_len
        # formatos de fecha y porcentajes
        for row in ws.iter_rows(min_row=2):
            for cell in row:
                header = ws.cell(1, cell.column).value
                if header and ("fecha" in str(header).lower() or str(header).lower() in {"start", "end"}):
                    if isinstance(cell.value, datetime):
                        cell.number_format = "yyyy-mm-dd hh:mm"
                    elif isinstance(cell.value, date):
                        cell.number_format = "yyyy-mm-dd"
                if header and (str(header).endswith("_pct") or "pct" in str(header)):
                    cell.number_format = "0.0%"
        # Formato condicional para porcentajes de carga.
        for col_idx in range(1, ws.max_column + 1):
            header = str(ws.cell(1, col_idx).value or "")
            if header.endswith("_pct") or "pct" in header:
                col = get_column_letter(col_idx)
                rng = f"{col}2:{col}{ws.max_row}"
                ws.conditional_formatting.add(rng, CellIsRule(operator="greaterThanOrEqual", formula=["1"], fill=PatternFill("solid", fgColor="F4CCCC")))
                ws.conditional_formatting.add(rng, CellIsRule(operator="between", formula=["0.8", "0.9999"], fill=PatternFill("solid", fgColor="FCE4D6")))
                ws.conditional_formatting.add(rng, CellIsRule(operator="lessThan", formula=["0.8"], fill=PatternFill("solid", fgColor="D9EAD3")))

    def save(self, outputs: ScopeOutputs):
        self.write_table("20_CALC_ORDEN_OPERACIONES", outputs.calc_rows, [
            "run_id","orden_id","pedido_venta_id","cliente_id","cliente_nombre","articulo_id","ruta_id",
            "secuencia_operacion","operacion_id","operacion_nombre","seccion_id","tipo_presencia",
            "fecha_liberacion_estimada","duracion_proceso_min","nivel_servicio","prioridad_numerica","proveedor_codigo"
        ])
        plan_headers = [
            "run_id","orden_id","pedido_venta_id","cliente_id","cliente_nombre","articulo_id","ruta_id",
            "secuencia_operacion","operacion_id","operacion_nombre","seccion_id","tipo_presencia","nivel_servicio",
            "prioridad_numerica","fecha_liberacion_estimada","buffer_entrada_horas","fecha_inicio_plan",
            "fecha_fin_proceso","buffer_salida_horas","fecha_fin_plan","duracion_proceso_min","cantidad_pendiente",
            "proveedor_codigo","posicion_global_seccion","posicion_dia_seccion","fecha_trabajo_seccion",
            "origen_prioridad","motivo_posicion","cumple_entrega_flag","retraso_dias","comentario_plan"
        ]
        plan_rows = [pl.__dict__.copy() for pl in outputs.plan_rows]
        self.write_table("30_OUT_PLAN_OPERACIONES", plan_rows, plan_headers)
        self.write_table("31_OUT_CARGA_SECCION_DIA", outputs.carga_rows, [
            "run_id","fecha","seccion_id","seccion_nombre","capacidad_min","carga_planificada_min",
            "saturacion_planificada_pct","carga_disponible_inicio_dia_min","carga_liberada_durante_dia_min",
            "demanda_requerida_min","demanda_requerida_pct","demanda_critica_min","demanda_critica_pct",
            "carga_no_encajada_min","carga_no_encajada_pct","carga_no_encajada_critica_min",
            "carga_no_encajada_critica_pct","tipo_cuello","accion_sugerida"
        ])
        # [CTP M9] Misma estructura que la hoja 31, distinta población.
        if outputs.carga_rows_comercial:
            self.write_table("32_OUT_CARGA_SECCION_COMERCIAL", outputs.carga_rows_comercial, [
                "run_id","fecha","seccion_id","seccion_nombre","capacidad_min","carga_planificada_min",
                "saturacion_planificada_pct","carga_disponible_inicio_dia_min","carga_liberada_durante_dia_min",
                "demanda_requerida_min","demanda_requerida_pct","demanda_critica_min","demanda_critica_pct",
                "carga_no_encajada_min","carga_no_encajada_pct","carga_no_encajada_critica_min",
                "carga_no_encajada_critica_pct","tipo_cuello","accion_sugerida"
            ])
        self.write_table("33_OUT_RESUMEN_PEDIDOS", outputs.resumen_rows, [
            "run_id","orden_id","pedido_venta_id","cliente_id","cliente_nombre","articulo_id",
            "fecha_entrega_pedido","fecha_fin_estimada_final","margen_servicio_horas","nivel_servicio",
            "cumple_entrega_flag","retraso_horas","retraso_dias","seccion_final","observaciones"
        ])
        self.write_table("34_OUT_ALERTAS", outputs.alerta_rows, [
            "run_id","alerta_id","tipo_alerta","severidad","orden_id","pedido_venta_id","seccion_id",
            "fecha_alerta","descripcion","accion_sugerida"
        ])
        val_rows = [v.__dict__ for v in outputs.validaciones]
        self.write_table("90_OUT_VALIDACIONES", val_rows, ["tipo","severidad","tabla","campo","clave","detalle"])
        self.wb.save(self.output_path)

# =============================================================================
# 8. Entry point
# =============================================================================

def run_engine(input_path: str, output_path: Optional[str] = None) -> ScopeOutputs:
    """
    Ejecución de producción. [CTP M1] La escritura está aquí y solo aquí: el
    motor nunca persiste por su cuenta, así que una simulación no puede dejar
    rastro por descuido.
    """
    repo = ExcelInputRepository(input_path)
    inputs, read_validations = repo.load_all()
    validator = ScopeValidator()
    validations = read_validations + validator.validate(inputs)
    engine = ScopeEngine(inputs, validations, modo=MODO_PRODUCCION)
    outputs = engine.run()
    if output_path:
        writer = ExcelOutputWriter(input_path, output_path)
        writer.save(outputs)
    return outputs


def _json_default(o: Any) -> Any:
    if isinstance(o, (datetime, date)):
        return o.isoformat()
    raise TypeError(f"No serializable: {type(o)!r}")


def parse_linea(texto: str) -> CtpLinea:
    """
    Convierte "ARTICULO:CANTIDAD:AAAA-MM-DD[:RUTA]" en una línea de consulta.
    Solo se usa desde la línea de comandos; el servicio real recibe la línea
    ya construida desde la pantalla.
    """
    partes = texto.split(":")
    if len(partes) < 3:
        raise argparse.ArgumentTypeError(
            "Formato esperado ARTICULO:CANTIDAD:AAAA-MM-DD[:RUTA]")
    articulo, cantidad, fecha = partes[0], partes[1], partes[2]
    ruta = partes[3] if len(partes) > 3 else ""
    try:
        fecha_dt = datetime.strptime(fecha.strip(), "%Y-%m-%d")
    except ValueError:
        raise argparse.ArgumentTypeError(f"Fecha no válida: {fecha}")
    return CtpLinea(articulo_id=articulo.strip(), cantidad=float(cantidad),
                    fecha_requerida=fecha_dt, ruta_id=ruta.strip())


def run_ctp(input_path: str, lineas: List[CtpLinea],
            salida_json: Optional[str] = None) -> Dict[str, Any]:
    """
    [CTP M1] Consulta completa. No escribe en el modelo: como mucho vuelca el
    resultado a un JSON para inspeccionarlo.
    """
    repo = ExcelInputRepository(input_path)
    inputs, read_validations = repo.load_all()
    validator = ScopeValidator()
    validations = read_validations + validator.validate(inputs)
    servicio = CtpService(inputs, validations)
    resultado = servicio.consultar(lineas)
    if salida_json:
        with open(salida_json, "w", encoding="utf-8") as fh:
            json.dump(resultado, fh, ensure_ascii=False, indent=2, default=_json_default)
    return resultado


def _imprimir_ctp(resultado: Dict[str, Any]) -> None:
    sello = resultado["sello"]
    print(f"Motor: {sello['motor']}")
    print(f"Plan base: {sello['run_id_base']}  ·  fecha de corte: {sello['fecha_corte']}")
    print(f"Cartera: {sello['ordenes_reales']} órdenes reales + "
          f"{sello['ordenes_previsionales']} previsionales")
    for e in resultado["errores"]:
        print(f"  ERROR línea {e['linea_id']} ({e['articulo_id']}): {e['codigo']} · {e['motivo']}")
    for nombre, bloque in resultado["escenarios"].items():
        print(f"\n--- Escenario {nombre} ({bloque['run_id']}) ---")
        for r in bloque["lineas"]:
            if not r.get("calculada"):
                print(f"  Línea {r['linea_id']}: {r['motivo']}")
                continue
            rep = r.get("reparto_plazo") or {}
            print(f"  Línea {r['linea_id']} {r['articulo_id']} x{r['cantidad']:g}: "
                  f"{r['fecha_propuesta']:%Y-%m-%d %H:%M} "
                  f"(margen {r['margen_dias']:+.1f} d, {r['estado']})")
            if rep:
                print(f"      plazo: proceso {rep['proceso_dias']} d · cola {rep['cola_dias']} d "
                      f"· subcontrata {rep['subcontrata_dias']} d")
        if bloque.get("fecha_conjunta"):
            print(f"  Fecha conjunta de la oferta: {bloque['fecha_conjunta']:%Y-%m-%d %H:%M}")
        imp = bloque.get("impacto")
        if imp:
            print(f"  Impacto: {imp['pedidos_afectados']} pedidos se retrasan, "
                  f"{imp['pedidos_que_incumplen']} pasarían a incumplir")




def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Ejecuta motor SCOPE-SIKNO Python referencia v6 (CTP).")
    parser.add_argument("input", help="Fichero Excel de entrada")
    parser.add_argument("output", nargs="?", help="Fichero Excel de salida (no se usa en modo CTP)")
    parser.add_argument("--ctp", action="store_true",
                        help="Consulta CTP en lugar de ejecución de producción. No escribe nada.")
    parser.add_argument("--linea", action="append", default=[], type=parse_linea,
                        metavar="ARTICULO:CANTIDAD:AAAA-MM-DD[:RUTA]",
                        help="Línea de la consulta. Repetir para una consulta masiva.")
    parser.add_argument("--salida-json", dest="salida_json",
                        help="Vuelca el resultado de la consulta a un JSON.")
    args = parser.parse_args(argv)

    # [CTP M1] Rama de simulación: no toca el modelo.
    if args.ctp:
        if not args.linea:
            parser.error("En modo --ctp hay que indicar al menos una --linea.")
        resultado = run_ctp(args.input, args.linea, args.salida_json)
        _imprimir_ctp(resultado)
        return 0 if not resultado["errores"] else 2

    if not args.output:
        parser.error("Falta el fichero de salida (o usa --ctp para una consulta).")
    outputs = run_engine(args.input, args.output)
    error_count = sum(1 for v in outputs.validaciones if v.tipo == "ERROR")
    warning_count = sum(1 for v in outputs.validaciones if v.tipo == "WARNING")
    print(f"Run ID: {outputs.run_id}")
    print(f"Plan rows: {len(outputs.plan_rows)}")
    print(f"Carga rows: {len(outputs.carga_rows)}")
    print(f"Alertas: {len(outputs.alerta_rows)}")
    print(f"Validaciones: {len(outputs.validaciones)} ({error_count} errores, {warning_count} warnings)")
    return 0 if error_count == 0 else 2

if __name__ == "__main__":
    raise SystemExit(main())
