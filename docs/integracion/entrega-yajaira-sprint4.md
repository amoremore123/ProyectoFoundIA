# Entrega de Yajaira - Sprint 4 (web)

Fecha: 29/11/2026, actualizada el 30/11/2026. Rama `frontend/web`, que parte de `dev/leonel` (`1dab6ff`, traída con
`--ff-only`), más los cambios del 30/11 (abajo). Cada prueba dice sobre qué código se hizo. Reparto: «Sprint 4 · Cierre del proyecto» y los PDF «Sprint 4 · Cierre final» (28/11/2026) y
«Sprint 4 · Cierre definitivo» (29/11/2026).

No se hizo merge a `main` ni push forzado. «Probado» quiere decir probado de punta a punta con la API real y una base
de QA (C2 con Playwright, `docs/pruebas/c2-playwright.md`); si no, se dice cómo se probó o «sin probar».

## Historias

| Historia | Qué hace la web | Commits | Estado |
| --- | --- | --- | --- |
| H73 Páginas para WebView | `?embebido=1` en Términos, Privacidad y la verificación de la etiqueta: sin menú y recordado al navegar | `d455755` | Probado (C2, 29/11) |
| H55 Chat | Lista de conversaciones, conversación con envío, sin leer, estados de carga, error y vacío | `9728f4e`, `e08bc85` | Probado (C2, 29/11) |
| H56 Bloquear y reportar | Bloquear y desbloquear en la conversación; reportar un mensaje; el panel lo resuelve | `9728f4e`, `2e0bc9d` | Probado (C2, 29/11) |
| H57 Aviso de mensaje nuevo | «Mensaje nuevo» en Notificaciones, que abre la conversación | `9728f4e` | Probado en Vitest; **sin probar de punta a punta** |
| H58 y H59 Respaldos en el panel | Último respaldo de la base y de las fotos con su huella, historial y procedimiento de recuperación | `a4cc300` | Probado (C2, 29/11) |
| H60 Campañas | Crear, editar y finalizar campañas con su enlace de origen | `864cc11` | Probado (C2, 29/11) |
| H61 Solo lectura | La conversación queda en solo lectura cuando el objeto se recupera | `9728f4e` | Probado en Vitest; **sin probar de punta a punta** |
| H63 Chat con la biblioteca | Quien reclamó escribe a la biblioteca; la bandeja del panel responde | `2e0bc9d` | Probado (C2, 29/11); ver «Hallazgo» |
| H64 Foto de perfil | Subir, ver y quitar la foto; se ve en el chat | `ef94fba`, `0c70b33` | Probado (C2, 29/11) |
| H66 Promociones | El panel prepara el texto y el enlace para una red y registra lo publicado | `693f13c` | Probado (C2, 29/11) |
| H67 Alcance | Conteo de visitas y registros por campaña y tablero en el panel | `693f13c`, `0c70b33` | Probado (C2, 29/11) |
| H68 Canal por tipo | Canal de cada tipo de aviso (teléfono, correo, ambos o solo la bandeja) | `ff84947`, `0c70b33` | Probado (C2, 29/11) |
| H69 Avisos masivos | Vista previa, confirmación y destinatarios en el panel | `693f13c` | Probado (C2, 29/11) |
| H70 Versiones restaurables | Lista de versiones e historial (`2e0bc9d`); pruebas actualizadas al botón «Restaurar la versión …» (`d0e233e`) | `2e0bc9d`, `d0e233e` | Probado (C2, 29/11) hasta la doble confirmación y cancelar. **La restauración real no la probé yo**: la probó Leonel el 29/11 (`docs/api/sprint4-h70.md`) |
| H71 Avisos destacados | Avisos del panel en Inicio, con su página y su retiro | `2e0bc9d`, `ff84947` | Probado (C2, 29/11) |
| M1 | Detalle de un objeto en custodia sin coincidencias; solo categorías activas en Publicar | `5d9b9d6`, `ff84947` | Probado (C2, 29/11) |

