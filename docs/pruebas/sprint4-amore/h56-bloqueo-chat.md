# H56: «Desbloquear» solo para quien bloqueó el chat · 30/11/2026

**Probado en emulador** (no en teléfono físico), contra el servidor real (Spring con MySQL) reconstruido con el código de `dev/leonel`.

**Qué estaba mal:** el contrato de Leonel (`docs/api/sprint4-h55.md`, H56) dice que solo quien bloqueó ve «Desbloquear» y que a la
persona bloqueada no se le dice quién bloqueó. La app mostraba «Desbloquear» a las dos personas siempre que el chat estuviera
bloqueado, porque no leía el campo nuevo `bloqueadaPorMi`.

**Qué se cambió:** el modelo de la conversación y de los mensajes lee `bloqueadaPorMi` (opcional: si un servidor viejo no lo manda, la
app actúa como antes). Regla en `domain/Chat.kt` (`puedeDesbloquear`, `textoBloqueo`) y pantalla del chat.

| Caso | Esperado | Obtenido | Captura |
| --- | --- | --- | --- |
| Sin bloqueo, Luis | Botón «Bloquear» | «Bloquear» (pide confirmación) | `1-sin-bloqueo-luis-ve-bloquear.png` |
| Luis bloquea | Luis ve «Desbloquear» y «Bloqueaste esta conversación. No se pueden enviar mensajes.»; el servidor dice `bloqueadaPorMi=true` para Luis y `false` para Ana | Igual | `2-quien-bloqueo-ve-desbloquear.png` |
| Ana, la persona bloqueada | Ningún botón de bloqueo y solo «No puedes enviar mensajes en esta conversación.» (sin decir quién bloqueó) | Igual | `3-la-persona-bloqueada-no-ve-botones.png` |

**Pruebas automáticas:** 8 nuevas (5 de la regla pura y 3 del flujo con el servidor simulado, incluido un servidor que no manda el
campo); la suite de Android queda en **180 de 180**.

**Sin probar:** que Ana, bloqueada, intente desbloquear por la API directamente (lo cubre el contrato del backend, no la app); el
chat con la biblioteca (esas conversaciones no tienen bloqueo en la app).

**Datos de la demo:** para probar se creó un contacto y una conversación entre Ana y Luis (objetos 9 y 10). **Se borraron al
terminar** (conversación, contacto, coincidencia, bloqueo y el aviso que generaron); la base de la presentación quedó como estaba.
