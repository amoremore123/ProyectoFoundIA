# Pantallas del Sprint 4 a 320, 375 y 1280 px (5.3)

Responsable: Yajaira · Rama: `frontend/web` (igual a `dev/leonel` `9fc3f10` más estos cambios) · 29/11/2026

## Cómo se revisó

- Contra el QA aislado `foundia-qa` (MySQL 8 nuevo con `script.sql` y sus 16 migraciones; Spring, Django y las dos
  webs en contenedores). No se usó la base de la presentación.
- Datos preparados en ese QA con las cuentas de desarrollo del seed: una conversación entre Ana y Luis con una foto,
  la foto de perfil de Ana y un aviso destacado vigente.
- Script `revisar_pantallas.mjs` (Playwright 1.65.1 con Chrome) en esta carpeta. Para cada pantalla y ancho:
  1. **Captura** de la página completa (`.jpg` en esta carpeta).
  2. **Desborde horizontal**: si la página es más ancha que la pantalla.
  3. **Contraste** con axe-core 4 (WCAG 2 AA: 4,5:1 texto normal, 3:1 texto grande) y el resto de reglas A/AA de axe.
  4. **Teclado**: se recorre con Tab (hasta 30 pulsaciones) y se anota cuántos elementos distintos se alcanzan y si cada
     uno muestra el foco.
- Resultado completo en `resultados.json`. Solo se revisó el modo claro.
- «Campañas» y «Alcance» son la misma página del panel (`/campanas`; el alcance es una sección de esa página): una
  fila por ancho.

## Resultado final (después de las correcciones)

| Pantalla | Ancho | Teclado (Tab) | Contraste | Desborde | Resultado | Captura |
| --- | --- | --- | --- | --- | --- | --- |
| Conversaciones | 320 px | 12 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-conversaciones-320.jpg) |
| Conversaciones | 375 px | 12 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-conversaciones-375.jpg) |
| Conversaciones | 1280 px | 14 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-conversaciones-1280.jpg) |
| Conversación (con foto) | 320 px | 17 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-conversacion-foto-320.jpg) |
| Conversación (con foto) | 375 px | 17 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-conversacion-foto-375.jpg) |
| Conversación (con foto) | 1280 px | 19 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-conversacion-foto-1280.jpg) |
| Perfil (foto) | 320 px | 25 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-perfil-foto-320.jpg) |
| Perfil (foto) | 375 px | 25 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-perfil-foto-375.jpg) |
| Perfil (foto) | 1280 px | 26 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-perfil-foto-1280.jpg) |
| Notificaciones (canal por tipo) | 320 px | 19 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-notificaciones-canal-320.jpg) |
| Notificaciones (canal por tipo) | 375 px | 19 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-notificaciones-canal-375.jpg) |
| Notificaciones (canal por tipo) | 1280 px | 21 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-notificaciones-canal-1280.jpg) |
| Inicio (avisos destacados) | 320 px | 30 elementos, foco visible (en el recuadro, ver nota 1) | 0 fallas | sin desborde | ✅ | [captura](web-inicio-avisos-320.jpg) |
| Inicio (avisos destacados) | 375 px | 30 elementos, foco visible (en el recuadro, ver nota 1) | 0 fallas | sin desborde | ✅ | [captura](web-inicio-avisos-375.jpg) |
| Inicio (avisos destacados) | 1280 px | 28 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](web-inicio-avisos-1280.jpg) |
| Respaldos (botón de restaurar) | 320 px | 25 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-respaldos-320.jpg) |
| Respaldos (botón de restaurar) | 375 px | 25 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-respaldos-375.jpg) |
| Respaldos (botón de restaurar) | 1280 px | 25 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-respaldos-1280.jpg) |
| Campañas y Alcance | 320 px | 30 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-campanas-alcance-320.jpg) |
| Campañas y Alcance | 375 px | 30 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-campanas-alcance-375.jpg) |
| Campañas y Alcance | 1280 px | 30 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-campanas-alcance-1280.jpg) |
| Avisos destacados | 320 px | 28 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-avisos-destacados-320.jpg) |
| Avisos destacados | 375 px | 28 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-avisos-destacados-375.jpg) |
| Avisos destacados | 1280 px | 28 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-avisos-destacados-1280.jpg) |
| Avisos masivos | 320 px | 28 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-avisos-masivos-320.jpg) |
| Avisos masivos | 375 px | 28 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-avisos-masivos-375.jpg) |
| Avisos masivos | 1280 px | 28 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-avisos-masivos-1280.jpg) |
| Reportes del chat | 320 px | 26 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-reportes-chat-320.jpg) |
| Reportes del chat | 375 px | 26 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-reportes-chat-375.jpg) |
| Reportes del chat | 1280 px | 26 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-reportes-chat-1280.jpg) |
| Mensajes de reclamos | 320 px | 28 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-mensajes-reclamos-320.jpg) |
| Mensajes de reclamos | 375 px | 28 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-mensajes-reclamos-375.jpg) |
| Mensajes de reclamos | 1280 px | 28 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-mensajes-reclamos-1280.jpg) |
| Eliminaciones de cuenta | 320 px | 23 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-eliminaciones-320.jpg) |
| Eliminaciones de cuenta | 375 px | 23 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-eliminaciones-375.jpg) |
| Eliminaciones de cuenta | 1280 px | 23 elementos, foco visible | 0 fallas | sin desborde | ✅ | [captura](panel-eliminaciones-1280.jpg) |

