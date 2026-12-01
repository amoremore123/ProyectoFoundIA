# C2 — Pruebas de punta a punta de la web con Playwright

Responsable: Yajaira · Rama: `frontend/web` · Sprint 4 (cierre del proyecto)

## Qué cubren

Recorridos completos en un navegador real (Chrome), contra los **servicios reales de QA**: la web,
Spring, Django, MySQL y Mailpit. **No hay mocks**: el código de verificación se lee del correo que
llega a Mailpit, las publicaciones y reclamos se guardan en la base y el panel acepta el reclamo
con su propia pantalla.

| Archivo | Recorrido | Historias |
| --- | --- | --- |
| `e2e/cuenta.e2e.js` | Registrarse (sin aceptar términos se rechaza), verificar el correo con el código real e iniciar sesión | H11, H12, H33 |
| | El mismo correo no se registra dos veces: aviso general y error junto al campo | H11 |
| | Contraseña incorrecta muestra el error; la correcta entra | H12 |
| `e2e/publicacion.e2e.js` | Publicar un objeto perdido, ver la coincidencia con un hallazgo y contactar; quien encontró recibe el aviso sin el correo de quien perdió | H1, H3, H4, coincidencias y H18 |
| | Sin sesión, Publicar lleva al inicio de sesión | Rutas protegidas |
| | Detalle de un objeto en custodia: sin coincidencias ni errores 404 | M1 (Sprint 4) |
| `e2e/custodia.e2e.js` | Etiqueta escaneada → reclamo con respuesta → la biblioteca acepta **en el panel** → QR de retiro → otra persona ya no puede reclamar | H41, H42, H43, H44 |
| | Una etiqueta falsa se rechaza | H41 |
| `e2e/panel-y-perfil.e2e.js` | Panel: respaldos de la base y de las fotos con el procedimiento de recuperación; crear una campaña con su enlace de origen | H58, H59, H60 |
| | Una cuenta de usuario no entra al panel | H36 |
| | Subir la foto de perfil (archivo real), verla tras recargar y quitarla; un archivo que no es imagen se rechaza | H64 |
| | `?embebido=1`: Términos y Privacidad sin menú, recordado al navegar; `?embebido=0` lo quita | H73 |
| `e2e/chat.e2e.js` | Quien perdió contacta y abre el chat; quien encontró lo ve «sin leer» en otro navegador y responde; el mensaje llega sin recargar; reportar un mensaje; bloquear impide escribir a los dos y desbloquear lo restablece | H55, H56 |
| | Quien reclamó un objeto en custodia escribe a la biblioteca y le envía una foto | H62, H63 |
| | La biblioteca ve el mensaje en su bandeja del panel, responde y la respuesta llega sin recargar | H63 |
| | Una conversación ajena no se abre | H55 |
| `e2e/sprint4-avisos.e2e.js` | Un aviso destacado creado en el panel aparece en Inicio, abre su página y desaparece al retirarlo | H71 |
| | El canal de cada tipo de aviso (teléfono, correo, ambos o solo la bandeja) se guarda en la cuenta | H68 |
| | Un mensaje del chat reportado en la web se resuelve en el panel y el autor recibe la advertencia sin saber quién reportó | H56 |
| | El panel muestra las versiones restaurables; el botón «Restaurar la versión …» exige escribir la versión y RESTAURAR, y se cancela sin restaurar | H70 |
| `e2e/sprint4-difusion.e2e.js` | Una visita y un registro por el enlace de una campaña aparecen en el tablero de alcance del panel (y una recarga no vuelve a contar) | H67 |
| | El panel prepara el texto de una campaña para X con su enlace y registra lo publicado | H66 |
| | Un aviso masivo para el personal de biblioteca se envía tras la vista previa y llega a su bandeja | H69 |
| | En el chat se ve la foto de perfil de la otra persona | H64 |
| `e2e/extras.e2e.js` | Etiqueta QR: el dueño la crea en su perfil; quien la escanea ve solo el nombre, inicia sesión y avisa por el chat; el dueño recibe el aviso y al desactivarla el QR deja de funcionar | Extra 1 |
| | Reconocimiento: al entregar un objeto en la biblioteca aparece «Primera entrega» en el perfil | Extra 5 |
| | Coincidencias: una billetera no trae lentes aunque compartan categoría, lugar y fecha; quien la encontró marca «Ya lo devolví» y ya nadie la puede reclamar | Corrección de coincidencias y cierre |
| | Comparación por imagen: el botón aparece solo cuando la publicación tiene foto (no llama a la IA) | Extra 2 |
| | Panel: el Dashboard muestra el impacto y Estadísticas el mapa de la sede con su filtro | Extras 3 y 4 |

