# SIMPARH · Demo interactiva

Prototipo de monitoreo hidrometeorológico para celular y panel web. Incluye mapas, alertas personales, comunicados segmentados, seguimiento de lecturas, gestión de estaciones y órdenes de trabajo.

## Probar la demo

[Abrir SIMPARH en GitHub Pages](https://lmocciaro.github.io/simparh-demo/)

Cada cambio que llega a `main` activa [la publicación automática](https://github.com/lmocciaro/simparh-demo/actions/workflows/pages.yml). GitHub Actions ejecuta el generador y publica únicamente el HTML generado. También podés iniciar el flujo manualmente desde Actions.

Abrí **index.html** en un navegador moderno. Elegí **Lado a lado** para probar los perfiles de Ana y Leo junto al panel administrativo.

Usá datos ficticios. Las mediciones, el correo, la entrega de avisos y los permisos son simulados. Al recargar se reinicia la sesión. Si activás una clave de acceso, se guarda un perfil ficticio y su clave pública en el almacenamiento local del navegador para probar el reingreso. Reiniciar demo elimina ese vínculo. La credencial del dispositivo se administra por separado. La verificación WebAuthn se realiza localmente y no protege cuentas reales. No hay conexión con los sistemas de producción de ADA.

## Desarrollo

Editá los archivos fuente y ejecutá **python generar-demo.py** desde la raíz con Python 3. El generador usa la biblioteca estándar y crea index.html con los recursos integrados. Los cambios hechos directamente en index.html se pierden al regenerar la demo.

- demo-shell.html contiene el panel y la navegación.
- SIMPARH.html es la base de la vista móvil.
- destinatarios.js y demo-phone.js gestionan los comunicados y las lecturas.
- assets/ incluye la identidad visual y la fuente Encode Sans con su licencia OFL.

La cartografía de referencia procede de Natural Earth. Los recursos institucionales conservan sus derechos respectivos.

## Versionado

Cada ejecución de Pages genera la versión v1.0.N, donde N corresponde al número de ejecución del flujo. La fecha y la hora son las de generación de la demo en hora argentina (ART). Se muestran en Más en el celular y en la cabecera del panel de escritorio. Las compilaciones fuera de Actions se identifican como versión local.

## Residencia

El registro incluye el catálogo local de partidos y localidades de Buenos Aires en assets/localidades-pba.json. Fuente: [API Georef de Argentina, provincia 06](https://apis.datos.gob.ar/georef/api/localidades?provincia=06&max=5000&campos=nombre,departamento,provincia). Se agrupan las localidades por departamento (partido) y se eliminan los nombres idénticos dentro de cada grupo. No se envían datos de registro a Georef.

El mapa de Usuarios usa centroides de [departamentos](https://apis.datos.gob.ar/georef/api/departamentos?provincia=06&max=5000) y [localidades](https://apis.datos.gob.ar/georef/api/localidades?provincia=06&max=5000) de Georef incluidos en assets/centros-pba.json. Se conserva el primer centroide de cada nombre de localidad dentro de cada partido. Las posiciones representan zonas y no domicilios.
