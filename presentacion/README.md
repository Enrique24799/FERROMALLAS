# Presentación · Departamento de Planificación

`Departamento_Planificacion.pptx` — 20 diapositivas construidas sobre la plantilla
corporativa de Grupo Industrial (misma cabecera, logos, tipografías y paleta que la
presentación del equipo de TIMC).

## Contenido

| # | Diapositiva |
|---|---|
| 1 | Portada |
| 2 | El departamento en una página (introducción) |
| 3 | Nuestro objetivo — 5 ejes de actuación |
| 4 | Separador · Roles del equipo |
| 5 | Estructura del equipo — los tres roles de un vistazo |
| 6 | Rol 1 · Functional Lead (Business Partner de Planificación) |
| 7 | Rol 2 · Technical Lead (Responsable Técnico y de Entrega) |
| 8 | Rol 3 · Solution Developer |
| 9 | Separador · Modelo de trabajo |
| 10 | Reuniones de ejecución (Weekly Funcional, Weekly Técnica, Daily) |
| 11 | La semana del equipo — calendario propuesto |
| 12 | Reuniones de seguimiento y desarrollo (mensual y 1:1 trimestral) |
| 13 | Separador · Desarrollo de personas |
| 14 | Plan de desarrollo individual |
| 15 | Análisis DAFO individual — metodología |
| 16-18 | Análisis DAFO por persona (plantillas pendientes de completar) |
| 19 | Próximos pasos |
| 20 | Cierre corporativo |

## Regenerar

El script parte de la plantilla corporativa, conserva su portada y su diapositiva de
cierre, elimina el resto y construye las nuevas sobre el patrón `2_Imagen y contenido 3`.

```bash
pip install python-pptx lxml
# situar la presentación corporativa como plantilla.pptx en este directorio
python3 generar_presentacion.py
```

`plantilla.pptx` no se versiona (contiene el organigrama nominal del grupo). El logotipo
azul empleado en los separadores se ha extraído de ella y se conserva como
`logo_navy.png`.

## Pendiente de completar

- Diapositivas 16-18: contenido del DAFO de cada persona.
- Diapositiva 12: confirmar las cadencias propuestas (mensual y trimestral).
- Diapositiva 11: confirmar el día de la semana en el que se celebran las weeklies.
