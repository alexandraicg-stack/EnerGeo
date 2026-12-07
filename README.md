# EnerGeo — SIG para Distritos Energéticos

EnerGeo es un desarrollo académico de **Jenifer Alexandra Huertas López** (Colombia, 2026) para la modelación geoespacial y el análisis multicriterio del potencial relativo para distritos energéticos. Este repositorio publica el **portal** y una **demostración interactiva** con el caso de Tunja.

- Portal: https://alexandraicg-stack.github.io/EnerGeo/
- Visor de Tunja: https://alexandraicg-stack.github.io/EnerGeo/demo.html
- Versión del software: **2.0 RC3** (etiqueta `v2.0.0-rc3`) · documentación: edición 1.1

> Los resultados expresan **potencial relativo**. No certifican factibilidad técnica, económica, ambiental ni jurídica.

## Contenido del repositorio

```
docs/                          sitio publicado con GitHub Pages (rama main, carpeta /docs)
├── index.html                 portal: modalidades, caso Tunja, capacidades, documentación
├── demo.html                  visor de Tunja (Leaflet)
├── visor-v2.js                lógica del visor: capas, ponderación, consulta de píxel, CSV
├── data.js                    clases del caso Tunja (base64): 4 variables + resultado + índice de píxeles
├── places.js                  nombre y punto representativo de los 161 barrios
├── style.css                  estilos del visor
└── documentacion/             manuales en PDF (usuario, técnico, metodológico)
```

Los ejecutables (`EnerGeo_2.0_Setup.exe`, `EnerGeo_2.0_Portable.zip`) se distribuyen en **Releases**, no en el repositorio. El portal activa los botones de descarga cuando la versión `v2.0.0-rc3` está publicada (no en borrador) con esos nombres de archivo exactos.

## Cómo funciona el visor

| Elemento | Detalle |
|---|---|
| Datos | Matriz de 366 × 210 píxeles de 25 m en EPSG:9377; 34.133 píxeles con datos y 33.936 válidos en las cuatro variables |
| Variables (clase 1–5) | Aptitud del suelo (destinación económica, 45 %), consumo energético (30 %), distancia al agua invertida (15 %), cobertura de terrenos (10 %) |
| Índice | IPE = Σ (peso / 100 × clase); se excluye el píxel si falta una variable con peso positivo |
| Clasificación | Percentiles 30, 62, 85 y 95 con interpolación lineal; un valor igual al corte pasa a la categoría superior |
| Resultado original | Muy bajo 10.159 · Bajo 10.380 · Medio 8.230 · Alto 3.466 · Muy alto 1.701 píxeles; alto + muy alto 15,23 %; IPE medio 3,004 |
| Escenarios | El usuario cambia los pesos (enteros, suma 100 %) y el navegador recalcula índice y categorías sobre las clases ya calculadas; no recalcula las variables originales |
| Mapa | Leaflet 1.9.4 (CDN con integridad SRI); mapas base Esri (Topográfico por defecto, Satélite, Calles, Gris claro) o fondo local sin servicios; nombres de barrios filtrados por escala y colisión |
| Salidas | Consulta de píxel (clases de las cuatro variables) y CSV con píxeles, porcentaje y área nominal (píxel × 625 m²) |

Con los pesos 45/30/15/10, el recálculo del navegador reproduce el 100 % de las categorías del resultado original (33.936 de 33.936 píxeles).

## Fuentes de los datos

- **Insumos geográficos:** Alcaldía de Tunja, Departamento Administrativo de Gestión Catastral Multipropósito, portal de datos abiertos IDEEP: https://catastro.tunja.gov.co/ideep_datos_abiertos/ (construcciones, terrenos, destinación económica, perímetro urbano, ríos y quebradas, cuerpos de agua y barrios).
- **Consumo eléctrico 2026:** Superintendencia de Servicios Públicos Domiciliarios, Sistema Único de Información (SUI): 77.382.057 kWh residencial y 68.861.649 kWh no residencial. No se ha confirmado qué meses incluye el año 2026.
- El repositorio publica solo **clases derivadas** (1 a 5) y los nombres de los barrios con un punto representativo; no publica los insumos originales, consumos individuales ni datos prediales.

## Relación con la monografía

El visor es el producto de EnerGeo, distinto del producto de ArcGIS Pro de la monografía (hito 7, malla de 25 m):

| | EnerGeo (este visor) | ArcGIS Pro (monografía) |
|---|---|---|
| Unidad | Píxeles de 25 m dentro del perímetro urbano | Celdas de 25 m con construcción |
| Unidades válidas | 33.936 | 20.255 |
| Alto + muy alto | 15,23 % | 15,9 % |
| Pesos | 45 / 30 / 15 / 10 | 45 / 30 / 15 / 10 |

Las cifras no deben mezclarse: el número de unidades cambia porque EnerGeo conserva todas las celdas del perímetro y ArcGIS solo las que tienen construcción.

## Probar en local

Abrir `docs/index.html` en Chrome o Edge con internet (Leaflet y los mapas base se cargan desde la red). No necesita Python ni servidor.

## Publicación

GitHub Pages: *Settings → Pages → Deploy from a branch → main / docs*.

## Licencia y terceros

El repositorio aún no declara licencia, por lo que su contenido conserva todos los derechos de la autora. Terceros: Leaflet (licencia BSD de 2 cláusulas) y mapas base de Esri, sujetos a los términos de uso del proveedor.

## Pendientes

- Publicar (no en borrador) la versión `v2.0.0-rc3` con los dos ejecutables, si se quieren activar las descargas.
- Documentar el contraste con ArcGIS Pro con cifras y archivos.
- Auditoría de dependencias y licencias de terceros; firma digital de los ejecutables.
- Confirmar el periodo del consumo del SUI 2026.
