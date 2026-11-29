# Entrega de Leonel — Sprint 4 (backend y cierre)

Documento: 28/11/2026. Reparto de referencia: PDF «FoundIA-Sprint4-Reparto-del-equipo» del 17/11/2026 y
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
| H57 Push | Tabla `dispositivos`, `POST` y `DELETE /api/dispositivos`, envío con Firebase Cloud Messaging respetando las preferencias. Sin cuenta de servicio, el aviso se guarda y no hay 500 | `c433b6e`, `a6cc148`, `e520549`, `23f2998`, `c7af33b` | Backend terminado. **Falta** ver llegar un push a un teléfono con la app cerrada |
| H72 Firebase Auth | `POST /api/auth/firebase-token` con UID estable, revocado al cerrar en todos los dispositivos, al suspender y al eliminar la cuenta | `87cc188`, `feb3ca1`, `69c4f70`, `5003a96`, `b4bca2b` | Backend verificado con Firebase real. **Pendiente:** decisión A o B del equipo y confirmación con el docente |
| H64 Foto de perfil | Foto privada (`POST`/`DELETE`/`GET /api/perfil/foto`), `/uploads/perfiles/**` bloqueado y foto de la otra persona en el chat | `74c6a23`, `ebcf211`, `fe6e264`, `9aefbb0`, `bf7d6d0` | Terminada. **Pendiente:** decisión 5 del reparto |
| H59 Respaldo de fotos | Archivo comprimido con huella SHA-256 junto al respaldo de la base, en solo lectura | `4293442`, `0a0d6cb`, `da87951`, `3c29c73`, `e8aaa8c` | Terminada |
| H58 Recuperación | `scripts/recuperar_todo.sh`: base y fotos en un entorno aislado; pérdida de volúmenes simulada y medida | `91dcae9`, `a5d40e9` | Terminada |
| H60 Campañas | Campañas con enlace de origen en Django | `ae2f9a1`, `8b8a8c8` | Terminada |
| H65 Sin conexión | `Idempotency-Key` en mensajes y publicaciones: reintentar no duplica | `a880040`, `489a541`, `e0c7936`, `b1a7f3a` | Terminada |
| H66 Promociones | Texto con el enlace de la campaña y registro de lo publicado, sin conectar las redes | `3e11a15`, `a9847c8`, `e79c2e9` | Terminada |
| H67 Alcance de campañas | Visitas y registros por origen, sin datos personales, con límite por IP | `1d7e4d8`, `5794192`, `57f4426`, `d42a0b0` | Terminada (ver «Límites» por la IP en Docker Desktop) |
| H68 Canal por tipo de aviso | Push, correo, ambos o solo bandeja por cada tipo; correo por Mailpit | `6130385`, `11d79cf`, `1f04350`, `6d92bc1`, `11be39a`, `789b336`, `a024ac2` | Terminada |
| H69 Avisos masivos | Envío desde el panel con vista previa, límite, confirmación y registro | `25068c7`, `a7c902f`, `bd09c17` | Terminada |
| H70 Restaurar una versión | Ensayo y aplicación con respaldo previo; pedirla desde el panel con doble confirmación y modo mantenimiento (503 en las escrituras de Spring y Django) | `24827fe`, `ccc8c8a`, `aa71880`, `79b35bf`, `87667de`, `3b52335`, `0aa10a8`, `5c922ac`, `a18aadf`, `16bbb50` | Backend verificado con MySQL real (script y panel). **Falta** una restauración pedida con el botón nuevo del panel |
| H71 Avisos destacados | Crear, editar y retirar con vigencia; solo los vigentes son públicos | `0d80286`, `328347e`, `335f4a4`, `f2004cc` | Terminada |
| H61 · H62 · H63 | Solo lectura al recuperar el objeto; fotos del chat privadas, entregadas solo con sesión (`MigradorFotosChat` mueve las anteriores) | `9c5357b`, `a28e998`, `1b0cb9e` | Terminadas. H63 venía en el código de Amore y se validó con H55 |
| H34 Eliminación real (pedida por el equipo) | Atender o rechazar desde el panel, anonimizar los datos (Ley 29733), borrar las fotos y no revivir cuentas al restaurar | `e6d909b`, `005bae1`, `b8c1cba`, `513a2c8`, `18e9022` | Terminada. **Pendiente:** confirmar el plazo con el docente |

