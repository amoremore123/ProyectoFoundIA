# Entrega de Leonel — Sprint 4 (backend y cierre)

Documento: 28/11/2026, actualizado el 29/11/2026. Reparto de referencia: PDF «FoundIA-Sprint4-Reparto-del-equipo» del 17/11/2026 y
[`docs/planificacion/sprint4-cierre-del-proyecto.md`](../planificacion/sprint4-cierre-del-proyecto.md).

| Rama | Contenido |
| --- | --- |
| `dev/leonel` | Backend del Sprint 4 (Spring, Django, base de datos, respaldos y Docker), más la web (`frontend/web`) y Android (`mobile/android`) ya integradas |
| `main` | Todavía en el cierre del Sprint 3 (`cb96623`, etiqueta `sprint-3`). El Sprint 4 pasa a `main` solo con autorización escrita del equipo (C1c) |

No se hizo push forzado. La web de mis historias es de Yajaira y la capa Android, de Amore (ver
[entrega de Amore](entrega-amore-sprint4.md)). Cada historia empezó por su contrato en `docs/api/sprint4-*.md`.

## Mis historias

| Historia | Backend | Commits | Estado |
| --- | --- | --- | --- |
| M1 Categorías de prueba | Desactivar por nombre «Accesorios QA semanal» y «Accesorios QA React», sin borrar datos (`database/datos_m1_desactivar_categorias_qa.sql`) | `318ff21`, `87a2d7b`, `7718515` | Terminada |
| H55 Chat | Validar y migrar el chat que Amore escribió en `cierre/sprint4` (`e407eeb`); integrado el 22/11 (`e23d9a2`) y probado contra MySQL real | `d826d50`, `7b84ad1` | Terminada |
| H56 Bloquear o reportar | Bandeja del panel para resolver los reportes de mensajes: descartar, advertir o suspender, auditado | `362178b`, `d149e8f`, `f951066` | Terminada |
| H57 Push | Tabla `dispositivos`, `POST` y `DELETE /api/dispositivos`, envío con Firebase Cloud Messaging respetando las preferencias. Sin cuenta de servicio, el aviso se guarda y no hay 500 | `c433b6e`, `a6cc148`, `e520549`, `23f2998`, `c7af33b` | Terminada. Probado de punta a punta **en emulador** el 29/11 con Amore: push con la app cerrada. **Sin probar en un teléfono físico** |
| H72 Firebase Auth | `POST /api/auth/firebase-token` con UID estable, revocado al cerrar en todos los dispositivos, al suspender y al eliminar la cuenta | `87cc188`, `feb3ca1`, `69c4f70`, `5003a96`, `b4bca2b` | Backend verificado con Firebase real; la app entra a Firebase Auth en emulador (29/11). Decisión 1: **A**, se queda como está. **Docente: no se pudo confirmar** (decisión 6, B) |
| H64 Foto de perfil | Foto privada (`POST`/`DELETE`/`GET /api/perfil/foto`), `/uploads/perfiles/**` bloqueado y foto de la otra persona en el chat | `74c6a23`, `ebcf211`, `fe6e264`, `9aefbb0`, `bf7d6d0` | Terminada. Decisión 4: **A**, solo la ve quien conversa (como está) |
| H59 Respaldo de fotos | Archivo comprimido con huella SHA-256 junto al respaldo de la base, en solo lectura | `4293442`, `0a0d6cb`, `da87951`, `3c29c73`, `e8aaa8c` | Terminada |
| H58 Recuperación | `scripts/recuperar_todo.sh`: base y fotos en un entorno aislado; pérdida de volúmenes simulada y medida | `91dcae9`, `a5d40e9` | Terminada |
| H60 Campañas | Campañas con enlace de origen en Django | `ae2f9a1`, `8b8a8c8` | Terminada |
| H65 Sin conexión | `Idempotency-Key` en mensajes y publicaciones: reintentar no duplica | `a880040`, `489a541`, `e0c7936`, `b1a7f3a` | Terminada |
| H66 Promociones | Texto con el enlace de la campaña y registro de lo publicado, sin conectar las redes | `3e11a15`, `a9847c8`, `e79c2e9` | Terminada |
| H67 Alcance de campañas | Visitas y registros por origen, sin datos personales, con límite por IP | `1d7e4d8`, `5794192`, `57f4426`, `d42a0b0` | Terminada (ver «Límites» por la IP en Docker Desktop) |
| H68 Canal por tipo de aviso | Push, correo, ambos o solo bandeja por cada tipo; correo por Mailpit | `6130385`, `11d79cf`, `1f04350`, `6d92bc1`, `11be39a`, `789b336`, `a024ac2` | Terminada |
| H69 Avisos masivos | Envío desde el panel con vista previa, límite, confirmación y registro | `25068c7`, `a7c902f`, `bd09c17` | Terminada |
| H70 Restaurar una versión | Ensayo y aplicación con respaldo previo; pedirla desde el panel con doble confirmación y modo mantenimiento (503 en las escrituras de Spring y Django) | `24827fe`, `ccc8c8a`, `aa71880`, `79b35bf`, `87667de`, `3b52335`, `0aa10a8`, `5c922ac`, `a18aadf`, `16bbb50` | Terminada. Restauración real pedida con el botón del panel el 29/11; se corrigió un hueco del modo mantenimiento (`335275c`) |
| H71 Avisos destacados | Crear, editar y retirar con vigencia; solo los vigentes son públicos | `0d80286`, `328347e`, `335f4a4`, `f2004cc` | Terminada |
| H61 · H62 · H63 | Solo lectura al recuperar el objeto; fotos del chat privadas, entregadas solo con sesión (`MigradorFotosChat` mueve las anteriores) | `9c5357b`, `a28e998`, `1b0cb9e` | Terminadas. H63 venía en el código de Amore y se validó con H55 |
| H36 (Sprint 3) Cuentas ADMIN | La web y la app rechazan las cuentas `ADMIN` con `403` y las mandan al panel (mínimo privilegio); con contraseña incorrecta, el `401` de siempre | `335634c`, `8ddfa92` | Terminada el 29/11. `BIBLIOTECA` sigue entrando: pendiente de decisión del equipo |
| H34 Eliminación real (pedida por el equipo) | Atender o rechazar desde el panel, anonimizar los datos (Ley 29733), borrar las fotos y no revivir cuentas al restaurar | `e6d909b`, `005bae1`, `b8c1cba`, `513a2c8`, `18e9022` | Terminada. El plazo **no se pudo confirmar con el docente** (decisión 6, B) |