Todas las historias web del Sprint 4 con backend están cubiertas. El chat se agregó el 22/11 con la API de la rama `cierre/sprint4`.

## Resultado del 21/11/2026

**13 de 13 pruebas en verde** (1,4 minutos), con Playwright 1.65.1 y Chrome, contra Spring y
Django de `dev/leonel` (incluye `main`) y MySQL 8.0 con las migraciones H59, H60 y H64.

| # | Prueba | Resultado |
| --- | --- | --- |
| 1 | Registro, verificación con código de Mailpit e ingreso | ✅ |
| 2 | Correo repetido rechazado | ✅ |
| 3 | Contraseña incorrecta y luego correcta | ✅ |
| 4 | Custodia completa con aceptación en el panel y QR | ✅ |
| 5 | Etiqueta falsa | ✅ |
| 6 | Panel: respaldos y campaña nueva | ✅ |
| 7 | Usuario sin acceso al panel | ✅ |
| 8 | Foto de perfil: subir, recargar y quitar | ✅ |
| 9 | Foto de perfil: archivo no válido | ✅ |
| 10 | Páginas embebidas para la app | ✅ |
| 11 | Publicar, coincidencia y contacto | ✅ |
| 12 | Publicar sin sesión | ✅ |
| 13 | Detalle en custodia sin errores | ✅ |

### Hallazgo corregido durante la prueba

El campo del código en `/verificar` tenía `aria-label="Código de 6 dígitos"`, distinto del texto
visible «Código de verificación». Un lector de pantalla lo anunciaba con otro nombre y el control
por voz no lo encontraba por lo que se ve (WCAG 2.5.3). Ahora el nombre es el texto visible y la
cantidad de dígitos va como ayuda (`aria-describedby`). Corregido en `src/pages/Verificar.jsx`.

## Cómo ejecutarlas

1. Levantar los servicios: `docker compose up -d mysql mailpit api admin-api` (sin `down -v`).
2. Levantar el panel: `npm --prefix frontend/admin run dev` (puerto 5174).
3. Desde `frontend/usuario`:

   ```bash
   npm run e2e
   ```

   La web se levanta sola si no está corriendo. Si el panel usa otro puerto:
   `E2E_PANEL=http://localhost:5175 npm run e2e` (en PowerShell: `$env:E2E_PANEL="http://localhost:5175"; npm run e2e`).

4. Informe con capturas de los fallos: `npx playwright show-report e2e-informe`.

Variables opcionales: `E2E_WEB`, `E2E_API`, `E2E_ADMIN_API`, `E2E_MAILPIT`, `E2E_ADMIN_CORREO`,
`E2E_ADMIN_PASSWORD` (por defecto, la cuenta de administrador documentada en `database/seed.sql`).

## Datos que dejan

Cada ejecución crea cuentas `e2e-…@prueba.invalid` (dominio reservado, nunca recibe correo real),
publicaciones con «e2e» en el nombre, una custodia, un reclamo aceptado y una campaña. Las campañas
no se pueden borrar (la API responde `405`). Por eso estas pruebas se corren en la base de QA o de
desarrollo, **nunca sobre datos reales**. Las contraseñas de las cuentas nuevas se generan en cada
ejecución y no se guardan.

## Actualización del 22/11/2026: chat

**17 de 17 pruebas en verde**, con la API de `dev/leonel` más `cierre/sprint4` (chat) y
la migración `migracion_h55_chat.sql` aplicada tras un respaldo. Se agregaron las cuatro pruebas de
`e2e/chat.e2e.js`, incluida la bandeja de la biblioteca en el panel (H63).

## Actualización del 23/11/2026: H56, H68, H70 y H71

**21 de 21 pruebas en verde** (4,6 minutos) con la API de `dev/leonel` (incluye el chat) y las migraciones de
H56, H57, H65, H68, H70, H71 y el script de M1 aplicados tras un respaldo. Se agregaron las cuatro pruebas de
`e2e/sprint4-avisos.e2e.js`.

## Actualización del 23/11/2026 (tarde): H66, H67, H69, H64 y el nuevo H68