## Lo que hizo otra persona en mi capa

H62 (fotos privadas en web y panel), H70 (botón de restaurar) y H34 (pantalla de eliminaciones): Amore, 27/11,
commits `0eafacb`, `ba4c869` y `964f236`. Yo actualicé las pruebas de H70 a ese botón (`d0e233e`) y probé la pantalla
de H34 con una cuenta con datos (punto 12, abajo). M1, categorías que ya no se usan en los filtros, y H36, mensaje
para las cuentas ADMIN en el inicio de sesión: Leonel, 29/11, commits `a1df734` y `335634c`.

## Cambios del 30/11/2026 (no estaban en el PDF de cierre)

Se hicieron después de los puntos 11 y 12. **Pendiente:** que el equipo acepte por escrito incluirlos en la entrega.

| Cambio | Qué hace | Estado |
| --- | --- | --- |
| Historial de FINDI | Conserva la conversación al recargar o pasar por Iniciar sesión, hasta que la persona pulsa «Terminar conversación». Es de una sola cuenta, se borra al cerrar sesión y no guarda fotos | Probado en Vitest y Chrome; **sin recorrido en C2 ni celular físico**. El cierre a los 5 segundos no se pudo reproducir |
| Ojito en las contraseñas | Muestra u oculta la contraseña en Iniciar sesión y Crear cuenta | Probado en Vitest y Chrome; **C2 no pulsa el ojito y no se probó en un celular físico** |
| Correos reales (opcional) | `docker-compose.correo.yml`: Mailpit guarda la copia y reenvía el correo a la persona. Apagado por defecto; no cambia Spring, Django ni `docker-compose.yml` | Probado con un servidor de correo falso; **sin probar con Gmail**. Falta revisar la política de privacidad antes de usarlo con personas reales |

Evidencia: `docs/pruebas/sprint4-yajaira/findi-y-ojito/README.md` y `docs/integracion/correo-real.md`.

## Trabajo en el backend

- `8bd4661`: Swagger/OpenAPI, Actuator (`/actuator/health`), caché de categorías (60 s), secretos fuera del
  `docker-compose.yml` (`JWT_SECRET` y `DJANGO_SECRET_KEY` en `.env`) y hora de Lima en Django.
  **Swagger y la hora de Lima duplicaban lo de Leonel** (`2f8517c` y `0e613e7`). Al integrar `dev/leonel` se dejó una
  sola versión: Swagger queda apagado salvo `SWAGGER_HABILITADO=true`. Documentado en `docs/api/operacion-api.md`
  (`3c26d1c`).
- `d41abc5`: correos con el logo de FoundIA y el pie «Equipo FoundIA» (antes decían ENCUENTRA+), con su versión en texto.
- `e6b0f9f`: coincidencias que exigen parecido en el nombre y cierre del objeto encontrado al devolverlo.
- `720f031`: script `database/limpieza_datos_prueba.sql` (vista previa por defecto, todo en una transacción).
- Extras (`ee6312a`, `0b6b2f5`, `cfb1ddd`, `8fbe38b`, `a0ea461`): impacto, mapa de pérdidas, reconocimiento,
  comparación de fotos con IA y etiqueta QR. Probados en C2 (5 pruebas).

## Pruebas

- **C2 con los cambios del 30/11 (`1dab6ff` más esos cambios), 30/11/2026: 30 de 30 en verde** en la primera corrida
  (5,2 minutos), en `foundia-qa-c2` con una base nueva y sin errores `500`. Es la corrida sobre el código que se
  entrega **si el equipo acepta los cambios**; si no, vale la del punto 11.
- **Vitest con los cambios del 30/11:** web de usuarios 390, todas en verde. El panel no cambió.
- **FINDI y ojito en Chrome, 30/11/2026:** 40 de 40 comprobaciones.
- **Punto 11 · C2 sobre `55c71fd`, 29/11/2026: 30 de 30 en verde** en la primera corrida (5,0
  minutos), en `foundia-qa` con una base nueva. Los registros de Spring y Django no mostraron errores `500`.
