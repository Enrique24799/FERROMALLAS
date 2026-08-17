#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera la presentación del Departamento de Planificación reutilizando
la plantilla corporativa de Grupo Industrial (cabecera, logos, tipografías
y paleta) que se emplea en la presentación del equipo de TIMC.

    python3 generar_presentacion.py

Salida: Departamento_Planificacion.pptx
"""

from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.oxml.ns import qn
from lxml import etree

PLANTILLA = "plantilla.pptx"
LOGO_NAVY = "logo_navy.png"
SALIDA = "Departamento_Planificacion.pptx"

# ---------------------------------------------------------------- paleta
NAVY = "00263A"        # azul corporativo (cabeceras, texto principal)
NAVY_DEEP = "001930"
BLUE = "98C9EB"        # azul claro corporativo
PALE = "D2DCE5"        # azul pálido
ICE = "EAF3FA"         # relleno suave de tarjetas
TEAL = "244C5A"        # acento
GREY_BG = "F5F7F8"
GREY_LINE = "D7DFE5"
MUTED = "5B6B78"
WHITE = "FFFFFF"

TITLE_FONT = "Montserrat"
BODY_FONT = "Montserrat"

# ---------------------------------------------------------------- rejilla
MX = 0.6                # margen izquierdo/derecho
CW = 13.333 - 2 * MX    # ancho útil = 12.133
TOP = 1.50              # primera línea de contenido (banda de cabecera: 0 → 1.17)
BOT = 6.45              # límite inferior (logo de pie a 6.55)

LAY_CONTENT = "2_Imagen y contenido 3"
LAY_BLANK = "Diapositiva de título 2"


# ================================================================ utilidades
def rgb(h):
    return RGBColor.from_string(h)


def set_spacing(run, pts):
    """Espaciado entre caracteres (no expuesto por python-pptx)."""
    run.font._rPr.set("spc", str(int(pts * 100)))


def _clear_bullet_elems(pPr):
    for tag in ("a:buNone", "a:buChar", "a:buAutoNum", "a:buClr", "a:buSzPct", "a:buFont"):
        for e in pPr.findall(qn(tag)):
            pPr.remove(e)


def set_no_bullet(p):
    pPr = p._p.get_or_add_pPr()
    _clear_bullet_elems(pPr)
    pPr.append(etree.SubElement(pPr, qn("a:buNone")))


def set_bullet(p, char="▪", color=NAVY, size_pct=90, indent=0.16):
    """Viñeta con sangría francesa."""
    pPr = p._p.get_or_add_pPr()
    _clear_bullet_elems(pPr)
    pPr.set("marL", str(int(indent * 914400)))
    pPr.set("indent", str(-int(indent * 914400)))
    buClr = etree.SubElement(pPr, qn("a:buClr"))
    srgb = etree.SubElement(buClr, qn("a:srgbClr"))
    srgb.set("val", color)
    buSz = etree.SubElement(pPr, qn("a:buSzPct"))
    buSz.set("val", str(int(size_pct * 1000)))
    buFont = etree.SubElement(pPr, qn("a:buFont"))
    buFont.set("typeface", "Arial")
    buChar = etree.SubElement(pPr, qn("a:buChar"))
    buChar.set("char", char)


def fill_tf(tf, items, default_align=PP_ALIGN.LEFT):
    """items: lista de párrafos. Cada uno es un dict con texto o con 'runs'."""
    for i, it in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = it.get("align", default_align)
        p.line_spacing = it.get("line_spacing", 1.05)
        if "space_after" in it:
            p.space_after = Pt(it["space_after"])
        if "space_before" in it:
            p.space_before = Pt(it["space_before"])
        runs = it.get("runs", [it])
        for spec in runs:
            r = p.add_run()
            r.text = spec.get("text", "")
            f = r.font
            f.name = spec.get("font", BODY_FONT)
            f.size = Pt(spec.get("size", 11))
            f.bold = spec.get("bold", False)
            f.italic = spec.get("italic", False)
            f.color.rgb = rgb(spec.get("color", NAVY))
            if spec.get("spc"):
                set_spacing(r, spec["spc"])
        if it.get("bullet"):
            set_bullet(p, color=it.get("bullet_color", BLUE))
        else:
            set_no_bullet(p)


def textbox(slide, x, y, w, h, items, anchor=MSO_ANCHOR.TOP, align=PP_ALIGN.LEFT):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.auto_size = MSO_AUTO_SIZE.NONE
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    fill_tf(tf, items, align)
    return tb


def rect(slide, x, y, w, h, fill=None, line=None, line_w=1.0, radius=None):
    shp = MSO_SHAPE.ROUNDED_RECTANGLE if radius is not None else MSO_SHAPE.RECTANGLE
    sh = slide.shapes.add_shape(shp, Inches(x), Inches(y), Inches(w), Inches(h))
    if radius is not None:
        sh.adjustments[0] = radius
    if fill:
        sh.fill.solid()
        sh.fill.fore_color.rgb = rgb(fill)
    else:
        sh.fill.background()
    if line:
        sh.line.color.rgb = rgb(line)
        sh.line.width = Pt(line_w)
    else:
        sh.line.fill.background()
    sh.shadow.inherit = False
    sh.text_frame.word_wrap = True
    return sh


def circle(slide, x, y, d, fill, text=None, color=WHITE, size=12, font=None):
    sh = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(d), Inches(d))
    sh.fill.solid()
    sh.fill.fore_color.rgb = rgb(fill)
    sh.line.fill.background()
    sh.shadow.inherit = False
    tf = sh.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    if text:
        fill_tf(tf, [{"text": text, "size": size, "bold": True, "color": color,
                      "font": font or TITLE_FONT, "align": PP_ALIGN.CENTER}])
    return sh


def pill(slide, x, y, w, h, text, fill=BLUE, color=NAVY, size=8.5):
    sh = rect(slide, x, y, w, h, fill=fill, radius=0.5)
    tf = sh.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    fill_tf(tf, [{"text": text, "size": size, "bold": True, "color": color,
                  "align": PP_ALIGN.CENTER, "spc": 0.6}])
    return sh


def kicker(slide, x, y, w, text, color=TEAL, size=9):
    return textbox(slide, x, y, w, 0.22,
                   [{"text": text.upper(), "size": size, "bold": True, "color": color, "spc": 1.2}])


def vertical_label(slide, x, y, w, h, text, color=MUTED, size=8.5):
    """Etiqueta con texto girado 270º (ejes del DAFO)."""
    tb = textbox(slide, x, y, w, h, [{"text": text.upper(), "size": size, "bold": True,
                                      "color": color, "spc": 1.2, "align": PP_ALIGN.CENTER}],
                 anchor=MSO_ANCHOR.MIDDLE)
    tb.text_frame._bodyPr.set("vert", "vert270")
    return tb


# ================================================================ diapositivas base
def get_layout(prs, name):
    for master in prs.slide_masters:
        for lay in master.slide_layouts:
            if lay.name == name:
                return lay
    raise KeyError(name)


def content_slide(prs, title, tag=None):
    """Diapositiva con la cabecera corporativa (banda azul marino + logos)."""
    slide = prs.slides.add_slide(get_layout(prs, LAY_CONTENT))
    ph = slide.shapes.title
    ph.left, ph.top, ph.width, ph.height = Inches(MX), Inches(0.16), Inches(7.4), Inches(0.8)
    tf = ph.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    fill_tf(tf, [{"text": title, "size": 23, "bold": True, "color": WHITE, "font": TITLE_FONT}])
    if tag:
        pill(slide, 8.05, 0.34, 2.45, 0.36, tag)
    return slide


def divider_slide(prs, number, title, subtitle):
    """Separador de sección: panel azul claro + panel azul marino (como la portada)."""
    slide = prs.slides.add_slide(get_layout(prs, LAY_BLANK))
    rect(slide, 0, 0, 7.36, 7.5, fill=BLUE)
    rect(slide, 7.36, 0, 4.95, 7.5, fill=NAVY)
    rect(slide, 12.31, 0, 1.03, 7.5, fill=PALE)
    slide.shapes.add_picture(LOGO_NAVY, Inches(0.95), Inches(1.20), height=Inches(1.02))
    circle(slide, 0.95, 3.05, 0.78, NAVY, text=number, color=BLUE, size=20)
    textbox(slide, 0.95, 4.12, 5.9, 1.0,
            [{"text": title, "size": 34, "bold": True, "color": NAVY, "font": TITLE_FONT,
              "line_spacing": 1.0}])
    textbox(slide, 0.95, 5.12, 5.9, 0.6,
            [{"text": subtitle, "size": 13.5, "color": TEAL, "italic": True}])
    return slide


def page_number(slide, n):
    textbox(slide, 11.4, 6.62, 1.33, 0.28,
            [{"text": str(n), "size": 9, "color": "9AA9B4", "align": PP_ALIGN.RIGHT}])


# ================================================================ bloques reutilizables
def card(slide, x, y, w, h, fill=GREY_BG, line=GREY_LINE, radius=0.045):
    return rect(slide, x, y, w, h, fill=fill, line=line, line_w=0.75, radius=radius)


def bullet_items(texts, size=10.5, color=NAVY, space_after=7, bullet_color=BLUE):
    return [{"text": t, "size": size, "color": color, "bullet": True,
             "bullet_color": bullet_color, "space_after": space_after,
             "line_spacing": 1.08} for t in texts]


def role_slide(prs, n, page, titulo, rol_en, rol_es, proposito, interlocutores,
               funciones, alcance):
    slide = content_slide(prs, titulo)

    # --- panel izquierdo azul marino
    px, pw = MX, 4.25
    rect(slide, px, TOP, pw, BOT - TOP, fill=NAVY, radius=0.03)
    circle(slide, px + 0.32, TOP + 0.32, 0.62, BLUE, text=str(n), color=NAVY, size=17)
    textbox(slide, px + 0.32, TOP + 1.12, pw - 0.64, 0.5,
            [{"text": rol_en, "size": 20, "bold": True, "color": WHITE, "font": TITLE_FONT}])
    textbox(slide, px + 0.32, TOP + 1.62, pw - 0.64, 0.5,
            [{"text": rol_es, "size": 11, "color": BLUE, "line_spacing": 1.1}])
    kicker(slide, px + 0.32, TOP + 2.28, pw - 0.64, "Propósito", color=BLUE)
    textbox(slide, px + 0.32, TOP + 2.56, pw - 0.64, 1.5,
            [{"text": proposito, "size": 10.5, "color": "DCE7EF", "line_spacing": 1.15}])
    kicker(slide, px + 0.32, TOP + 3.92, pw - 0.64, "Interlocutores", color=BLUE)
    textbox(slide, px + 0.32, TOP + 4.20, pw - 0.64, 0.7,
            [{"text": interlocutores, "size": 10, "color": "DCE7EF", "line_spacing": 1.15}])

    # --- funciones (el interlineado se reparte según el número de funciones)
    cx = px + pw + 0.35
    cwid = 13.333 - MX - cx - 0.15
    espaciado = {6: 20, 7: 8, 8: 11}.get(len(funciones), 10)
    kicker(slide, cx, TOP + 0.02, cwid, "Funciones")
    textbox(slide, cx, TOP + 0.34, cwid, 3.35,
            bullet_items(funciones, space_after=espaciado))

    # --- alcance
    ay = BOT - 1.28
    card(slide, cx, ay, cwid + 0.15, 1.28, fill=ICE, line=BLUE)
    kicker(slide, cx + 0.26, ay + 0.18, cwid - 0.5, "Alcance y autonomía", color=TEAL)
    textbox(slide, cx + 0.26, ay + 0.46, cwid - 0.37, 0.72,
            [{"text": alcance, "size": 10, "color": NAVY, "line_spacing": 1.15}])
    page_number(slide, page)
    return slide


def meeting_card(slide, x, y, w, h, titulo, dur, filas, objetivo, resultado, destacado=False):
    fill = NAVY if destacado else GREY_BG
    line = NAVY if destacado else GREY_LINE
    tcol = WHITE if destacado else NAVY
    mcol = BLUE if destacado else TEAL
    bcol = "DCE7EF" if destacado else NAVY
    card(slide, x, y, w, h, fill=fill, line=line)
    pad = 0.28
    textbox(slide, x + pad, y + 0.26, w - 2 * pad, 0.6,
            [{"text": titulo, "size": 15, "bold": True, "color": tcol, "font": TITLE_FONT,
              "line_spacing": 1.05}])
    pill(slide, x + pad, y + 0.92, 1.28, 0.30, dur,
         fill=BLUE if not destacado else "0E4763", color=NAVY if not destacado else BLUE)
    yy = y + 1.42
    for etiqueta, valor in filas:
        textbox(slide, x + pad, yy, w - 2 * pad, 0.2,
                [{"text": etiqueta.upper(), "size": 8, "bold": True, "color": mcol, "spc": 1.0}])
        textbox(slide, x + pad, yy + 0.20, w - 2 * pad, 0.46,
                [{"text": valor, "size": 10, "color": bcol, "line_spacing": 1.1}])
        yy += 0.74
    textbox(slide, x + pad, yy, w - 2 * pad, 0.2,
            [{"text": "OBJETIVO", "size": 8, "bold": True, "color": mcol, "spc": 1.0}])
    textbox(slide, x + pad, yy + 0.20, w - 2 * pad, 0.95,
            [{"text": objetivo, "size": 10, "color": bcol, "line_spacing": 1.12}])
    textbox(slide, x + pad, y + h - 0.72, w - 2 * pad, 0.2,
            [{"text": "RESULTADO", "size": 8, "bold": True, "color": mcol, "spc": 1.0}])
    textbox(slide, x + pad, y + h - 0.52, w - 2 * pad, 0.45,
            [{"text": resultado, "size": 9.5, "italic": True, "color": bcol, "line_spacing": 1.1}])


def dafo_grid(slide, contenidos, prompt_style=False):
    """2x2 del DAFO con ejes interno/externo y positivo/negativo."""
    x1, x2 = 1.28, 7.05
    w = 5.7
    y1, y2 = 1.92, 4.10
    h = 2.02
    textbox(slide, x1, 1.60, w, 0.26,
            [{"text": "POSITIVO", "size": 8.5, "bold": True, "color": MUTED, "spc": 1.2,
              "align": PP_ALIGN.CENTER}])
    textbox(slide, x2, 1.60, w, 0.26,
            [{"text": "NEGATIVO", "size": 8.5, "bold": True, "color": MUTED, "spc": 1.2,
              "align": PP_ALIGN.CENTER}])
    vertical_label(slide, MX, y1, 0.55, h, "Interno")
    vertical_label(slide, MX, y2, 0.55, h, "Externo")

    cuadrantes = [
        ("F", "Fortalezas", x1, y1, ICE, NAVY),
        ("D", "Debilidades", x2, y1, GREY_BG, TEAL),
        ("O", "Oportunidades", x1, y2, ICE, NAVY),
        ("A", "Amenazas", x2, y2, GREY_BG, TEAL),
    ]
    for letra, nombre, x, y, fill, badge in cuadrantes:
        card(slide, x, y, w, h, fill=fill, line=BLUE if fill == ICE else GREY_LINE)
        circle(slide, x + 0.26, y + 0.24, 0.42, badge, text=letra, color=WHITE, size=13)
        textbox(slide, x + 0.80, y + 0.30, w - 1.1, 0.3,
                [{"text": nombre, "size": 13, "bold": True, "color": NAVY, "font": TITLE_FONT}])
        cuerpo = contenidos[letra]
        if prompt_style:
            items = [{"text": cuerpo, "size": 10, "italic": True, "color": MUTED,
                      "line_spacing": 1.2}]
        else:
            items = bullet_items(cuerpo, size=10, space_after=6)
        textbox(slide, x + 0.28, y + 0.82, w - 0.56, h - 1.05, items)


# ================================================================ construcción
def main():
    prs = Presentation(PLANTILLA)

    # --- conservar sólo portada (0) y cierre corporativo (22)
    sld_id_lst = prs.slides._sldIdLst
    originales = list(sld_id_lst)
    for i, sld_id in enumerate(originales):
        if i not in (0, 22):
            prs.part.drop_rel(sld_id.rId)
            sld_id_lst.remove(sld_id)

    # ------------------------------------------------------------ 1. Portada
    portada = prs.slides[0]
    for sh in portada.shapes:
        if sh.has_text_frame and "Tecnología" in sh.text_frame.text:
            sh.top, sh.height = Inches(4.85), Inches(1.8)
            tf = sh.text_frame
            tf.clear()
            fill_tf(tf, [
                {"text": "Departamento de Planificación", "size": 33, "bold": True,
                 "color": NAVY, "font": TITLE_FONT, "line_spacing": 1.05, "space_after": 8},
                {"text": "Estructura, roles y modelo de trabajo", "size": 15,
                 "color": TEAL, "italic": True},
            ])

    # ------------------------------------------------------------ 2. Introducción
    s = content_slide(prs, "El departamento en una página")
    kicker(s, MX, TOP, 6.4, "Quiénes somos")
    textbox(s, MX, TOP + 0.30, 6.35, 3.2, [
        {"text": "El Departamento de Planificación es un equipo transversal al servicio de "
                 "todas las plantas. No sustituye a la planificación de cada centro: la "
                 "ordena, la sostiene y la mejora.",
         "size": 12, "color": NAVY, "line_spacing": 1.25, "space_after": 12},
        {"text": "Hoy cada planta ha resuelto su planificación como ha podido: criterios "
                 "distintos, herramientas distintas y mucho conocimiento que vive en las "
                 "personas y no en el proceso. El resultado son incidencias que se repiten, "
                 "decisiones difíciles de comparar entre plantas y trabajo manual que no "
                 "aporta valor.",
         "size": 12, "color": NAVY, "line_spacing": 1.25},
    ])
    cy = 4.98
    card(s, MX, cy, 6.35, 1.47, fill=ICE, line=BLUE)
    textbox(s, MX + 0.30, cy + 0.22, 5.75, 1.05,
            [{"text": "Este equipo existe para cerrar esa brecha: un interlocutor único que "
                      "entiende el negocio, diseña la solución, la construye y responde de "
                      "ella.",
              "size": 12.5, "bold": True, "color": NAVY, "font": TITLE_FONT,
              "line_spacing": 1.22}], anchor=MSO_ANCHOR.MIDDLE)
    pilares = [
        ("Transversal a todas las plantas",
         "Un mismo criterio de planificación para todos los centros, respetando lo que hace "
         "única a cada planta."),
        ("Negocio y tecnología en el mismo equipo",
         "Quien entiende el proceso productivo y quien lo lleva a sistema trabajan juntos, "
         "no en cadena."),
        ("Orientado a resultados medibles",
         "Cada iniciativa nace con un impacto estimado y se cierra con un impacto verificado."),
    ]
    px, pw = 7.35, 5.38
    yy = TOP
    for i, (t, d) in enumerate(pilares, 1):
        card(s, px, yy, pw, 1.52)
        circle(s, px + 0.28, yy + 0.30, 0.44, NAVY, text=str(i), size=12)
        textbox(s, px + 0.88, yy + 0.30, pw - 1.18, 0.44,
                [{"text": t, "size": 12, "bold": True, "color": NAVY, "font": TITLE_FONT,
                  "line_spacing": 1.05}])
        textbox(s, px + 0.88, yy + 0.86, pw - 1.18, 0.55,
                [{"text": d, "size": 10, "color": MUTED, "line_spacing": 1.15}])
        yy += 1.72
    page_number(s, 2)

    # ------------------------------------------------------------ 3. Objetivo
    s = content_slide(prs, "Nuestro objetivo")
    rect(s, MX, TOP, CW, 0.92, fill=NAVY, radius=0.06)
    textbox(s, MX + 0.4, TOP + 0.14, CW - 0.8, 0.7,
            [{"text": "Que planificar signifique lo mismo en todas las plantas: mismo proceso, "
                      "misma calidad del dato y la misma capacidad de anticiparse.",
              "size": 13.5, "bold": True, "color": WHITE, "font": TITLE_FONT,
              "line_spacing": 1.15}], anchor=MSO_ANCHOR.MIDDLE)
    ejes = [
        ("Estandarizar y optimizar el proceso de planificación",
         "Mapear cómo planifica realmente cada planta, detectar desviaciones y converger hacia "
         "un modelo común que respete las particularidades productivas de cada centro."),
        ("Identificar y eliminar lo que no aporta",
         "Detectar malas prácticas, tareas manuales repetidas y procesos no optimizados, y "
         "sustituirlos por soluciones estables, documentadas y automatizadas."),
        ("Resolver las incidencias de las plantas con trazabilidad",
         "Canal único de entrada, priorización con criterio, resolución en plazo y análisis de "
         "la causa raíz para que la misma incidencia no vuelva a aparecer."),
        ("Mejorar la comunicación con el resto de áreas",
         "Que Producción, Calidad, Logística, Compras y Comercial sepan a quién dirigirse, en "
         "qué plazo tendrán respuesta y cómo les afecta cada cambio."),
        ("Medir el impacto de lo que hacemos",
         "Cada proyecto nace con un ahorro estimado y se cierra con un ahorro verificado: lo "
         "que no se mide no se puede defender ni repetir."),
    ]
    yy = TOP + 1.14
    for i, (t, d) in enumerate(ejes, 1):
        circle(s, MX, yy + 0.02, 0.40, NAVY, text=str(i), size=11.5)
        textbox(s, MX + 0.58, yy, CW - 0.98, 0.26,
                [{"text": t, "size": 11.5, "bold": True, "color": NAVY, "font": TITLE_FONT}])
        textbox(s, MX + 0.58, yy + 0.28, CW - 0.98, 0.42,
                [{"text": d, "size": 10, "color": MUTED, "line_spacing": 1.12}])
        yy += 0.80
    page_number(s, 3)

    # ------------------------------------------------------------ 4. Separador
    divider_slide(prs, "01", "Roles del equipo", "Funciones y alcance de cada perfil")

    # ------------------------------------------------------------ 5. Estructura
    s = content_slide(prs, "Estructura del equipo")
    roles = [
        ("Rol 1", "Functional Lead", "Business Partner de Planificación",
         "El puente entre el negocio y el equipo. Traduce la necesidad de cada planta en un "
         "diseño ejecutable y responde del resultado.",
         ["Negocio", "Diseño", "Prioridades"]),
        ("Rol 2", "Technical Lead", "Responsable Técnico y de Entrega",
         "El garante técnico. Asegura que lo que se construye es sólido, seguro de desplegar "
         "y sostenible en el tiempo.",
         ["Arquitectura", "Calidad", "Despliegue"]),
        ("Rol 3", "Solution Developer", "Desarrollador de Soluciones de Planificación",
         "El motor de ejecución. Convierte el diseño en solución real, con estimaciones "
         "fiables y calidad contrastada.",
         ["Desarrollo", "Estimación", "Pruebas"]),
    ]
    cwid = (CW - 2 * 0.32) / 3
    for i, (badge, en, es, desc, focos) in enumerate(roles):
        x = MX + i * (cwid + 0.32)
        h = 3.95
        card(s, x, TOP, cwid, h, fill=NAVY if i == 0 else GREY_BG,
             line=NAVY if i == 0 else GREY_LINE)
        tcol = WHITE if i == 0 else NAVY
        dcol = "DCE7EF" if i == 0 else MUTED
        pill(s, x + 0.3, TOP + 0.3, 0.92, 0.30, badge,
             fill=BLUE if i == 0 else NAVY, color=NAVY if i == 0 else WHITE)
        textbox(s, x + 0.3, TOP + 0.78, cwid - 0.6, 0.4,
                [{"text": en, "size": 17, "bold": True, "color": tcol, "font": TITLE_FONT}])
        textbox(s, x + 0.3, TOP + 1.22, cwid - 0.6, 0.5,
                [{"text": es, "size": 10.5, "color": BLUE if i == 0 else TEAL,
                  "line_spacing": 1.12}])
        textbox(s, x + 0.3, TOP + 1.92, cwid - 0.6, 1.1,
                [{"text": desc, "size": 10.5, "color": dcol, "line_spacing": 1.2}])
        fy = TOP + h - 0.92
        textbox(s, x + 0.3, fy, cwid - 0.6, 0.2,
                [{"text": "FOCO", "size": 8, "bold": True,
                  "color": BLUE if i == 0 else TEAL, "spc": 1.0}])
        textbox(s, x + 0.3, fy + 0.24, cwid - 0.6, 0.5,
                [{"text": "  ·  ".join(focos), "size": 10, "bold": True, "color": tcol}])
    fy = TOP + 4.20
    card(s, MX, fy, CW, 0.78, fill=ICE, line=BLUE)
    textbox(s, MX + 0.32, fy + 0.14, CW - 0.64, 0.5,
            [{"runs": [
                {"text": "Cómo encajan:  ", "size": 10.5, "bold": True, "color": TEAL},
                {"text": "el Rol 1 acuerda con el BT de cada planta qué se hace y con qué "
                         "prioridad y lo traduce en diseño;  el Rol 3 lo construye y estima el "
                         "esfuerzo;  el Rol 2 valida técnicamente y decide cuándo puede salir a "
                         "producción.", "size": 10.5, "color": NAVY}],
              "line_spacing": 1.15}], anchor=MSO_ANCHOR.MIDDLE)
    page_number(s, 5)

    # ------------------------------------------------------------ 6-8. Roles
    role_slide(
        prs, 1, 6, "Rol 1 · Functional Lead", "Functional Lead",
        "Business Partner de Planificación",
        "Ser el interlocutor único con el BT de cada planta y garantizar que lo que el equipo "
        "construye responde a una necesidad real de negocio, priorizada, planificada y medida.",
        "BT de cada planta  ·  Responsables de Producción, Calidad y Logística  ·  "
        "Dirección  ·  Equipo de Planificación",
        [
            "Interlocución con el BT de cada planta: recoge, cuestiona y ordena la demanda.",
            "Conocimiento end-to-end del proceso de negocio y de la implicación que cualquier "
            "cambio tiene sobre los procesos adyacentes.",
            "Coordinación con el BT de las prioridades de negocio, con un criterio común entre "
            "plantas.",
            "Coordinación de plazos, recursos y entregables de los distintos proyectos y mejoras.",
            "Identificación de malas prácticas y de procesos no optimizados dentro del proceso "
            "de planificación.",
            "Cálculo y defensa del ahorro de cada proyecto: estimado antes de arrancar y "
            "verificado al cierre.",
            "Diseño funcional de las soluciones: define el qué y el para qué que el equipo "
            "va a construir.",
            "Coordinación del equipo: reparte el trabajo, desbloquea y valida el entregable.",
        ],
        "Decide qué entra en la semana y con qué prioridad  ·  Valida el entregable antes de su "
        "paso a producción  ·  Es el interlocutor formal con el BT  ·  No asume la ejecución "
        "técnica del desarrollo.")

    role_slide(
        prs, 2, 7, "Rol 2 · Technical Lead", "Technical Lead",
        "Responsable Técnico y de Entrega",
        "Garantizar que lo que el equipo construye es técnicamente sólido, seguro de desplegar "
        "y sostenible. Perfil híbrido: gestiona la parte técnica del equipo y también programa.",
        "Functional Lead  ·  Desarrolladores  ·  Sistemas e IT corporativo  ·  "
        "Proveedores tecnológicos",
        [
            "Coordinación de las subidas a producción: ventana, orden, plan de vuelta atrás y "
            "comunicación a las plantas afectadas.",
            "Verificación de que las pruebas se realizan en entornos de desarrollo controlados "
            "y nunca sobre producción.",
            "Garantía de que se siguen los procedimientos indicados: control de versiones, "
            "documentación, revisión de código y evidencias de prueba.",
            "Revisión del uso correcto de las nuevas tecnologías: que se empleen bien y allí "
            "donde realmente aportan.",
            "Búsqueda y evaluación de nuevas tecnologías que puedan ayudar al equipo, con "
            "prueba de concepto previa a su adopción.",
            "Soporte técnico al equipo y resolución de las dudas de desarrollo.",
            "Desarrollo directo de los componentes de mayor complejidad técnica.",
        ],
        "Última palabra en las decisiones técnicas  ·  Puede detener un paso a producción que no "
        "cumpla los criterios  ·  Define el estándar técnico del departamento  ·  No fija las "
        "prioridades de negocio.")

    role_slide(
        prs, 3, 8, "Rol 3 · Solution Developer", "Solution Developer",
        "Desarrollador de Soluciones de Planificación",
        "Convertir el diseño funcional en una solución real, con calidad contrastada y con "
        "plazos fiables porque nacen de su propia estimación.",
        "Functional Lead (el qué)  ·  Technical Lead (el cómo)  ·  Resto del equipo de "
        "desarrollo",
        [
            "Análisis inicial de cada tarea y estimación del tiempo necesario: es la base sobre "
            "la que el equipo establece sus plazos.",
            "Ejecución de las tareas definidas por el Functional Lead, llevando a la práctica "
            "el diseño planteado.",
            "Pruebas en entorno de desarrollo y aportación de evidencias antes de solicitar el "
            "paso a producción.",
            "Documentación de lo construido, de forma que sea mantenible por cualquier miembro "
            "del equipo.",
            "Aviso temprano de cualquier desviación sobre lo estimado, en cuanto se detecta y "
            "no al cierre de la tarea.",
            "Propuesta de mejoras sobre el diseño desde el criterio de viabilidad técnica.",
        ],
        "Responsable de la calidad de su entrega y del cumplimiento de su estimación  ·  Escala "
        "las dudas funcionales al Rol 1 y las técnicas al Rol 2  ·  No decide prioridades ni "
        "fechas de despliegue.")

    # ------------------------------------------------------------ 9. Separador
    divider_slide(prs, "02", "Modelo de trabajo", "Reuniones, cadencia y toma de decisiones")

    # ------------------------------------------------------------ 10. Reuniones de ejecución
    s = content_slide(prs, "Reuniones de ejecución")
    cwid = (CW - 2 * 0.30) / 3
    h = 4.95
    meeting_card(s, MX, TOP, cwid, h, "Weekly Funcional", "1 hora",
                 [("Participantes", "Rol 1 · Functional Leads"),
                  ("Frecuencia", "Semanal")],
                 "Definir la semana de trabajo del equipo: qué entra, con qué prioridad y con "
                 "qué compromiso de plazo, a partir de la demanda acordada con el BT.",
                 "Semana cerrada y comunicada al equipo.", destacado=True)
    meeting_card(s, MX + cwid + 0.30, TOP, cwid, h, "Weekly Técnica", "1 hora",
                 [("Participantes", "Rol 2 y Rol 3"),
                  ("Frecuencia", "Semanal")],
                 "Resolver las dudas de aspecto técnico, revisar el enfoque de las tareas "
                 "abiertas y acordar criterios comunes de desarrollo.",
                 "Decisiones técnicas tomadas y bloqueos escalados.")
    meeting_card(s, MX + 2 * (cwid + 0.30), TOP, cwid, h, "Daily", "15 min",
                 [("Participantes", "Todos los roles"),
                  ("Frecuencia", "Diaria, salvo el día de las weeklies")],
                 "Revisar los avances del día anterior, plantear el trabajo del día y sacar a "
                 "la luz cualquier duda o bloqueo, sea del tipo que sea.",
                 "Bloqueos identificados y con responsable.")
    page_number(s, 10)

    # ------------------------------------------------------------ 11. Semana tipo
    s = content_slide(prs, "La semana del equipo")
    textbox(s, MX, TOP, CW, 0.3,
            [{"text": "Propuesta de calendario: las weeklies se concentran en lunes y el resto "
                      "de días arrancan con la daily.",
              "size": 11, "italic": True, "color": MUTED}])
    dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"]
    gap = 0.22
    dw = (CW - 4 * gap) / 5
    top_grid = TOP + 0.52
    for i, dia in enumerate(dias):
        x = MX + i * (dw + gap)
        textbox(s, x, top_grid, dw, 0.28,
                [{"text": dia, "size": 11.5, "bold": True, "color": NAVY, "font": TITLE_FONT,
                  "align": PP_ALIGN.CENTER}])
        card(s, x, top_grid + 0.34, dw, 3.00, fill=WHITE, line=GREY_LINE)
        if i == 0:
            bloques = [("Weekly Funcional", "1 h · Rol 1", NAVY, WHITE, BLUE),
                       ("Weekly Técnica", "1 h · Rol 2 + Rol 3", TEAL, WHITE, BLUE)]
        else:
            bloques = [("Daily", "15 min · Todo el equipo", ICE, NAVY, TEAL)]
        by = top_grid + 0.52
        for nombre, detalle, fill, tcol, scol in bloques:
            bh = 1.12
            rect(s, x + 0.16, by, dw - 0.32, bh, fill=fill,
                 line=BLUE if fill == ICE else None, radius=0.08)
            textbox(s, x + 0.28, by + 0.22, dw - 0.56, 0.5,
                    [{"text": nombre, "size": 11, "bold": True, "color": tcol,
                      "font": TITLE_FONT, "line_spacing": 1.05, "align": PP_ALIGN.CENTER}])
            textbox(s, x + 0.28, by + 0.70, dw - 0.56, 0.34,
                    [{"text": detalle, "size": 8.5, "color": scol, "line_spacing": 1.1,
                      "align": PP_ALIGN.CENTER}])
            by += bh + 0.16
    fy = top_grid + 3.58
    card(s, MX, fy, CW, 0.85, fill=ICE, line=BLUE)
    textbox(s, MX + 0.32, fy + 0.14, CW - 0.64, 0.6,
            [{"runs": [
                {"text": "Fuera del ritmo semanal:  ", "size": 10.5, "bold": True,
                 "color": TEAL},
                {"text": "Comité de Departamento (mensual · Rol 1 + Rol 2)  ·  Reunión "
                         "individual 1:1 (trimestral · Rol 1 con cada persona).",
                 "size": 10.5, "color": NAVY}], "line_spacing": 1.15}],
            anchor=MSO_ANCHOR.MIDDLE)
    page_number(s, 11)

    # ------------------------------------------------------------ 12. Gobierno
    s = content_slide(prs, "Reuniones de seguimiento y desarrollo", tag="Cadencia a validar")
    bloques = [
        (MX, "Comité de Departamento", "Mensual", "60 – 90 min", "Rol 1 + Rol 2",
         ["Hacia dónde va el departamento: objetivos del trimestre y encaje con la estrategia "
          "de cada planta.",
          "Puntos de mejora del propio equipo: qué no está funcionando y por qué.",
          "Cambios que deban plantearse en procesos, herramientas o forma de trabajar.",
          "Revisión de carga, capacidad y necesidades de refuerzo.",
          "Decisiones que, por alcance o impacto, no caben en una weekly."],
         "Mensual, en la primera semana del mes. Con menor frecuencia las decisiones "
         "estructurales se acumulan y acaban resolviéndose en la weekly, que no es su sitio.",
         "Acta breve con decisiones, responsable y fecha."),
        (MX + CW / 2 + 0.18, "Reunión individual 1:1", "Trimestral", "45 – 60 min",
         "Rol 1 con cada persona",
         ["Inquietudes, encaje en el equipo y clima de trabajo.",
          "Carga real de trabajo y expectativas.",
          "Plan de desarrollo: qué competencias quiere y debe reforzar para cumplir mejor el "
          "objetivo de su rol.",
          "Recorrido profesional a medio plazo dentro del departamento.",
          "Feedback en las dos direcciones."],
         "Trimestral como mínimo. Si el equipo crece o hay cambios relevantes, conviene pasar "
         "a bimensual. No se habla de tareas: se habla de la persona.",
         "Plan de desarrollo individual actualizado y compromisos concretos."),
    ]
    bw = CW / 2 - 0.18
    for x, titulo, frec, dur, quien, temas, reco, salida in bloques:
        card(s, x, TOP, bw, BOT - TOP, fill=WHITE, line=GREY_LINE)
        pad = 0.32
        textbox(s, x + pad, TOP + 0.28, bw - 2 * pad, 0.4,
                [{"text": titulo, "size": 16, "bold": True, "color": NAVY, "font": TITLE_FONT}])
        pill(s, x + pad, TOP + 0.78, 1.15, 0.30, frec, fill=NAVY, color=WHITE)
        pill(s, x + pad + 1.25, TOP + 0.78, 1.25, 0.30, dur)
        pill(s, x + pad + 2.60, TOP + 0.78, 2.35, 0.30, quien, fill=GREY_BG, color=TEAL)
        kicker(s, x + pad, TOP + 1.32, bw - 2 * pad, "Qué se trata")
        textbox(s, x + pad, TOP + 1.60, bw - 2 * pad, 1.82,
                bullet_items(temas, size=10, space_after=6))
        ry = TOP + 3.50
        card(s, x + pad, ry, bw - 2 * pad, 0.90, fill=ICE, line=BLUE)
        textbox(s, x + pad + 0.20, ry + 0.13, bw - 2 * pad - 0.4, 0.66,
                [{"runs": [{"text": "Recomendación:  ", "size": 9.5, "bold": True, "color": TEAL},
                           {"text": reco, "size": 9.5, "color": NAVY}], "line_spacing": 1.15}])
        textbox(s, x + pad, ry + 1.00, bw - 2 * pad, 0.2,
                [{"text": "RESULTADO", "size": 8, "bold": True, "color": TEAL, "spc": 1.0}])
        textbox(s, x + pad, ry + 1.20, bw - 2 * pad, 0.25,
                [{"text": salida, "size": 9.5, "italic": True, "color": NAVY,
                  "line_spacing": 1.1}])
    page_number(s, 12)

    # ------------------------------------------------------------ 13. Separador
    divider_slide(prs, "03", "Desarrollo de personas",
                  "Plan individual de desarrollo y análisis DAFO")

    # ------------------------------------------------------------ 14. Plan de desarrollo
    s = content_slide(prs, "Plan de desarrollo individual")
    preguntas = ["¿Dónde estamos?", "¿En qué somos buenos?", "¿Dónde queremos crecer?",
                 "¿Qué necesitamos?"]
    qw = (CW - 3 * 0.20) / 4
    for i, q in enumerate(preguntas):
        x = MX + i * (qw + 0.20)
        pill(s, x, TOP, qw, 0.38, q, fill=ICE, color=NAVY, size=10)
    hcols = [("0 – 3 meses", "Integración"), ("3 – 6 meses", "Autonomía"),
             ("6 – 12 meses", "Especialización")]
    lw = 2.30
    gap = 0.16
    colw = (CW - lw - 3 * gap) / 3
    hy = TOP + 0.60
    for i, (h1, h2) in enumerate(hcols):
        x = MX + lw + gap + i * (colw + gap)
        textbox(s, x, hy, colw, 0.42,
                [{"runs": [{"text": h1 + "   ", "size": 11, "bold": True, "color": NAVY,
                            "font": TITLE_FONT},
                           {"text": h2, "size": 10, "italic": True, "color": TEAL}]}])
    filas = [
        ("Functional Lead", "Rol 1", NAVY, [
            "Inmersión en el proceso de planificación de cada planta y mapa de interlocutores "
            "con el BT.",
            "Lidera la priorización con el BT y el diseño funcional sin supervisión.",
            "Modelo común entre plantas y cartera de proyectos con ahorro verificado."]),
        ("Technical Lead", "Rol 2", TEAL, [
            "Define y publica los procedimientos de desarrollo, pruebas y paso a producción.",
            "Automatiza el despliegue y consolida la revisión de código como práctica del "
            "equipo.",
            "Hoja de ruta tecnológica del departamento y plan de formación del equipo."]),
        ("Solution Developer", "Rol 3", "3E6E80", [
            "Formación en el negocio y en el stack técnico; primeras tareas acompañadas.",
            "Estimación fiable y entrega autónoma de tareas de complejidad media.",
            "Especialización en un área y capacidad de proponer diseño técnico."]),
    ]
    ry = hy + 0.40
    rh = 1.10
    for nombre, badge, color, celdas in filas:
        rect(s, MX, ry, lw, rh, fill=color, radius=0.05)
        textbox(s, MX + 0.24, ry + 0.24, lw - 0.48, 0.24,
                [{"text": badge.upper(), "size": 8, "bold": True, "color": BLUE, "spc": 1.0}])
        textbox(s, MX + 0.24, ry + 0.50, lw - 0.48, 0.5,
                [{"text": nombre, "size": 12.5, "bold": True, "color": WHITE,
                  "font": TITLE_FONT, "line_spacing": 1.05}])
        for i, txt in enumerate(celdas):
            x = MX + lw + gap + i * (colw + gap)
            card(s, x, ry, colw, rh)
            textbox(s, x + 0.22, ry + 0.19, colw - 0.44, rh - 0.38,
                    [{"text": txt, "size": 10, "color": NAVY, "line_spacing": 1.18}])
        ry += rh + 0.13
    fy = ry + 0.04
    textbox(s, MX, fy, CW, 0.4,
            [{"runs": [{"text": "Seguimiento:  ", "size": 10, "bold": True, "color": TEAL},
                       {"text": "el plan se revisa y se actualiza en la reunión individual "
                                "trimestral, apoyado en el DAFO de cada persona.",
                        "size": 10, "color": MUTED}]}])
    page_number(s, 14)

    # ------------------------------------------------------------ 15. DAFO metodología
    s = content_slide(prs, "Análisis DAFO individual")
    dafo_grid(s, {
        "F": "Qué domina hoy, en qué es referencia para el equipo y qué palancas propias "
             "conviene aprovechar más.",
        "D": "Qué le frena hoy: conocimientos, herramientas o hábitos de trabajo sobre los "
             "que necesita apoyo o formación.",
        "O": "Qué puede asumir a corto plazo si se le da recorrido: nuevas responsabilidades, "
             "proyectos o tecnologías.",
        "A": "Qué factores externos pueden condicionar su desempeño: carga puntual, "
             "dependencias, cambios de alcance o rotación.",
    }, prompt_style=True)
    textbox(s, 1.28, 6.22, 11.47, 0.30,
            [{"runs": [{"text": "Cómo se usa:  ", "size": 10, "bold": True, "color": TEAL},
                       {"text": "cada persona tendrá su propio DAFO. Se elabora de forma "
                                "conjunta en la reunión individual y de él sale su plan de "
                                "desarrollo del trimestre.",
                        "size": 10, "color": MUTED}]}])
    page_number(s, 15)

    # ------------------------------------------------------------ 16-18. DAFO por persona
    personas = [
        ("Persona 1", "Rol 1 · Functional Lead", 16),
        ("Persona 2", "Rol 2 · Technical Lead", 17),
        ("Persona 3", "Rol 3 · Solution Developer", 18),
    ]
    for nombre, rol, page in personas:
        s = content_slide(prs, f"Análisis DAFO · {nombre}", tag="Pendiente de completar")
        textbox(s, 1.28, 1.30, 6.0, 0.28,
                [{"text": rol, "size": 11, "bold": True, "color": TEAL}])
        dafo_grid(s, {
            "F": "En qué destaca y qué aporta al equipo.",
            "D": "Qué necesita reforzar y con qué apoyo.",
            "O": "Qué recorrido puede asumir a corto plazo.",
            "A": "Qué riesgos externos pueden condicionarle.",
        }, prompt_style=True)
        page_number(s, page)

    # ------------------------------------------------------------ 19. Próximos pasos
    s = content_slide(prs, "Próximos pasos")
    pasos = [
        ("Validar la estructura de roles", "Confirmar los tres roles y asignar a cada persona "
         "el suyo, con su alcance y su autonomía por escrito.", "Dirección + Rol 1"),
        ("Arrancar la cadencia de reuniones", "Publicar el calendario del equipo y celebrar la "
         "primera Weekly Funcional y la primera Weekly Técnica.", "Rol 1"),
        ("Acordar el canal con cada BT", "Cerrar con el BT de cada planta la vía de entrada de "
         "peticiones e incidencias y los criterios de priorización.", "Rol 1 + BT de planta"),
        ("Completar los DAFO y los planes", "Realizar la primera reunión individual con cada "
         "persona y cerrar su plan de desarrollo del trimestre.", "Rol 1 + cada persona"),
    ]
    yy = TOP + 0.12
    for i, (t, d, resp) in enumerate(pasos, 1):
        card(s, MX, yy, CW, 1.06)
        circle(s, MX + 0.30, yy + 0.30, 0.46, NAVY, text=str(i), size=13)
        textbox(s, MX + 0.94, yy + 0.24, 7.5, 0.28,
                [{"text": t, "size": 12.5, "bold": True, "color": NAVY, "font": TITLE_FONT}])
        textbox(s, MX + 0.94, yy + 0.55, 7.5, 0.42,
                [{"text": d, "size": 10, "color": MUTED, "line_spacing": 1.12}])
        pill(s, MX + CW - 3.15, yy + 0.36, 2.85, 0.34, resp, fill=ICE, color=NAVY, size=9.5)
        yy += 1.22
    page_number(s, 19)

    # ------------------------------------------------------------ orden final
    sld_id_lst = prs.slides._sldIdLst
    ids = list(sld_id_lst)
    cierre = ids[1]                     # cierre corporativo, que quedó en 2ª posición
    sld_id_lst.remove(cierre)
    sld_id_lst.append(cierre)

    prs.save(SALIDA)
    print(f"OK · {SALIDA} · {len(prs.slides.__iter__.__self__._sldIdLst)} diapositivas")


if __name__ == "__main__":
    main()