Contratos: [M1](../api/sprint4-m1.md), [H55](../api/sprint4-h55.md), [H56](../api/sprint4-h56.md),
[H57](../api/sprint4-h57.md), [H58](../api/sprint4-h58.md), [H59](../api/sprint4-h59.md),
[H60](../api/sprint4-h60.md), [H64](../api/sprint4-h64.md), [H65](../api/sprint4-h65.md),
[H66](../api/sprint4-h66.md), [H67](../api/sprint4-h67.md), [H68](../api/sprint4-h68.md),
[H69](../api/sprint4-h69.md), [H70](../api/sprint4-h70.md), [H71](../api/sprint4-h71.md),
[H72](../api/sprint4-h72.md) y [H34](../api/sprint4-h34-eliminacion-real.md). Cada uno termina con su
verificación contra MySQL real y, al 29/11, con el estado de la web y de Android.

## Base de datos

Las 16 migraciones del Sprint 4 son idempotentes y se aplican con respaldo previo, en el orden del README.
`script.sql` ya las trae para una instalación nueva. La de las etiquetas QR
(`migracion_extra_etiquetas_qr.sql`) es de Yajaira y es obligatoria: sin ella el chat responde 500.

## Trabajo transversal

| Qué | Commits |
| --- | --- |
| Responder 405 y 415 en lugar de 500 ante un método o tipo de contenido no admitido | `dc7f247` |
| Errores de Django con `status` y `mensaje`, como Spring, sin quitar `detail` | `05da2af` |
| Hora de Lima en etiquetas, constancias, reportes y filtros por día del panel | `0e613e7`, `82e3ac7` |
| Candado del respaldo: se suelta tras cada respaldo y al apagar el servicio | `76a2b81` (Amore agregó el 27/11 el reintento en minutos: `48e8fcc`) |
| Swagger/OpenAPI, apagado salvo `SWAGGER_HABILITADO=true` | `2f8517c` |
| README: migraciones, `.env` obligatorio y HTTPS local | `f088f21`, `08a12b9` y anteriores |
| H55: marcar como leída sin `500` con pedidos simultáneos (hallazgo de Yajaira en C2) | `1a1b287` |
| H70: el modo mantenimiento sigue hasta ver terminada la restauración, también mientras se carga la versión | `335275c` |
| Filtro de categorías: las que ya no se usan, al final y en su propio grupo (web, con permiso del equipo) | `a1df734` |

## Cierre del proyecto