- **Punto 12 · H34 con datos (`55c71fd`), 29/11/2026: 25 de 25 comprobaciones correctas**, solo en el QA y desde la
  pantalla del panel: cuenta con publicación con foto y chat con foto, `401` al iniciar sesión, datos anonimizados,
  las dos fotos borradas y el chat sin datos de la persona. El primer intento se detuvo por un error del script y se
  repitió completo. Detalle, 8 capturas y 2 observaciones: `docs/pruebas/sprint4-yajaira/h34/README.md`.
- **C2, corridas anteriores del 29/11/2026** (Playwright 1.65.1, Chrome), en un QA aislado anterior:
  - Primera corrida, sobre `9fc3f10` más la prueba de H70: **30 de 30 en verde**.
  - Segunda corrida, después de las correcciones de pantallas: **29 de 30**. Falló H63 por un error del backend
    (ver «Hallazgo»); repetida dos veces sola, pasó las dos.
- **Vitest** sobre `55c71fd`: panel 103 y web de usuarios 374, todas en verde.
- **Pantallas a 320, 375 y 1280 px** (`docs/pruebas/sprint4-yajaira/pantallas.md`): 12 páginas (las 13 pantallas del
  PDF; Campañas y Alcance son la misma página), con captura, contraste (axe, WCAG AA), teclado y desborde. Se
  corrigieron 7 fallas (2 de desborde en el panel, 3 de contraste, la lista del chat y los campos de foto ocultos en
  Conversación y Perfil). En la última medición no quedó ninguna. Se midió antes de integrar `55c71fd` y no se repitió.

## Hallazgo

`POST /api/conversaciones/{id}/leida` (Spring) respondía 500 de forma intermitente: dos marcas de leído de la misma
conversación a la vez intentaban crear la misma fila de `lecturas_chat` (`Duplicate entry … uq_lecturas_chat`). En C2,
una corrida falló en H63 con ese error en el registro. Esta entrega decía que apareció «44 veces en 40 minutos», pero
eran 44 **líneas** del registro, no 44 errores; no se puede saber el número real. Es de la capa de Leonel: no lo
cambié. **Corregido por Leonel el 29/11** (`1a1b287`, con la prueba `LecturaChatConcurrenteIntegrationTest`; detalle en
`docs/api/sprint4-h55.md`). Repetí C2 después de su arreglo (punto 11): 30 de 30 y el
error no volvió a aparecer.

## Lo que no está probado y por qué

- H57 y H61 de punta a punta: solo tienen pruebas de Vitest; no hay recorrido de C2 para ellos.
- H34 con foto de perfil, dispositivos, reclamos, reportes o publicaciones en custodia o recuperadas; tampoco el
  rechazo desde el panel. El punto 12 no los pedía.
- La web desde un celular por `https://IP:8443` (opcional): no la probé yo. Amore la abrió desde el suyo el 29/11
  (`docs/pruebas/sprint4-amore/https-laptop.md`); no revisé los avisos de contenido mixto ni de CORS.
- Los cambios del 30/11: lo que falta está en su tabla.
- Modo oscuro y lectores de pantalla en las pantallas del Sprint 4. El modo oscuro solo se revisó en los cambios del
  30/11.
- Las pantallas a 320, 375 y 1280 px no se volvieron a medir sobre `55c71fd` ni con los cambios del 30/11.
- El CI de los cambios del 30/11 se revisa después del push. El de los puntos 11 y 12 (`aa8b17d`) está en verde en las
  5 capas.

## Fuera del alcance

Ninguno declarado por mí. **Actualización (30/11/2026, Leonel):** Amore, Scrum Master del Sprint 4, informó las
respuestas a las 6 decisiones del PDF «Cierre definitivo»: `1 A, 2 B, 3 B, 4 A, 5 B, 6 B`. Están registradas en
`entrega-amore-sprint4.md` y en los contratos de H72, H64, H34 y H51. Ninguna cambia la web.
