# Entrega de Amore · Sprint 4 (Android)

Rama: `mobile/android`. Fecha de esta versión: 29/11/2026 (corregida el 27/11; la del 24/11 se escribió antes de usar el teléfono). Lo que dice «probado en
emulador» se ejecutó en el emulador (Medium_Phone) contra el backend real de QA (MySQL 8). Lo que dice «probado en teléfono»
se ejecutó el 24/11 en un **moto g(20) prestado por una compañera** (Amore solo tiene iPhone). Evidencias en
`docs/pruebas/sprint4-amore/` y `docs/pruebas/sprint4-amore/telefono-fisico/`.

## Qué se entrega

| Historia | Qué hace la app | Estado |
| --- | --- | --- |
| M1 | Teclado sin hueco, «En custodia» en un solo lugar, categorías ordenadas | Probado en emulador |
| M3 | Búsqueda avanzada (ubicación, fechas, radio, chips de filtros) | Probado en emulador contra la API real |
| M4 | Ubicación con GPS, lugares del campus y mapa con el punto de la publicación: **OpenStreetMap** (gratis, sin clave) y Google Maps solo si el equipo configura una clave (la clave va fuera de Git) | GPS y mapa de OpenStreetMap probados en emulador; Google Maps no probado (Google Cloud pide facturación y no se usó) |
| M5 | Editar y eliminar mis publicaciones | Probado en emulador el 29/11 (editar, cancelar y confirmar la eliminación) y en la API real (`403` a otra persona). La lista se actualiza sola tras editar (corregido el 29/11). Ver `emulador-6-3.md` |
| M6 | Búsqueda por foto | Probado en emulador el 29/11: aviso de privacidad y mensaje claro cuando el servidor no tiene IA. **Se corrigió un error que la hacía fallar siempre.** El resultado real de la búsqueda **no se probó** (el QA no tiene clave de IA) |
| H73 | WebView restringido a nuestro servidor (JavaScript solo del dominio propio, sin acceso a archivos) | Probado en emulador el 29/11 por HTTPS: la política de privacidad abre dentro de la app y el enlace de Tecsup abre Chrome |
| H55 a H63 | Chat: lista, envío, fotos, bloquear, reportar, solo lectura y chat con la biblioteca | Probado en emulador con el backend real |
| H62 | Las fotos del chat son privadas: se piden con la sesión, solo a rutas del chat | Probado en emulador |
| H64 | Foto de perfil propia (ver, cambiar, quitar) y foto de la otra persona dentro del chat | Probado en emulador |
| H65 | Sin conexión: el chat se lee y se escribe, y las publicaciones sin foto quedan en cola; cada envío lleva `Idempotency-Key` | Probado en emulador: se apagó la API, se escribió, y al volver llegó **una sola vez** |
| H68 | Canal (teléfono, correo, ambos o solo bandeja) por cada tipo de aviso | Probado en emulador contra la API real |
| H71 | Avisos destacados arriba de Inicio | Probado en emulador |
| H57 | Registro del teléfono para push, canales `avisos` y `mensajes`, abrir la pantalla del aviso | Probado en emulador el 29/11 (push con la app cerrada, al tocar abre las novedades, permiso negado). **Sin probar en teléfono físico** |
| H72 | Entrada a Firebase con el token personalizado | Probado en emulador el 29/11: la app entra y el usuario aparece en Firebase Authentication. Faltan «cerrar sesión en todos los dispositivos» y la decisión A o B |

## Pruebas

- Unitarias: **165 de 165** (corrida del 29/11; el CI corría 159 antes de `RutaSesionTest` y `RefrescarAlVolverTest`). `ExperienciaTest` fallaba de forma intermitente en CI (26/11) por errores de corrutinas de otras pruebas; se pasó a `runBlocking`. No se pudo leer el CI desde aquí (no hay `gh`), así que falta confirmarlo en GitHub.
- Instrumentadas en el emulador: **15 ejecutadas, 0 fallas, 2 omitidas** (necesitan un servidor propio). Incluyen las migraciones
  de Room 1→2→3→4→5 (la 5 es la cola de publicaciones) y la prueba con el proyecto real de Firebase (token de push).
- Chat contra MySQL real: 24 casos de API sin fallas. Backend integrado de Leonel: 13 de 13 casos de API.

## Cierre del Sprint 4 (29/11/2026): estado real de cada tarea

