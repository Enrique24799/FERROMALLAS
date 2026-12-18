# Generadores de los documentos de `docs/`

Los tres `.docx` de `docs/` no se editan a mano: se generan con estos scripts.
Si hay que cambiar algo, se cambia aquí y se vuelve a generar.

## Requisitos

```
npm install docx          # probado con 9.17.0
apt-get install -y libreoffice-writer poppler-utils   # solo para numerar el índice
```

## Guía funcional de pantallas e indicadores (36 pág.)

`main.js` monta el documento a partir de los capítulos `c1.js` … `c6.js`,
con los ayudantes de `build.js`.

```
node main.js ../SCOPE_SIKNO_Guia_Funcional_Pantallas_KPIs.docx
```

| Fichero    | Contenido                                                        |
|------------|------------------------------------------------------------------|
| `c1.js`    | Portada, índice, caps. 1–2 (qué es SCOPE, vocabulario)           |
| `c2.js`    | Cap. 3 (las seis tablas de resultado) y cap. 4 (cómo decide)     |
| `c3.js`    | Cap. 5.1 – 5.6 (pantallas de maestros)                           |
| `c4.js`    | Cap. 5.7 – 5.11 (producción, reporting y CTP)                    |
| `c5.js`    | Caps. 6–9 (indicadores, matices, pendientes, FAQ)                |
| `c6.js`    | Cap. 10 (dudas a validar con negocio)                            |

## Documentos del CTP

`ctp_func.js` (guía funcional, 13 pág.) y `ctp_tec.js` (especificación técnica,
16 pág.) comparten los ayudantes de `lib.js`.

```
node ctp_func.js ../SCOPE_SIKNO_CTP_Guia_Funcional.docx
node ctp_tec.js  ../SCOPE_SIKNO_CTP_Especificacion_Tecnica.docx
```

## Numerar el índice

Los índices llevan números de página reales, no un campo de Word que haya que
actualizar al abrir. Eso exige generar dos veces: la primera para saber en qué
página cae cada capítulo, la segunda para escribirlo en el índice.

```
node main.js <salida>  &&  node pg.js <salida>  &&  node main.js <salida>
```

`pg.js` convierte el documento a PDF, localiza cada título y escribe
`pages.json`, que `c1.js` lee al generar el índice. Para los documentos del CTP
el equivalente es `pages.js`, con los títulos en `map_func.json` y `map_tec.json`
y la salida en `pg_func.json` y `pg_tec.json`.

Conviene volver a ejecutar `pg.js` después de la segunda generación: si los
números que devuelve han cambiado, el índice miente y hay que repetir la vuelta.

## Fichero de prueba del motor v6

`fixture_prueba_motor_v6.py` genera un Excel de entrada mínimo pero completo
(cuatro secciones, una de ellas subcontrata, cuatro rutas, seis órdenes reales,
tres pedidos en firme sin OF, y dos artículos preparados para que fallen: uno
sin ruta y otro con dos rutas activas). Sirve para comprobar que
`SCOPE_SIKNO_Motor_v6_CTP.py` arranca en los dos modos sin necesidad del modelo
real.

```
python3 fixture_prueba_motor_v6.py entrada.xlsx

# planificación de producción
python3 ../SCOPE_SIKNO_Motor_v6_CTP.py entrada.xlsx salida.xlsx

# consulta CTP; no escribe nada en el modelo
python3 ../SCOPE_SIKNO_Motor_v6_CTP.py entrada.xlsx --ctp \
    --linea "ORO-0441:5000:2025-04-20" \
    --linea "PLA-1120:2000:2025-04-25" \
    --salida-json consulta.json
```
