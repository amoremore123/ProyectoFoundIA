# Entrega de Yajaira - Sprint 4 (web)

Fecha: 29/11/2026. Rama `frontend/web`, que parte de `dev/leonel` (`9fc3f10`, traída con `--ff-only`) más los
commits de este cierre. Reparto: «Sprint 4 · Cierre del proyecto» y PDF «Sprint 4 · Cierre final» del 28/11/2026.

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
| H70 Versiones restaurables | Lista de versiones e historial (`2e0bc9d`); pruebas actualizadas al botón «Restaurar la versión …» (`d0e233e`) | `2e0bc9d`, `d0e233e` | Probado (C2, 29/11) hasta la doble confirmación y cancelar. **La restauración real no la probé** (la prueba Leonel en su QA) |
| H71 Avisos destacados | Avisos del panel en Inicio, con su página y su retiro | `2e0bc9d`, `ff84947` | Probado (C2, 29/11) |
| M1 | Detalle de un objeto en custodia sin coincidencias; solo categorías activas en Publicar | `5d9b9d6`, `ff84947` | Probado (C2, 29/11) |

## Lo que hizo otra persona en mi capa

H62 (fotos privadas en web y panel), H70 (botón de restaurar) y H34 (pantalla de eliminaciones): Amore, 27/11,
commits `0eafacb`, `ba4c869` y `964f236`. Yo actualicé las pruebas de H70 a ese botón (`d0e233e`).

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

- **C2 (Playwright 1.65.1, Chrome), 29/11/2026**, contra el QA aislado `foundia-qa` (MySQL 8 nuevo con las 16
  migraciones):
  - Primera corrida: **30 de 30 en verde**.
  - Segunda corrida, después de las correcciones de pantallas: **29 de 30**. Falló H63 por un error del backend
    (ver «Hallazgo»); repetida dos veces sola, pasó las dos.
- **Vitest**: panel 103 y web de usuarios 372, todas en verde.
- **Pantallas a 320, 375 y 1280 px** (`docs/pruebas/sprint4-yajaira/pantallas.md`): 12 páginas (las 13 pantallas del
  PDF; Campañas y Alcance son la misma página), con captura, contraste (axe, WCAG AA), teclado y desborde. Se
  corrigieron 7 fallas (desborde del panel en celular, 4 de contraste, la lista del chat y dos campos de foto sin
  nombre). Al final no queda ninguna.

## Hallazgo

`POST /api/conversaciones/{id}/leida` (Spring) responde 500 de forma intermitente: dos marcas de leído de la misma
conversación a la vez intentan crear la misma fila de `lecturas_chat` (`Duplicate entry … uq_lecturas_chat`). En el QA
apareció 44 veces en 40 minutos y una vez hizo fallar la respuesta del panel en H63. Es de la capa de Leonel: no lo
cambié. **Corregido por Leonel el 29/11** (`1a1b287`, con la prueba `LecturaChatConcurrenteIntegrationTest`; detalle en
`docs/api/sprint4-h55.md`). No volví a correr C2 después de su arreglo.

## Lo que no está probado y por qué

- H57 y H61 de punta a punta: solo tienen pruebas de Vitest; no hay recorrido de C2 para ellos.
- La restauración real de H70: es una prueba destructiva y le toca a Leonel en su QA.
- La pantalla de eliminaciones de cuenta (H34) con una cuenta que tenga datos: la hizo Amore; en las pantallas solo
  revisé la lista.
- La web desde un celular por `https://IP:8443` (punto 5.3.4, opcional): depende del HTTPS en la laptop de Amore.
- Modo oscuro y lectores de pantalla en las pantallas del Sprint 4.
- El CI de GitHub: no lo pude consultar desde mi equipo (no hay `gh`); se revisa en GitHub después del push.

## Fuera del alcance

Ninguno declarado por mí. Las decisiones del equipo del 28/11 (sección 3.1 del PDF) están pendientes: no hay
respuesta escrita en el grupo que pueda citar aquí.