| Tarea | Estado | Detalle |
| --- | --- | --- |
| 6.1 HTTPS en la laptop de la presentación | **Hecho. Los 4 puertos abiertos desde un celular por Wi-Fi, con capturas** | Los 4 puertos HTTPS responden en la laptop y el firewall quedó abierto en red privada (ver `docs/pruebas/sprint4-amore/https-laptop.md`). Falta probar la cámara en vivo y usar el panel (solo se vio su inicio de sesión) desde otro dispositivo |
| 6.2 Push con la app cerrada y Firebase Auth | **Probado en emulador; sin probar en teléfono físico** | El push llega con la app cerrada, al tocarlo abre las novedades, con el permiso negado no llega pero el aviso queda en la bandeja, y la app entra a Firebase Auth (UID visible en la consola). Se corrigió un error: la app no mandaba la sesión a `/api/auth/firebase-token` (401). Evidencia con capturas en `docs/pruebas/sprint4-amore/push-firebase.md` |
| 6.3 Pruebas en teléfono físico (H50, M1, M3, M4, M5, M6, H73, H51) | **Probado en emulador M5, M6 y H73; el resto sin repetir hoy; ninguno en teléfono físico** (solo H52, H44 y H46 se probaron en uno el 24/11) | Amore solo tiene iPhone. Ver `emulador-6-3.md`. M1, M3 y M4 tienen evidencia en emulador del 24 al 27/11; H50 y H51 sin probar |
| 6.4 APK por HTTPS a la laptop | **Probado en emulador (inicio de sesión, Firebase y WebView por HTTPS); sin probar en teléfono por Wi-Fi** | `FoundIA-Sprint4-Amore-https-laptop.apk` apunta a `https://192.168.1.10:8445/`, `:8446/` y `:8443/`. La app confía en el certificado de la laptop solo en compilaciones de depuración (`network_security_config.xml`, commit `a7afb52`). Si la laptop cambia de IP hay que recrear el certificado y recompilar |
| 6.5 APK release firmado y Crashlytics | **Fuera del alcance** (decisión 3, opción B) | No se hizo. Ver «Decisiones del equipo» |
| Google Maps, H51, consulta al docente, H72 A o B, H64 | **Decididas** (ver «Decisiones del equipo») | Respuestas informadas por Amore: 1 A, 2 B, 3 B, 4 A, 5 B, 6 B |
| Ensayo completo y video de respaldo | **Sin hacer** | Se hace en la laptop con la base de la presentación |

La base de la presentación es nueva (`script.sql` y `seed.sql` + datos de demostración de Leonel); no se tocó la base antigua `proyectofoundia`.

### Puntos 7, 8 y 9 del PDF «Cierre definitivo» (29/11)

- **Punto 7, pruebas en un Android físico: sin probar.** No hay un Android disponible (Amore solo tiene iPhone). Lo del push con la
  app cerrada, Firebase Auth, M4, M5, M6 y H73 está probado **en emulador**, no en teléfono.
  **Fuera del alcance, por decisión de Amore (30/11/2026):** las pruebas en un Android físico no se hacen. Motivo: no se consiguió un
  Android; lo probado en emulador queda como evidencia. Amore lo decide como Scrum Master. **En el repositorio no hay una confirmación
  escrita del grupo sobre esto**; si el grupo la da, se agrega aquí con su fecha.
- **Punto 8, prueba inestable: corregida.** `ViewModelsMvvmTest › soloLaBusquedaMasRecienteActualizaLaPantalla` falló una vez en el
  CI (29/11, `b63e449`). Se pasó de `runTest` a `runBlocking` avanzando el reloj virtual con el planificador del despachador de
  pruebas, para que no dependa de excepciones sueltas de otras pruebas de la clase. Resultado: 10 de 10 corridas en verde de
  `ViewModelsMvvmTest` (11 pruebas cada una, con `--rerun-tasks`) y la suite completa en 172 de 172. No se vio el error original del
  CI (GitHub no deja leer los registros sin sesión), así que la causa es una explicación probable, no confirmada.
- **Punto 9, teclado del emulador (`hw.keyboard`):** en `Medium_Phone.avd/config.ini` el valor actual es `hw.keyboard=yes`. El archivo
  se modificó por última vez el 24/11 a las 12:20, día de las pruebas. **No se registró el valor que tenía antes**, así que no se
  puede afirmar que sea el original ni se cambió.

### Decisiones del equipo (PDF «Cierre definitivo», puntos 1 a 6)

**Cómo se registra:** Amore convocó las 6 decisiones en el grupo y **informó las respuestas el 30/11/2026**: `1 A, 2 B, 3 B, 4 A, 5 B, 6 B`.
Quien escribió esta entrega **no vio los mensajes del grupo**: las letras vienen del reporte de Amore, como Scrum Master del
Sprint 4. Si el grupo escribió algo distinto o con más matices, **manda lo que está en el grupo** y hay que corregir este texto.