**25 pruebas.** En la corrida completa (9,1 minutos) pasaron 24; la de custodia superó el tiempo máximo al
cargar una página con la laptop muy exigida y pasó al repetirla sola (28,7 s). Se agregó
`e2e/sprint4-difusion.e2e.js` y se actualizó la prueba de H68 al canal por tipo de aviso. El tiempo máximo por
prueba subió a 90 s. La bandeja de reportes del chat va del más antiguo al más nuevo, así que la prueba de H56
avanza de página hasta encontrar su reporte.

## Actualización del 24/11/2026: extras

**30 pruebas** con las cinco nuevas de `e2e/extras.e2e.js` (etiqueta QR, reconocimiento, coincidencias
coherentes con el cierre al devolver, comparación por imagen y el panel con impacto y mapa), contra la
API de `frontend/web` con la migración `migracion_extra_etiquetas_qr.sql` aplicada tras un respaldo.

- Corrida completa: **29 de 30 en verde** (6,2 minutos). Falló la primera prueba de la corrida, la del
  chat entre dos navegadores: la respuesta tardó más de los 15 s que espera la prueba, porque la web
  todavía estaba compilando sus pantallas en frío.
- La misma prueba, repetida dos veces seguidas junto con el resto del chat: **8 de 8 en verde**. No es un
  error del chat; si vuelve a pasar en frío, conviene abrir la web una vez antes de correr las pruebas.
- Las pruebas antiguas que contactan por coincidencia (publicación, chat, H56) siguen en verde con la regla
  nueva: sus objetos comparten el nombre («Billetera», «Lentes»).
- La comparación por imagen solo comprueba que el botón aparece: no llama a la IA para no gastar el cupo
  gratuito de Groq. El resultado real con Groq se probó a mano (lentes 95 % ALTO, casaca 0 % BAJO).

## Resultado del 29/11/2026: cierre del Sprint 4 sobre lo integrado

**30 de 30 pruebas en verde** (4,7 minutos), con Playwright 1.65.1 y Chrome, una a la vez.

- Código: `frontend/web` igual a `dev/leonel` (`9fc3f10`), que reúne las tres ramas, más la prueba de H70 actualizada
  al botón de restaurar del panel.
- Servicios: proyecto de Compose aislado `foundia-qa` (MySQL 8.0 nuevo creado con `script.sql`, que trae las 16
  migraciones; 36 tablas), Spring, Django, Mailpit y las dos webs en contenedores. No se usó la base de la
  presentación.

| Archivo | Pruebas | Resultado |
| --- | --- | --- |
| `chat.e2e.js` | 4 (H55, H56, H62, H63) | ✅ 4 |
| `cuenta.e2e.js` | 3 (H11, H12, H33) | ✅ 3 |
| `custodia.e2e.js` | 2 (H41 a H44) | ✅ 2 |
| `extras.e2e.js` | 5 (extras 1 a 5) | ✅ 5 |
| `panel-y-perfil.e2e.js` | 5 (H36, H58, H59, H60, H64, H73) | ✅ 5 |
| `publicacion.e2e.js` | 3 (H1, H3, H4, H18, M1) | ✅ 3 |
| `sprint4-avisos.e2e.js` | 4 (H56, H68, H70, H71) | ✅ 4 |
| `sprint4-difusion.e2e.js` | 4 (H64, H66, H67, H69) | ✅ 4 |

La prueba de H70 abre el formulario de restaurar, comprueba que el envío sigue deshabilitado hasta escribir la versión
y RESTAURAR, y cancela. **No se envió ninguna restauración.** La restauración real la prueba Leonel en su QA.

### Segunda corrida del 29/11/2026, después de las correcciones de pantallas

**29 de 30 en verde** (4,8 minutos), sobre el mismo QA y con las correcciones de `docs/pruebas/sprint4-yajaira/pantallas.md`.

- Falló `chat.e2e.js` › «H63: la biblioteca ve el mensaje en su bandeja del panel y responde»: al responder, el panel
  mostró «Error interno del servidor». En los registros de Spring, `POST /api/conversaciones/{id}/leida` respondió 500
  por `Duplicate entry … for key 'lecturas_chat.uq_lecturas_chat'`: dos marcas de leído de la misma conversación a la
  vez intentan crear la misma fila (`ChatService`, buscar y luego insertar sin bloqueo). El error se repitió en el
  registro, pero no se sabe cuántas veces (ver la nota).
