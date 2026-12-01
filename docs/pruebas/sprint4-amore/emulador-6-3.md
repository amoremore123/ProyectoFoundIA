# Pruebas de M5, M6 y H73 en emulador · 29/11/2026

**Todo en un emulador Android (Medium_Phone, Android con Google Play), no en un teléfono físico.** Amore no tiene un Android.
Contra el stack de la presentación (Spring y MySQL reales, base nueva con datos de demostración). Capturas en `emulador-6-3/`.
M1, M3 y M4 no se repitieron hoy: su evidencia en emulador es del 24 al 27/11 (ver `validacion-emulador-chat.md`).

| Historia | Caso | Esperado | Obtenido | Estado |
| --- | --- | --- | --- | --- |
| M5 | Editar una publicación propia | Los cambios se guardan | El servidor guardó el nombre nuevo. **La primera vez la lista siguió mostrando el nombre viejo hasta pulsar «Actualizar publicaciones»**. Se corrigió: ahora se actualiza sola al volver (`m5-7-refresco-automatico.png`) | Probado y corregido |
| M5 | Eliminar con «Cancelar» | No se borra | Sigue en la lista | Probado |
| M5 | Eliminar con «Confirmar» | Pide confirmación y la publicación deja de aparecer | Muestra «Publicación eliminada. Se conserva en tu historial.»; en la base queda `ELIMINADO` y el servidor responde 404 al pedirla (`m5-5` y `m5-6`) | Probado |
| M5 | Una persona ajena no puede editar ni eliminar | 403 | 403 en la API (27/11, `m5-m6-api-real.md`); no se probó desde la pantalla de otra cuenta | Probado en la API |
| M6 | Aviso de privacidad antes de elegir la foto | Aviso visible | «La foto se envía a un proveedor de inteligencia artificial… No envíes documentos, rostros ni otros datos personales» (`m6-1`) | Probado |
| M6 | Elegir una foto sin clave de IA en el servidor | Mensaje claro, no un error genérico | «La búsqueda por foto no está disponible ahora. Describe el objeto con palabras.» (`m6-5`) | Probado. **Sin clave de IA no se probó el resultado real de la búsqueda** |
| H73 | Política de privacidad «en la web» | Se abre dentro de la app | Carga dentro de la app por HTTPS con el texto completo (`h73-5`) | Probado |
| H73 | Enlace externo de Tecsup | Abre el navegador, no el WebView | Abrió Chrome (`h73-6`) | Probado |

## Errores encontrados al probar (corregidos)

1. **M6: la búsqueda por foto fallaba siempre** con «No se pudo abrir la fotografía». `BitmapFactory.decodeStream` con
   `inJustDecodeBounds` devuelve siempre `null` y el código lo tomaba como un error. Se corrigió en `FotografiasRepository.kt`
   y se agregó `FotoBusquedaTest` (instrumentada, 2 pruebas: JPEG y PNG), que pasa en el emulador. No se comprobó que la
   prueba falle sin el arreglo; el antes y el después se vio en la pantalla.
2. **M5: la lista de «Mis publicaciones» no se actualizaba al volver de editar.** La pantalla se recrea al volver, así que la decisión de recargar se movió al ViewModel (`refrescarAlVolver`, con `RefrescarAlVolverTest`, 2 pruebas). Verificado en el emulador.
3. **H72: la app no mandaba la sesión a `/api/auth/firebase-token`** (ver `push-firebase.md`).

## Lo que esta prueba mostró del HTTPS de la presentación

- La app por HTTPS (`https://192.168.1.10:8445`) inicia sesión y entra a Firebase **solo después de instalar el certificado
  de la laptop** como certificado de usuario en el dispositivo (`Ajustes → Seguridad → Cifrado y credenciales → Instalar un
  certificado → Certificado de CA`, requiere un PIN de pantalla). Sin eso, Android rechaza la conexión.
- El WebView necesita que la web esté en `https://192.168.1.10:8443` (el origen que permite el CORS de la presentación). Con la
  web en `http://10.0.2.2:5173` el documento no carga porque el CORS lo bloquea.
- **En un teléfono real hay que repetir esa instalación del certificado.** No se probó en uno.

## Sin probar

- Ningún teléfono físico.
- M6 con una clave de IA real (el QA no la tiene).
- M5 desde la pantalla de una segunda cuenta.
- H51 (TalkBack), M1, M3 y M4 hoy (su evidencia es anterior).

## M4: la ubicación mostraba otro lugar (corregido, 29/11/2026)

Amore informó que «Usar mi ubicación» no detectaba dónde estaba y mostraba otros lugares.

**Causa probable (en el código):** `UbicacionActual.obtener` pedía una posición nueva al GPS y, si no llegaba en 8 segundos
(por ejemplo bajo techo), usaba **de inmediato la última posición guardada del GPS, sin mirar de cuándo era**, y ni siquiera
probaba la ubicación por red o Wi-Fi, que es la que sí funciona adentro. Una posición guardada de hace horas suele ser de otro
lugar.

**Corrección:** ahora se pide una posición nueva a todos los proveedores a la vez y se elige la de menor margen de error; solo si
no llega ninguna se usa la última guardada, y **únicamente si es de hace menos de 2 minutos**. Si no, la app avisa que no hay
señal en vez de mostrar un lugar equivocado. La regla es `elegirPosicion` (`ElegirPosicionTest`, 7 pruebas).

**Lo que se probó:** en el emulador, con el GPS en Lima y luego en Arequipa, la app mostró «X24V+J32, Lima» y después «C. Socabaya,
Arequipa» (`gps-1-lima.png`, `gps-2-arequipa.png`). El caso real que falla (sin GPS y con una posición guardada vieja) se cubre
con las pruebas unitarias; **no se reprodujo en un teléfono físico** y **no se confirmó que esta fuera la causa en el dispositivo de
Amore** (no se sabe en qué dispositivo lo vio).

**Nota del emulador:** el emulador tarda unos segundos en actualizar su GPS simulado (al mover el punto y pulsar enseguida, el
sistema aún devolvía el anterior), y un emulador nuevo empieza en California, no donde está la persona.