| # | Decisión | Respuesta | Qué significa para Android |
| --- | --- | --- | --- |
| 1 | H72: al cerrar sesión en un solo teléfono, ¿el servidor revoca Firebase? | **A, no** (como está) | No hay cambios en la app ni en el servidor |
| 2 | Google Maps | **B, fuera del alcance** | Queda OpenStreetMap |
| 3 | Crashlytics y APK release firmado | **B, fuera del alcance** | No se hacen |
| 4 | Foto de perfil (H64) | **A, solo la ve quien conversa** (como está) | Sin cambios |
| 5 | TalkBack (H51) | **B, fuera del alcance** | No se prueba |
| 6 | Docente (Firebase Auth con token personalizado y plazo de H34) | **B, no se pudo confirmar** | Ver abajo |

**Fuera del alcance:** Google Maps.
**Motivo:** Google Cloud exige una cuenta de facturación y el equipo no la usó; el mapa se muestra con OpenStreetMap.
**Decidido por el equipo el 30/11/2026 en el grupo (respuesta informada por Amore). No se presenta como terminado.**

**Fuera del alcance:** Crashlytics y APK de publicación firmado.
**Motivo:** no se hicieron durante el Sprint 4 (el PDF de cierre ofrecía hacerlos hoy o dejarlos fuera, y el equipo eligió dejarlos fuera).
**Decidido por el equipo el 30/11/2026 en el grupo (respuesta informada por Amore). No se presenta como terminado.**

**Fuera del alcance:** prueba de accesibilidad con TalkBack (H51).
**Motivo:** no se probó con TalkBack; no hay un Android físico disponible. Solo hay evidencia parcial en emulador (texto al 130 % en el chat).
**Decidido por el equipo el 30/11/2026 en el grupo (respuesta informada por Amore). No se presenta como terminado.**

**Sin confirmar con el docente:** que Firebase Auth con token personalizado cumpla la semana 13 del curso, y el plazo de H34.
**Qué se hizo:** no se pudo confirmar con el docente. La app usa Firebase Auth con token personalizado (H72), probado en emulador.
**Decidido por el equipo el 30/11/2026 en el grupo (respuesta informada por Amore).** Es un riesgo que queda abierto: no se presenta
como aprobado por el docente.

**Sigue pendiente (no era una de las 6 decisiones):** las pruebas en un Android físico (punto 7). El texto propuesto de más arriba
sigue sin confirmación escrita del grupo.

### Cambios que hice en la capa de otras personas (con permiso del equipo)

- **29/11: integré `mobile/android` en `dev/leonel`** (Amore escribió en la rama de Leonel, con permiso del equipo según Amore y con
  la regla del 28/11: se trajo `dev/leonel` justo antes, `git fetch` y avance solo con `--ff-only`, sin push forzado). Antes, el CI
  de `mobile/android` con `dev/leonel` ya dentro (`4f542fd`) pasó en verde en las 5 suites. Esa integración lleva a `dev/leonel`
  los arreglos de H72, M6, M5 y M4, las pruebas nuevas y la documentación de Android.
- **30/11: optimicé la lista de objetos en el backend** (`bd396ac`, escrito en `dev/leonel`, capa de Leonel; Amore lo escribió
  con el permiso del equipo del 28/11, trayendo `dev/leonel` justo antes y sin push forzado). `ObjetoRepository.java`: los listados con
  filtros traen autor, categoría y fotos en una sola consulta (antes 620 consultas por petición con 606 objetos, ahora 10), y
  `application.yml`: se comprimen las respuestas JSON. **No cambia el formato de la respuesta.** Pasan las 614 pruebas de Spring.
  Mediciones y límites en `docs/pruebas/sprint4-amore/prueba-de-carga.md`. Amore avisó al grupo el 30/11 (según Amore). El CI de GitHub salió verde en las 5 suites en `dev/leonel` y `mobile/android` (commit `1ef1ab7`, que incluye este cambio).
- **30/11: H56, aviso del chat al desbloquear** (`3caaf10`): solo Android, sin tocar otras capas.
- **30/11: listas perezosas** en Mis publicaciones, Avisos y Mensajes (`c1e4e34`) y **rediseño de la interfaz Android con la paleta de la web**
  (`ee6c283`, más un ajuste de espacios en Detalle): solo Android, sin tocar otras capas. Evidencia y lo no probado en
  `docs/pruebas/sprint4-amore/auditoria-ui-rendimiento.md`. El CI de GitHub salió verde en las 5 suites en `ee6c283`.
- **30/11: revisión de la web que pidió Leonel** (capa de Yajaira, panel de administración): se encontró y corrigió un fallo real en
  «Objetos» del panel por HTTPS (el enlace a la página 2 llegaba con `http://`). Cambio en `frontend/admin/src/services/api.js` con
  4 pruebas, y se reconstruyó solo el contenedor del panel en la demo. Detalle, lo no revisado y la causa de fondo (Django) en
  `docs/pruebas/sprint4-amore/revision-web-30-11.md`. Amore avisó al grupo el 30/11 (según Amore; Yaja respondió «oks», Leonel todavía no). El CI de GitHub salió verde en las 5 suites en `dev/leonel` y `mobile/android` (commit `61804b0`).
