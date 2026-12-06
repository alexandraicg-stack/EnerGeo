# EnerGeo — SIG para Distritos Energéticos

Demostración pública del desarrollo de Jenifer Alexandra Huertas López (Colombia, 2026). Caso real Tunja, 25 m. Visor Leaflet, cuatro variables reclasificadas, resultado original y simulación de ponderaciones ejecutada en JavaScript. No incluye datos prediales originales, consumos individuales ni motor Python. No equivale a la aplicación Web Local completa.

## Publicar en GitHub Pages
Crear repositorio público EnerGeo. Subir el contenido de esta carpeta a la raíz de main. En Settings → Pages → Build and deployment, seleccionar Deploy from a branch, main y /docs; guardar. La dirección prevista es https://alexandraicg-stack.github.io/EnerGeo/ si se conserva ese nombre y cuenta. No está publicada todavía.

## Datos y metodología
Clases derivadas del respaldo EnerGeo de Tunja, autorizado para esta demostración por la usuaria. Verificar derechos de redistribución antes de publicar. No se incluyen insumos originales. Los datos externos de mapas están sujetos a las condiciones de sus proveedores. Leaflet se carga desde CDN; los mapas base requieren internet. El cálculo de escenarios usa clases originales, no datos crudos, y percentiles 30/62/85/95. No representa viabilidad energética. Las áreas son nominales. El código y las dependencias deben revisarse antes de definir licencia pública.

## Prueba local
Abrir docs/index.html en Chrome o Edge con internet. Cambiar pesos, recalcular, restaurar, consultar píxel y descargar CSV. No necesita Python ni servidor de cálculo.

## Mapas base (1.1)
Fondo gris local predeterminado, sin teselas externas. Nombres derivados de TUN_Barrios (solo nombre y punto representativo, sin atributos personales); se filtran visualmente por escala y colisión. Mapas Esri opcionales, sujetos a permisos y disponibilidad; los servicios raster antiguos pueden retirarse. Si falla una tesela se retorna al fondo local. No se usa el servidor de teselas OSM directamente. Leaflet aún requiere CDN. Verificar autorización de difusión de los nombres derivados.