- Es intermitente: repetida dos veces sola, pasó las dos (17,1 s y 16,4 s). La primera corrida del día también pasó.
- No es de la web: es del backend de Spring; no se cambió su capa. **Lo corrigió Leonel el 29/11** (`1a1b287`, con
  `LecturaChatConcurrenteIntegrationTest`). C2 se repitió después del arreglo: ver la
  corrida sobre el código final.
- **Nota:** este documento decía «44 veces en 40 minutos». Era un error: se contaron 44 **líneas** del registro, y
  cada error escribe varias. Los registros de ese QA ya no existen, así que no se puede saber el número real.

## Resultado del 29/11/2026 (noche): código final

**30 de 30 pruebas en verde en la primera corrida** (5,0 minutos, de 11:42 p. m. a 11:47 p. m.), sin fallas, sin pruebas
omitidas y sin reintentos. Punto 11 del PDF «Sprint 4 · Cierre definitivo».

- Código: `55c71fd`, el último de `dev/leonel` al empezar. Es posterior a `e40960a`; los 3 commits de diferencia solo
  cambian documentos y una prueba de Android. Incluye los cambios posteriores a las corridas anteriores: el chat
  (`1a1b287`), el inicio de sesión de las cuentas ADMIN (`335634c`) y el filtro de categorías (`a1df734`).
- Servicios: `foundia-qa` con una **base nueva**. Antes se borraron los volúmenes del QA anterior, así que MySQL 8.0.46
  volvió a cargar `script.sql` y `seed.sql` (36 tablas, 4 cuentas y 6 objetos al empezar). No se usó la base de la
  presentación.
- Playwright 1.65.1 con Chrome, una prueba a la vez, después de `npm ci` en las dos webs.
- **Diferencia con los pasos del PDF:** la web y el panel se probaron en los contenedores que construye
  `docker compose up -d --build`, sin `npm run dev` en `frontend/admin`, porque los dos usan el puerto 5174.

| Archivo | Pruebas | Resultado |
| --- | --- | --- |
| `chat.e2e.js` | 4 | ✅ 4 |
| `cuenta.e2e.js` | 3 | ✅ 3 |
| `custodia.e2e.js` | 2 | ✅ 2 |
| `extras.e2e.js` | 5 | ✅ 5 |
| `panel-y-perfil.e2e.js` | 5 | ✅ 5 |
| `publicacion.e2e.js` | 3 | ✅ 3 |
| `sprint4-avisos.e2e.js` | 4 | ✅ 4 |
| `sprint4-difusion.e2e.js` | 4 | ✅ 4 |

Al terminar se revisaron los registros del QA: ningún choque de `uq_lecturas_chat`, ningún «Error inesperado» en Spring
y ninguna respuesta `500` en Django. La prueba de H70 canceló sin enviar (0 filas en `restauraciones`).

## Resultado del 30/11/2026: FINDI y ojito en las contraseñas

**30 de 30 pruebas en verde en la primera corrida** (5,2 minutos, de 1:04 a. m. a 1:10 a. m.), sin fallas, sin pruebas
omitidas y sin reintentos. Se repitió porque cambiaron FINDI, Iniciar sesión y Crear cuenta.

- Código: `1dab6ff` (`dev/leonel`) más los cambios de FINDI y del ojito, que al correr la prueba todavía no tenían
  commit. Desde `55c71fd`, `dev/leonel` solo cambió documentos y evidencias.
- Servicios: proyecto de Compose aislado `foundia-qa-c2`, con una base nueva (36 tablas, 4 cuentas y 6 objetos al
  empezar) y la web y el panel en contenedores. Se usó ese nombre, en vez de `foundia-qa`, para no borrar los datos del
  QA anterior. El reenvío de correos estaba apagado. No se usó la base de la presentación.
- Playwright 1.65.1 con Chrome, una prueba a la vez. Por archivo: `chat` 4, `cuenta` 3, `custodia` 2, `extras` 5,
  `panel-y-perfil` 5, `publicacion` 3, `sprint4-avisos` 4 y `sprint4-difusion` 4.
- Registros del QA al terminar: ningún choque de `uq_lecturas_chat`, ningún «Error inesperado» en Spring y ninguna
  respuesta `500` en Django. La prueba de H70 canceló sin enviar (0 filas en `restauraciones`).
- **Qué no cubre:** C2 usa los nuevos campos de contraseña, pero no tiene un recorrido para el historial de FINDI ni para
  el ojito. Sus pruebas están en `docs/pruebas/sprint4-yajaira/findi-y-ojito/README.md`.