| Tarea | Estado |
| --- | --- |
| C1a Integración | Hecha. Chat el 22/11 (`e23d9a2`), Android el 26/11 (`e6562d5`, un conflicto en `.gitignore`), web el 27/11 (la integró Amore con los arreglos pedidos). El 28/11 se recuperaron tres cambios míos que se perdieron al resolver `docker-compose.yml` (`22407a1`). El 29/11 entraron lo último de la web (`ac9aa42`, `042e1e1`) y de Android (`98bd947`; Amore unió el resto en `b63e449`) |
| C1b HTTPS | Hecho en local con proxy inverso y certificado (`2e92a66`, [guía](https-local.md)). Probado en QA el 28/11: los cuatro puertos, certificado válido para la IP, CORS y el límite de H67. En la laptop de Amore los cuatro puertos abren desde un celular por Wi-Fi, con capturas (29/11). **Falta** la app por HTTPS en un teléfono físico |
| C1c `main` y etiqueta | Pendiente: al final, con autorización escrita del equipo |
| C4 Documentación, video y ensayo | Documentación del backend: contratos, README y esta entrega. **Faltan** el video y el ensayo con los tres |

**Fuera del alcance:** publicar FoundIA en internet con un dominio y un certificado público. Se presenta en
local, en la laptop de Amore (decisión del equipo del 28/11).

## Validación

CI de GitHub sobre `dev/leonel` (`042e1e1`, 29/11/2026), todo junto: **Spring 637 pruebas, 0 fallos**;
**Django 247, OK**; **web de usuarios 374** y **panel 103** en verde; **Android 172 unitarias**. Una prueba de Android
(`soloLaBusquedaMasRecienteActualizaLaPantalla`) falló una vez en `b63e449` y pasó al relanzarla: es inestable. La CI no prueba
`docker-compose.yml`; por eso los cambios perdidos al integrar no los detectó (ver C1a).

## Límites y lo que no está probado

- **Push con la app cerrada (H57) y Firebase Auth (H72):** probados de punta a punta en emulador el 29/11; **no en un
  teléfono físico** (el equipo no tiene un Android propio).
- **Decisiones del 30/11/2026** (PDF «Cierre definitivo»; respuestas `1 A, 2 B, 3 B, 4 A, 5 B, 6 B` informadas por Amore,
  Scrum Master del Sprint 4; si el grupo escribió otra cosa, manda lo del grupo): H72 y H64 se quedan como están;
  Google Maps, Crashlytics con APK firmado y TalkBack (H51) quedan **fuera del alcance**; la consulta al docente
  (Firebase Auth y plazo de H34) **no se pudo confirmar** y queda como riesgo abierto.
- **H34 con datos desde el panel:** hecho por Yajaira el 29/11 (25 de 25, `docs/pruebas/sprint4-yajaira/h34/README.md`).
- **Límite por IP de H67 y FINDI:** Docker Desktop en Windows no deja ver la IP real de los teléfonos, así que
  el límite cuenta a todos los visitantes juntos (30 visitas por minuto). Leer `X-Forwarded-For` se probó y se
  descartó: permitía inventarse una IP en cada visita.

## Trabajo de otras personas en mi capa

- **Yajaira**, en `frontend/web`: Swagger y hora de Lima (duplicados de los míos; al integrar se dejó una sola
  versión), Actuator, caché de categorías, correos con logo, secretos en `.env`, etiquetas QR, coincidencias
  por imagen, reconocimiento y fotos de los datos de ejemplo, con sus pruebas. Se hizo sin coordinarlo
  conmigo.
- **Amore**, el 27/11: integró la web en `dev/leonel` con los arreglos que se le pidieron a Yajaira y agregó
  el reintento del candado del respaldo (`48e8fcc`). El 29/11 unió `mobile/android` en `dev/leonel` (`b63e449`).
- **Yo en la capa de otros (29/11, con permiso del equipo):** en la web, el mensaje para cuentas `ADMIN` en el inicio
  de sesión (`335634c`) y el filtro de categorías (`a1df734`).

## Errores míos en este sprint

- Dejé la integración para el final: en el Sprint 3 se integró el 5/11 y el 8/11; en este, recién del 22 al
  27/11.
- Llevé el Sprint 3 a `main` el 19/11 sin la etiqueta `sprint-3`; faltó una semana (se puso el 26/11).
- Anoté una confirmación del equipo sobre H72 que nadie había dado. Se deshizo antes de subirla.
- Mi arreglo del candado dejaba perder un día de respaldo tras un apagado forzado; lo cerró Amore.
- Dos errores míos aparecieron recién al probar de verdad: el `500` al marcar como leída (lo encontró Yajaira en C2)
  y el hueco del modo mantenimiento de H70 (lo encontré en la restauración real). Los dos tenían pruebas automáticas
  que no ejercitaban pedidos simultáneos ni la carga real de la base.