Contratos: [M1](../api/sprint4-m1.md), [H55](../api/sprint4-h55.md), [H56](../api/sprint4-h56.md),
[H57](../api/sprint4-h57.md), [H58](../api/sprint4-h58.md), [H59](../api/sprint4-h59.md),
[H60](../api/sprint4-h60.md), [H64](../api/sprint4-h64.md), [H65](../api/sprint4-h65.md),
[H66](../api/sprint4-h66.md), [H67](../api/sprint4-h67.md), [H68](../api/sprint4-h68.md),
[H69](../api/sprint4-h69.md), [H70](../api/sprint4-h70.md), [H71](../api/sprint4-h71.md),
[H72](../api/sprint4-h72.md) y [H34](../api/sprint4-h34-eliminacion-real.md). Cada uno termina con su
verificación contra MySQL real y, al 28/11, con el estado de la web y de Android.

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

## Cierre del proyecto

| Tarea | Estado |
| --- | --- |
| C1a Integración | Hecha. Chat el 22/11 (`e23d9a2`), Android el 26/11 (`e6562d5`, un conflicto en `.gitignore`), web el 27/11 (la integró Amore con los arreglos pedidos). El 28/11 se recuperaron tres cambios míos que se perdieron al resolver `docker-compose.yml` (`22407a1`) |
| C1b HTTPS | Hecho en local con proxy inverso y certificado (`2e92a66`, [guía](https-local.md)). Probado en QA el 28/11: los cuatro puertos, certificado válido para la IP, CORS y el límite de H67. **Falta** la prueba en la laptop de Amore con un celular y la app |
| C1c `main` y etiqueta | Pendiente: al final, con autorización escrita del equipo |
| C4 Documentación, video y ensayo | Documentación del backend: contratos, README y esta entrega. **Faltan** el video y el ensayo con los tres |

**Fuera del alcance:** publicar FoundIA en internet con un dominio y un certificado público. Se presenta en
local, en la laptop de Amore (decisión del equipo del 28/11).

## Validación

CI de GitHub sobre `dev/leonel` (`2e92a66`, 28/11/2026), todo junto: **Spring 630 pruebas, 0 fallos**;
**Django 245, OK**; web de usuarios y panel en verde; **Android 159 unitarias**. La CI no prueba
`docker-compose.yml`; por eso los cambios perdidos al integrar no los detectó (ver C1a).

## Límites y lo que no está probado

- **Push con la app cerrada (H57):** el servidor envía con Firebase real, pero nunca se vio llegar a un
  teléfono. Se prueba con Amore: la cuenta de servicio la tengo yo y el teléfono, ella.
- **H72:** sigue pendiente la decisión A o B (revocar o no al cerrar sesión en un solo teléfono) y la
  confirmación del docente.
- **Límite por IP de H67 y FINDI:** Docker Desktop en Windows no deja ver la IP real de los teléfonos, así que
  el límite cuenta a todos los visitantes juntos (30 visitas por minuto). Leer `X-Forwarded-For` se probó y se
  descartó: permitía inventarse una IP en cada visita.
- **H70 desde el panel nuevo:** la restauración pedida con el botón que agregó Amore el 27/11 no se ha
  aplicado de verdad.
- **H34 con el panel nuevo:** se probó con una cuenta vacía; falta con una cuenta con publicaciones, fotos y
  chat.

## Trabajo de otras personas en mi capa

- **Yajaira**, en `frontend/web`: Swagger y hora de Lima (duplicados de los míos; al integrar se dejó una sola
  versión), Actuator, caché de categorías, correos con logo, secretos en `.env`, etiquetas QR, coincidencias
  por imagen, reconocimiento y fotos de los datos de ejemplo, con sus pruebas. Se hizo sin coordinarlo
  conmigo.
- **Amore**, el 27/11: integró la web en `dev/leonel` con los arreglos que se le pidieron a Yajaira y agregó
  el reintento del candado del respaldo (`48e8fcc`).

## Errores míos en este sprint

- Dejé la integración para el final: en el Sprint 3 se integró el 5/11 y el 8/11; en este, recién del 22 al
  27/11.
- Llevé el Sprint 3 a `main` el 19/11 sin la etiqueta `sprint-3`; faltó una semana (se puso el 26/11).
- Anoté una confirmación del equipo sobre H72 que nadie había dado. Se deshizo antes de subirla.
- Mi arreglo del candado dejaba perder un día de respaldo tras un apagado forzado; lo cerró Amore.