- **30/11, repaso técnico de la demo** (solo lectura): los 8 contenedores arriba, API de Spring, web de usuario y de administración,
  y los puertos HTTPS 8443, 8444 y 8445 responden 200; la laptop tiene la IP 192.168.1.10 en esta red. La raíz del panel (8000) y del
  HTTPS 8446 responde 404, que **no se verificó si es lo normal** para esa API. Esto no reemplaza el ensayo completo.

Avisado aquí como pide la regla de ramas del 28/11:
- **Web y panel (Yajaira), 27/11:** H62 fotos privadas del chat (`0eafacb`), H70 botón de restaurar con doble confirmación (`ba4c869`) y H34 pantalla de eliminaciones de cuenta (`964f236`), más la unión de `dev/leonel` en `frontend/web` (`415777f`).
- **Backend (Leonel), 27/11:** el servicio de respaldo reintenta en minutos si el candado sigue tomado, con su prueba (`48e8fcc`).
- Lo de H62 y H34 se probó contra el QA real; **H70 solo se vio la lista y el botón, sin restauración real**.

## Qué NO está probado y por qué

- **Push con la app cerrada** (semana 12): requiere que el servidor de Leonel envíe con la cuenta de servicio y un teléfono
  o emulador con la app registrada; no se hizo de punta a punta.
- **H72 de punta a punta**: la ruta `/api/auth/firebase-token` responde 503 en el QA sin credenciales; la app sigue con su sesión normal.
- **H51 (TalkBack con voz)**: **fuera del alcance** (decisión 5, opción B). No se probó.
- **Probado en teléfono físico (24/11, moto g(20))**: H52 cámara (3 casos), H44 escaneo de etiqueta con cámara real (4 casos) y H46 dictado (3 casos, con correcciones: aviso de «escuchando», mensajes de error y detener la voz al salir). Ver `telefono-fisico/resultados-h52-h44.md`.
- **Voz natural de FINDI (H46)**: la app la pide a `/api/asistente/voz` y, si responde 503 (QA sin `VOZ_API_KEY`/`VOZ_ID`), lee con la voz del teléfono. La voz natural real **no se probó**; solo el respaldo y pruebas unitarias.
- **Rotación**: se corrigió que se perdieran los datos al girar (probado en emulador).
- **Mapa de Google real**: no se usó porque Google Cloud exige una cuenta de facturación. El mapa se muestra con OpenStreetMap (dependencia `osmdroid`, con la atribución que exige su licencia). El código de Google Maps queda y se activa solo si alguien define `foundiaMapsKey`.

## Nota sobre commits

Algunos commits de esta rama mezclan varias historias; no se reescribió el historial. Un archivo `google-services (2).json` se subió por error y se quitó después, pero **sigue en el historial** (es configuración de cliente, no un secreto).

## Límites conocidos

- Solo los mensajes de texto y las publicaciones **sin foto** se encolan sin conexión. Las fotos necesitan conexión.
- Una publicación rechazada por el servidor al reenviarla se descarta sin avisar a la persona (queda para una mejora).
- Los avisos destacados no se guardan en caché a propósito.

## APK

`output/android/FoundIA-Sprint4-Amore-qa-usb.apk` (compilación de depuración, firmada con la llave de depuración). Apunta a
`127.0.0.1` (puertos 18281, 18200 y 18273), así que para usarlo en un teléfono por USB hay que mantener los túneles
`adb reverse` del vigilante de `qa/telefono`. No contiene contraseñas, JWT ni la clave de la cuenta de servicio de Firebase;
lleva la configuración **de cliente** de Firebase (`google-services.json`), que es la que todo APK con Firebase incluye. La clave de
Google Maps está vacía. Un APK de publicación firmado requiere el keystore del equipo.

`output/android/FoundIA-Sprint4-Amore-https-laptop.apk` (depuración): se conecta por HTTPS a la laptop (`192.168.1.10`). Para que
Android confíe en el certificado propio hay que instalar `.certs-dev/certificado.pem` (solo el certificado, nunca `clave.pem`) en el
teléfono como certificado de usuario. **Sin probar en un teléfono todavía.**

## Cómo reproducir

1. `docker compose up -d` con el override de QA y aplicar las migraciones del README de `dev/leonel` (con respaldo previo).
2. `adb reverse tcp:18281 tcp:18281` (y 18200, 18273) con el emulador o el teléfono conectado.
3. `./gradlew :app:testDebugUnitTest` y `./gradlew :app:connectedDebugAndroidTest`.
4. Cuentas de QA: las de `database/seed.sql` (ver `docs/integracion/datos-locales-pruebas-sprint2.md`).
