# H34: eliminar una cuenta con datos desde la pantalla del panel

Responsable: Yajaira · 29/11/2026 · Punto 12 del PDF «Sprint 4 · Cierre definitivo»

**Resultado: 25 de 25 comprobaciones correctas.** Código `55c71fd` (`dev/leonel`, posterior a `e40960a`).

## Dónde y cómo se probó

- Solo en el QA aislado `foundia-qa`, con una base nueva (MySQL 8.0.46, `script.sql` y `seed.sql`), Spring, Django,
  Mailpit y las dos webs en contenedores. El script se niega a correr si MySQL, Spring o Django no son de `foundia-qa`.
- `recorrido_h34.mjs` (Playwright 1.65.1 con Chrome) hace con clics el registro, la verificación, la publicación con
  foto, el chat con foto, la solicitud en Perfil, la vista previa y la eliminación en el panel. La otra persona y su
  publicación se crean por la API.
- Además de la pantalla, se revisan las respuestas de la API, la base, los archivos del volumen y Mailpit.
- Las fotos son dibujos hechos para la prueba y la cuenta es ficticia (`@prueba.invalid`). La contraseña es al azar y no
  se guarda.

## Resultados

| # | Caso | Esperado | Obtenido | Resultado |
| --- | --- | --- | --- | --- |
| 1 | Cuenta de prueba creada y verificada desde la web | Cuenta ACTIVO | id 40, ACTIVO | ✅ |
| 2 | Publicación con foto, creada desde la web | La foto se sirve (200) | objeto 28, foto 200 | ✅ |
| 3 | Chat con foto, enviado desde la web | La otra persona ve la foto (200) | conversación 8, foto 200 | ✅ |
| 4 | Archivos de las dos fotos en el volumen | Existen los dos | 2 | ✅ |
| 5 | Solicitud enviada desde Perfil | PENDIENTE; la cuenta sigue activa | PENDIENTE / ACTIVO | ✅ |
| 6 | Vista previa en el panel | 1 publicación, 1 foto de publicación, 1 mensaje y 1 foto del chat | 1, 1, 1, 1 | ✅ |
| 7 | Escribir otro correo en el panel | «Atender y eliminar» deshabilitado | Deshabilitado | ✅ |
| 8 | Panel, solicitudes atendidas | ATENDIDA, sin nombre ni correo de la persona | Cuenta eliminada eliminada-40@foundia.invalid 29/11/26, 11:48 p. m. 2026-12-11 ATENDIDA Ver | ✅ |
| 9 | Iniciar sesión con el correo y la contraseña de antes (API) | 401 | 401 | ✅ |
| 10 | Usar la sesión abierta antes de la eliminación (API) | 401 | 401 | ✅ |
| 11 | Iniciar sesión desde la pantalla de la web | 401 y sigue en el inicio de sesión | 401, /login | ✅ |
| 12 | Cuenta en la base | Cuenta eliminada, apellido vacío, eliminada-40@foundia.invalid, ELIMINADO | Cuenta eliminada /  / eliminada-40@foundia.invalid / ELIMINADO / sin foto | ✅ |
| 13 | Publicación en la base | ELIMINADO, descripción reemplazada, sin ubicación y 0 fotos | ELIMINADO / [eliminada a pedido de la persona] / sin ubicación / 0 | ✅ |
| 14 | Abrir la publicación eliminada | 404 | 404 | ✅ |
| 15 | Mensaje del chat en la base | Mensaje eliminado, sin foto | Mensaje eliminado / sin foto | ✅ |
| 16 | Foto de la publicación (misma dirección que antes daba 200) | 404 | 404 (a los 50 s) | ✅ |
| 17 | Foto del chat, pedida por la otra persona (antes daba 200) | 404 | 404 | ✅ |
| 18 | Archivos de las dos fotos en el volumen | Ninguno | 0 (a los 50 s) | ✅ |
| 19 | Tabla archivos_por_borrar | 0 filas | 0 | ✅ |
| 20 | Chat que ve la otra persona | «Cuenta eliminada» y «Mensaje eliminado», sin nombre, apellido, correo ni texto | Mensajes C Cuenta eliminada Termo verde e75f8f52 Cuenta eliminada Mensaje eliminado 11:48 p. m. Reportar La conversación terminó: el objeto ya se resolvió. Puedes seguir leyendo los mensajes. | ✅ |
| 21 | Chat que ve la otra persona: fotos y escritura | 0 fotos y sin campo para escribir | 0 fotos, 0 campos | ✅ |
| 22 | Lista de conversaciones (API): datos de la persona eliminada | Ninguno | Ninguno | ✅ |
| 23 | Mensajes de la conversación (API): datos de la persona eliminada | Ninguno | Ninguno | ✅ |
| 24 | Avisos de la otra persona (API): datos de la persona eliminada | Ninguno | Ninguno | ✅ |
| 25 | Correo de confirmación en Mailpit | Llega a la dirección original | FoundIA / Tu cuenta fue eliminada | ✅ |

