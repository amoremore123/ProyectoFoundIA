# Revisión de la web antes de cerrar el Sprint 4 · 30/11/2026

Leonel pidió revisar que no hubiera fallos en la web antes de cerrar. Se recorrieron, en Chrome y por HTTPS (la dirección de la
presentación, `https://192.168.1.10:8443` y `:8444`), con las cuentas de la demo (Ana y el admin), mirando lo que se ve en pantalla,
las alertas de error y las peticiones a la API que fallan (código 400 o más, o bloqueadas).

## Web de usuario (`:8443`)

Inicio, Explorar, Buscar (también con `?q=`), detalle de dos objetos, Perfil, Mis publicaciones, Notificaciones, Mensajes, Publicar e
Historial: **sin alertas de error, sin imágenes rotas y sin peticiones fallidas**. La única petición con error fue
`/coincidencias/2`, un identificador que probé yo y que no es de una coincidencia; la pantalla lo maneja con «Coincidencia no
disponible» (404 esperado, no es un fallo).

## Panel de administración (`:8444`)

**Se encontró un fallo real.** En «Objetos» aparecía «No se pudieron cargar las publicaciones: no hay conexión con el servidor», y el
Inicio del panel pedía los mismos datos.

- **Causa:** la API de Django pagina de 10 en 10 y devuelve el enlace a la página siguiente como URL absoluta. Detrás del proxy HTTPS,
  Django no sabe que el visitante entró por `https` (el proxy sí manda `X-Forwarded-Proto: https`, pero Django no la usa) y arma el
  enlace con `http://…:8446/…?page=2`. El navegador bloquea esa petición (CORS / contenido mixto). Con 15 objetos hace falta la página 2;
  las listas de 10 o menos no se veían afectadas.
- **Corrección (frontend del panel):** `obtenerTodas` en `frontend/admin/src/services/api.js` ahora pide la página siguiente solo por su
  ruta y consulta (`rutaSiguiente`), sin depender de si Django escribió `http` o `https`. 4 pruebas nuevas en `services/api.test.js`.
- **Aplicada en la demo:** se reconstruyó únicamente el contenedor `foundia-frontend-admin` (no se tocó la base de datos ni los demás
  contenedores; las variables de configuración quedaron idénticas).
- **Verificado después:** «Objetos» carga los 15 objetos y la página 2 va por `https` con 200. Las 16 pantallas del panel
  (Inicio, Usuarios, Objetos, Reportes, Reportes del chat, Categorías, Estadísticas, Custodia, Reclamos, Mensajes, Vencidos,
  Respaldos, Eliminaciones, Campañas, Avisos y Avisos masivos) cargan sin alertas ni peticiones fallidas.

**Causa de fondo, sin corregir:** Django no confía en `X-Forwarded-Proto` (falta `SECURE_PROXY_SSL_HEADER` en
`backend/django-admin/config/settings.py`). Otros enlaces absolutos que genere Django seguirían saliendo con `http://`. Hoy ningún otro
lugar del panel sigue esos enlaces (el resto solo usa `next` para saber si hay más páginas), por eso no se tocó el backend. Queda
para Leonel decidir si lo agrega.

## Lo que NO se revisó

- Pruebas de las dos webs en esta laptop: en la web de administración, 2 archivos de prueba (`Estadisticas` y uno más) **no se pueden
  ejecutar aquí** porque falta el paquete `leaflet` en `node_modules` (falla igual sin mi cambio); el resto, 91 pruebas, pasa. El CI de
  GitHub sí instala todo. La web de usuario no se corrió localmente en esta revisión.
- Solo se miró lectura y navegación: **no se publicó, editó ni borró nada** ni se probó el chat, FINDI, el escáner o las exportaciones.
- La consola del navegador solo se leyó en la web de usuario y sin errores, pero el registro de consola empieza a guardar cuando se
  consulta por primera vez, así que no cubre la carga inicial de cada página.
- Un solo navegador (Chrome) y una sola resolución de pantalla.