**Nota 1.** En Inicio, a 320 y 375 px, la medición marcó el buscador «sin foco visible» porque el campo no tiene contorno
propio. Al revisarlo, el foco sí se ve: el recuadro que lo rodea se pinta con borde azul (`#0866f5`) y un anillo de
4 px al recibir el foco (`.portada-pregunta:focus-within`). No se cambió.

## Lo que falló en la primera medición y se corrigió

| Pantalla | Falla | Corrección |
| --- | --- | --- |
| Panel, todas las pantallas a 320 px | La página quedaba 49 px más ancha que la pantalla: los enlaces Privacidad y Términos del menú no bajaban de línea | `admin/src/index.css`: en celular el pie del menú se envuelve y los enlaces legales ocupan su propia línea |
| Panel · Respaldos a 320 px | La tabla de versiones ensanchaba la sección 11 px | `admin/src/styles/gestion.css`: los hijos de `.respaldos-historial` pueden encogerse (`min-width: 0`) |
| Web · Conversación | En los mensajes propios, «Tú» y la hora tenían 4,31:1 y 4:1 sobre el azul | `usuario/src/styles/conversaciones.css`: sin transparencia en la burbuja propia |
| Web · Conversación | Los mensajes (`li`) estaban en un `ol` con rol `log`, que deja de ser lista | `usuario/src/pages/Conversacion.jsx`: el rol `log` pasa a un contenedor y la lista sigue siendo lista |
| Web · Conversación y Perfil | El campo de archivo oculto no tenía nombre y era una parada de Tab invisible | `aria-hidden` y `tabIndex=-1`: se usa el botón visible «Foto» / «Subir foto», que es el que se ve y se enfoca |
| Web · Notificaciones | La etiqueta «Posible coincidencia» tenía 4,49:1 | `usuario/src/styles/cuenta.css`: el azul oscuro del tema (`--primary-700`) |
| Web · Conversación a 320 px | La etiqueta «Perfil» del menú inferior bajaba a 3,93:1 cuando pasaba un mensaje azul por debajo (menú translúcido) | `usuario/src/styles/experiencia.css`: menú inferior más opaco en modo claro |

Después de cada corrección pasaron `npm test` del panel (103) y de la web (372).

## Lo que no cubre esta revisión

- El modo oscuro.
- Lectores de pantalla (solo se revisó el orden y el foco con Tab, no lo que se anuncia).
- axe no mide todo: el contraste sobre imágenes o fondos difuminados puede requerir revisión a ojo.