Los segundos de las fotos se cuentan desde que empezó esa comprobación, no desde la eliminación. Spring borra los
archivos anotados cada minuto. Los valores completos están en `resultados.json`.

## Capturas

| Captura | Qué muestra |
| --- | --- |
| [01](01-publicacion-con-foto.jpg) | La publicación con su foto, antes de la eliminación |
| [02](02-chat-antes-la-otra-persona.jpg) | El chat con la foto y el nombre, como lo ve la otra persona antes |
| [03](03-solicitud-en-perfil.jpg) | La solicitud «Pendiente de revisión» en Perfil |
| [04](04-panel-vista-previa.jpg) | La vista previa en el panel: 1 publicación, 1 foto, 1 mensaje y 1 foto del chat |
| [05](05-panel-confirmacion.jpg) | El correo escrito y la confirmación en el panel |
| [06](06-panel-atendida-anonimizada.jpg) | «Cuenta eliminada.» y la solicitud ATENDIDA sin nombre ni correo |
| [07](07-no-puede-iniciar-sesion.jpg) | La persona ya no puede iniciar sesión (respuesta 401) |
| [08](08-chat-despues-la-otra-persona.jpg) | El mismo chat después: «Cuenta eliminada» y «Mensaje eliminado», sin foto ni campo para escribir |

## Primer intento

El primer intento se detuvo después de confirmar la eliminación. La eliminación sí se había hecho: Django respondió
`200`, la cuenta quedó anonimizada y llegó el correo. Falló el script, que buscaba «Cuenta eliminada.» como texto exacto
y el aviso del panel lo muestra junto a «Éxito». Se corrigió esa búsqueda y se repitió **todo** con otra cuenta; los
resultados y las capturas son del segundo intento. Por eso en la captura 06 hay dos solicitudes atendidas (la
`eliminada-38`, del primero, y la `eliminada-40`, del segundo).

## Observaciones (no se cambió código)

1. **El aviso del chat no explica la causa.** La otra persona lee «La conversación terminó: el objeto ya se resolvió»,
   pero se cerró porque se eliminó la cuenta. Es un texto de la web (`Conversacion.jsx`).
2. **El nombre del objeto se conserva** en el chat. El contrato no pide borrarlo: solo la descripción, la ubicación y las
   fotos. Si alguien escribe un dato personal en el nombre de su publicación, seguiría visible. Es una decisión del
   equipo.

No se corrigieron para que C2 siga correspondiendo al código que se entrega.

## Lo que no cubre esta prueba

- Foto de perfil, dispositivos, reclamos, reportes y publicaciones en custodia o recuperadas (la vista previa mostró 0 o
  «No»).
- Rechazar la solicitud desde el panel.
- Volver a registrarse con el mismo correo ni restaurar una versión anterior.

## Cómo repetirla

Con el QA encendido, desde la raíz del repositorio y con dos imágenes JPG o PNG. Vuelve a escribir las capturas y
`resultados.json`:

```bash
node docs/pruebas/sprint4-yajaira/h34/recorrido_h34.mjs "$(pwd -W)" ruta/foto-objeto.jpg ruta/foto-chat.jpg
```
