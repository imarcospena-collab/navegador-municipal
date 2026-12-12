# Navegador Municipal RD

Datos abiertos y verificables sobre los gobiernos locales de la República Dominicana.
Piloto: Distrito Nacional, Santo Domingo, Santiago, San Cristóbal y La Altagracia (66 ayuntamientos y juntas de distrito municipal).

El sitio es un único archivo, `index.html`, con los datos y el mapa incluidos. Se publica con GitHub Pages.

## Estructura

- `index.html`: el sitio publicado.
- `scripts/template.html`: la plantilla del sitio, con marcadores `__DATA__`, `__GEO__` y `__ASP__`.
- `data/data.json`: datos de cada gobierno local (resultados, censo, SISMAP, presupuesto, concejo).
- `data/geo.json`: límites simplificados para el mapa (ONE / HDX COD-AB, válidos desde 2021-06-29).
- `data/asp.json`: aspirantes a 2028, generado desde la pestaña Personas del libro de trabajo.
- `scripts/build_page.py`: une la plantilla y los datos en `index.html`.
- `scripts/build_asp.py`: convierte la pestaña Personas en `data/asp.json`.

## Mapa electoral (`mapa/`)

Pared electoral interactiva: resultados de la JCE 2016–2024 por municipio, provincia y distrito municipal; balanza del Congreso con D'Hondt; proyección de la noche municipal 2028; participación y su cambio entre elecciones; umbral opcional para el reparto D'Hondt; escenario hipotético (swing uniforme sobre 2024) para Senado y Alcaldías; modo estudio y dibujo sobre el mapa. Se publica en `/mapa/`. Todos los recursos (d3, fuentes Oswald y Barlow, pdf.js) están incluidos en la carpeta, sin dependencias externas.

Reglas presidenciales (`mapa/reglas.js`): rangos, tendencia, etiqueta de segunda vuelta y control de deriva, calibrados con repeticiones de 2020 y 2024. Pruebas: `node mapa/pruebas/reglas.test.js`. Análisis: `scripts/analisis-presidencial/`.

## Fuentes

JCE, ONE, MAP (SISMAP Municipal), DIGEPRES y FEDOMU. Detalle, definiciones y limitaciones en la página «Metodología y fuentes» del sitio.

## Neutralidad

El sitio no apoya a ningún partido, candidato ni aspirante.
