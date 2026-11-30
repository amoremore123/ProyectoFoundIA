# FoundIA — Plataforma de Objetos Perdidos y Encontrados

## Entrega actual: Sprint 4 (cierre del proyecto)

Estado al **29/11/2026: Sprint 4 integrado en `dev/leonel`**, con la CI en verde en las cinco capas
(Spring 637 pruebas, Django 247, web de usuarios 374, panel 103 y Android 172). Pasa a `main` con la etiqueta
`sprint-4` cuando el equipo lo autorice por escrito.

- Historias: chat (H55, H56 y H61 a H63), push y Firebase (H57 y H72), respaldos (H58, H59 y H70), difusión
  (H60, H66, H67, H69 y H71), foto de perfil (H64), sin conexión (H65), canal por tipo de aviso (H68), WebView (H73),
  eliminación real de la cuenta (H34) y las tareas de Android M1 a M6. Contratos en
  [`docs/api/sprint4-*.md`](docs/api/).
- Entregas: [Leonel](docs/integracion/entrega-leonel-sprint4.md),
  [Yajaira](docs/integracion/entrega-yajaira-sprint4.md) y
  [Amore](docs/integracion/entrega-amore-sprint4.md). Cada una dice qué se probó, dónde y qué no.
- Plan y reparto: [`docs/planificacion/sprint4-cierre-del-proyecto.md`](docs/planificacion/sprint4-cierre-del-proyecto.md).
- Las cuentas `ADMIN` solo entran por el panel; la web y la app usan cuentas personales.
- Se presenta en local, en una laptop, con HTTPS (ver abajo). Publicarlo en internet quedó fuera del alcance.

### Swagger para ver la API en vivo

Apagado por defecto. Para la demo: `SWAGGER_HABILITADO=true docker compose up -d api` y abrir
<http://localhost:8081/swagger-ui.html>. Detalles en [`docs/api/swagger.md`](docs/api/swagger.md).

### HTTPS local para la presentación (C1)

FoundIA se presenta en local, en la laptop de Amore, con HTTPS mediante un proxy inverso (nginx) y un
certificado propio. No se publica en internet (fuera del alcance). Con el certificado en `.certs-dev/` y las
líneas de C1 de `.env.example` en `.env`:

```bash
docker compose --profile https up -d --build
```

Web `https://IP:8443`, panel `https://IP:8444`, Spring `https://IP:8445` y Django `https://IP:8446`. Sin
`--profile https` todo sigue en `localhost` como siempre. Guía completa, firewall, Android y pruebas:
[`docs/integracion/https-local.md`](docs/integracion/https-local.md).

### Antes de usar el backend del Sprint 4: aplicar 16 migraciones

El Sprint 4 agrega cambios a la base de datos. Tu MySQL local **no los tiene** hasta que apliques
las migraciones. Hazlo **una vez**, después de traer los cambios y **antes de levantar Spring**:

| Migración | Historia | Qué agrega |
| --- | --- | --- |
| `database/migracion_h34_eliminacion_real.sql` | H34 | Eliminación real de la cuenta: estado `ELIMINADO`, solicitud atendida y fotos por borrar |
| `database/migracion_h55_chat.sql` | H55 a H63 | Tablas del chat |
| `database/migracion_h56_resolver_reportes_mensaje.sql` | H56 | Resolución de reportes de mensajes (después de la del chat) |
| `database/migracion_h57_dispositivos.sql` | H57 | Tabla `dispositivos` y marca de push en `notificaciones` |
| `database/migracion_h68_canal_avisos.sql` | H68 | Canal de cada tipo de aviso (push, correo, ambos o solo la bandeja). Si ya aplicaste la versión anterior, vuelve a ejecutarla: pasa lo guardado |
| `database/migracion_h65_idempotencia.sql` | H65 | Clave `Idempotency-Key` para que los reintentos no dupliquen |
| `database/migracion_h69_envios_masivos.sql` | H69 | Tabla `envios_masivos` y el envío de cada aviso en `notificaciones` |
| `database/migracion_h70_restauraciones.sql` | H70 | Versiones restaurables: `respaldos.eliminado_en` y tabla `restauraciones` (sin ella, el panel de respaldos falla) |
| `database/migracion_h59_respaldo_fotos.sql` | H59 | Columna `tipo` en `respaldos` |
| `database/migracion_h60_campanas.sql` | H60 | Tabla `campanas` |
| `database/migracion_h66_promociones.sql` | H66 | Tabla `promociones_campana` (después de la de H60) |
| `database/migracion_h67_alcance_campanas.sql` | H67 | Tabla `alcance_campanas` (después de la de H60) |
| `database/migracion_h70b_restaurar_desde_panel.sql` | H70 | Restaurar una versión desde el panel (estado `SOLICITADA`) |
| `database/migracion_h71_avisos_destacados.sql` | H71 | Tabla `avisos_destacados` (después de la de H60) |
| `database/migracion_h64_foto_perfil.sql` | H64 | Columna `foto_perfil_url` en `usuarios` |
| `database/migracion_extra_etiquetas_qr.sql` | Extra (etiqueta QR) | Tabla `pertenencias` y columna `conversaciones.pertenencia_id` (después de la del chat) |

> **La de H64 es obligatoria:** sin esa columna, Spring falla al buscar usuarios (por ejemplo, al
> iniciar sesión).
>
> **La de las etiquetas QR también:** sin `conversaciones.pertenencia_id`, `GET /api/conversaciones`
> responde 500 y el chat no abre ni en la web ni en la app.

1. Saca un respaldo antes (funciona aunque todavía no apliques las migraciones):

   ```bash
   docker compose build respaldo
   docker compose run --rm -e RESPALDO_UNA_VEZ=1 respaldo
   ```

2. Aplica las 16 migraciones con MySQL encendido (`docker compose up -d mysql`).

   En **Git Bash**:

   ```bash
   for m in h34_eliminacion_real h55_chat extra_etiquetas_qr h56_resolver_reportes_mensaje h57_dispositivos h59_respaldo_fotos h60_campanas h64_foto_perfil h65_idempotencia h66_promociones h67_alcance_campanas h68_canal_avisos h69_envios_masivos h70_restauraciones h70b_restaurar_desde_panel h71_avisos_destacados; do docker exec -i foundia-mysql mysql -uroot -proot < database/migracion_$m.sql; done
   ```

   En **PowerShell** (el `<` de PowerShell no funciona aquí; se usa `cmd`):

   ```powershell
   foreach ($m in 'h34_eliminacion_real','h55_chat','extra_etiquetas_qr','h56_resolver_reportes_mensaje','h57_dispositivos','h59_respaldo_fotos','h60_campanas','h64_foto_perfil','h65_idempotencia','h66_promociones','h67_alcance_campanas','h68_canal_avisos','h69_envios_masivos','h70_restauraciones','h70b_restaurar_desde_panel','h71_avisos_destacados') { cmd /c "docker exec -i foundia-mysql mysql -uroot -proot < database\migracion_$m.sql" }
   ```

3. Levanta lo demás: `docker compose up -d --build`.

Son **re-ejecutables**: si ya estaban aplicadas, solo muestran «ya existe» y no cambian nada.

**M1 (datos):** cuando el equipo confirme las dos categorías de prueba, aplica también
`database/datos_m1_desactivar_categorias_qa.sql` (las desactiva por nombre, sin borrar nada).
Detalle en [`docs/api/sprint4-m1.md`](docs/api/sprint4-m1.md).
**No** uses `docker compose down -v` ni vuelvas a importar `script.sql` o `seed.sql`: borrarían tus datos.
Si tu contenedor de MySQL no se llama `foundia-mysql`, revisa el nombre con `docker ps`.

**Push con Firebase (H57), opcional:** sin configurarlo el push queda apagado y todo lo demás funciona.
Para activarlo, en el `.env` de la raíz (que Git ignora) pon la cuenta de servicio **en una sola línea**:

```text
FIREBASE_CREDENCIALES_JSON={"type":"service_account","project_id":"…","private_key":"…",…}
```

La clave se pide por privado a quien administra el proyecto de Firebase. **Nunca** la copies dentro de
la carpeta del proyecto ni la subas a Git.

## Sprint 3 (20 historias) · cerrado el 19/11/2026 (etiqueta `sprint-3`)

Estado al **19/11/2026: Sprint 3 integrado en `main`** (`c9c7034`), con la CI en verde
en las cinco capas: Spring, Django, web de usuario, panel y Android.

- Historias: H25, H32, H36, H37, H38, H40 (arrastres del Sprint 2) y H41–H54.
  Los 20 contratos están en [`docs/api/sprint3-*.md`](docs/api/).
- Entregas: [Leonel](docs/integracion/entrega-leonel-sprint3.md),
  [Yajaira](docs/integracion/entrega-yajaira-sprint3.md) y
  [Amore](docs/integracion/entrega-amore-sprint3.md).
- CI: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) ejecuta en cada push
  `mvn test`, las pruebas de Django con SQLite, `npm test` y `npm run build` de las dos
  webs y las pruebas unitarias de Android. No usa bases compartidas ni claves.
- Datos de demostración: con los servicios levantados, `python scripts/cargar_datos_demo.py`
  crea con las APIs reales publicaciones en lugares del campus, pares que coinciden,
  fotos y objetos en custodia. Es re-ejecutable. Usarlo solo en una base de QA.
- Queda para el Sprint 4 (M2): las pruebas en teléfono físico de H44, H46, H50, H51 y H52.

### Instrucciones que se dieron al equipo al cerrar el Sprint 3 (19/11/2026)

1. **Todos:** traer el nuevo `main` a la rama en la que trabajan antes de seguir.

   ```bash
   git fetch origin
   git checkout <tu-rama>
   git merge origin/main
   ```

   `frontend/web`, `mobile/android` y `dev/amore` lo reciben sin conflictos.

2. **Yajaira:** empezar el Sprint 4 desde `main`, no desde la versión vieja de
   `dev/yajaira`. Todo su trabajo del Sprint 3 ya está en `main` (se integró con otros
   commits), pero `dev/yajaira` quedó atrás y choca en 6 archivos. Para que
   `dev/yajaira` quede igual que `main`, conservando su historial y **sin push forzado**:

   ```bash
   git status                      # no debe haber cambios sin commitear
   git fetch origin
   git checkout -b partir-de-main origin/main
   git merge -s ours origin/dev/yajaira -m "Partir de main para el Sprint 4"
   git checkout dev/yajaira
   git merge --ff-only partir-de-main
   git branch -d partir-de-main
   git push origin dev/yajaira
   ```

   `-s ours` conserva el contenido de `main` y solo une el historial: las líneas
   distintas de `dev/yajaira` son versiones anteriores del mismo código (por ejemplo,
   el retiro sin validar la etiqueta de H44), ya reemplazadas en `main`.

3. **Amore:** subir la rama `cierre/sprint4` con el backend del chat (commit `e407eeb`).
   El reparto del Sprint 4 la da por hecha, pero no está en GitHub y H55–H63 dependen de ella.

   ```bash
   git push origin cierre/sprint4
   ```

4. **Nada pasa a `main` sin la autorización escrita del equipo**, y nunca con push forzado.

## Sprint 2 (H21–H24, H26–H31, H33–H35 y H39)

Estado al **06/11/2026: Sprint 2 completado** para las pruebas locales del equipo.
H35 rechaza la sesión anterior incluso dentro del mismo segundo del reset y
permite entrar inmediatamente con la nueva clave. H33.1 incorpora las fuentes
oficiales de Tecsup autorizadas por Leonel, sin publicidad ni aprobación
institucional inventadas. Se ejecutaron pruebas nuevas en emuladores QA y los
recorridos H33/H35 del APK. Ver el
[acta final](docs/integracion/cierre-sprint2-final-20261106.md) y las
[evidencias y matriz de 84 tareas](docs/pruebas/cierre-sprint2-final-20261106/README.md).
La entrega oficial es **`sprint-2`**. El corte anterior se conserva como
`sprint-2-preliminar`; el alias `sprint-2-final` se retiró para evitar confusiones.
[Orden de etiquetas y actualización local](docs/integracion/etiquetas-sprint2.md).

- [Antecedente del 05/11: revisión y corrección H35](docs/pruebas/cierre-sprint2-20261105/README.md).
- [Antecedente del 03/11: integración, respaldo y evidencias](docs/integracion/cierre-sprint2-amore.md).

- [Entrega de Leonel](docs/integracion/entrega-leonel-sprint2.md) y su
  [corrección de integración](docs/integracion/correccion-integracion-leonel-sprint2.md):
  API de H21–H24 y H26–H29.
- [Entrega de Amore](docs/integracion/entrega-amore-sprint2.md): API de H33–H34 y
  Android del sprint.
- [Entrega de Yajaira](docs/integracion/entrega-yajaira-sprint2.md): H30, H31, H35,
  H39 y la web del sprint.

Pasan al Sprint 3: H25, H32, H36, H37, H38 y H40.

**Datos de prueba:** cada integrante utiliza su propia BD local, no una base
central ni el respaldo de otra PC. Spring y Django de una misma instalación sí
usan el mismo MySQL. [Acuerdo y precauciones](docs/integracion/datos-locales-pruebas-sprint2.md).

**Sprint 1 (H1–H20):** web y API integradas en `main` desde el 21/10/2026
([informe](docs/pruebas/integracion-sprint1-amore-2026-10-20.md)). En Android quedan
pendientes los filtros de ubicación y fecha (H8–H10), la cámara (H2) y el reclamo (H20).

Los demás extras del Sprint 1 siguen ocultos por defecto conservando su código
(historial público y secciones adicionales de portada). Categorías (H26) y reportes
(H28) ya no dependen de ese interruptor porque son historias del Sprint 2.

### Configuración de FINDI (IA y voz)

En la web de usuario, FINDI está visible sin activar los extras.

- Con Docker Compose, copia `.env.example` a `.env` en la raíz. Sin claves,
  el chat usa la interpretación local y la lectura del navegador.
- La interpretación externa opcional usa `IA_URL`, `IA_MODELO` e `IA_API_KEY`.
  La voz opcional usa `VOZ_API_KEY`, `VOZ_ID`, `VOZ_MODELO` y
  `VOZ_LIMITE_CARACTERES_DIA`. Las claves permanecen en el backend.
- Si ejecutas Spring con Maven, exporta las variables en el entorno del proceso;
  Spring no carga automáticamente el archivo `.env` de Compose.
- Para verificar el chat: `npm test -- --maxWorkers=1` en `frontend/usuario`.
  Para verificar la caché de voz: `mvn -Dtest=VozServiceTest test` en
  `backend/springboot`.

H45 comparte un único endpoint: intenta el proveedor `IA_*`, después Claude
opcional (`ASISTENTE_CLAUDE_ENABLED` y `ANTHROPIC_API_KEY`) y finalmente el motor
local del servidor. La voz conserva su endpoint separado. Ver la
[revisión de integración](docs/integracion/revision-findi-sprint3-20261110.md).

Proyecto integrador: plataforma web y móvil para **reportar y buscar objetos
perdidos o encontrados**. Los usuarios publican objetos (perdidos o
encontrados), pueden buscarlos por categoría, ubicación o fecha, y el sistema
sugiere coincidencias. Un panel administrativo gestiona usuarios, categorías,
publicaciones y reportes.

> Equipo de 3 estudiantes. La base del proyecto (arquitectura, base de datos,
> configuración y API base) está lista para desarrollarse por Sprints /
> historias de usuario.

---

## 1. Tecnologías

| Capa | Tecnología |
| ---- | ---------- |
| Backend principal | Java · Spring Boot 3 · Spring Security + JWT · Spring Data JPA · Maven |
| Backend administrativo | Python · Django 5 · Django REST Framework |
| Frontend usuario | React 18 · Vite · JavaScript · React Router · Axios |
| Frontend administrador | React 18 · Vite · JavaScript · React Router · Axios |
| Móvil | Kotlin · Jetpack Compose · MVVM · Room (SQLite local) · Retrofit |
| Base de datos | MySQL 8 compartido; SQLite/Room como caché Android |
| Contenedores | Docker · Docker Compose |

## 2. Arquitectura

```
 React Usuario ──────┐
                     ├──►  Spring Boot API  ────►  MySQL
 Android Kotlin ─────┘          :8081            objetos_perdidos_db
                                          ▲
 React Admin ───► Django Admin API ───────┘
   :5174             :8000
```

- Android **no tiene backend propio**: consume la misma API de Spring Boot.
- React Admin usa **Django**, que se conecta a la **misma** base de datos MySQL.
- Detalle completo en [`docs/arquitectura/arquitectura.md`](docs/arquitectura/arquitectura.md).

## 3. Estructura del repositorio

```
PROYECTO-INTEGRADOR/
├── backend/
│   ├── springboot/        # API principal (Java + Spring Boot)
│   └── django-admin/      # API administrativa (Python + Django)
├── frontend/
│   ├── usuario/           # App pública (React + Vite)     :5173
│   └── admin/             # Panel administrativo (React)   :5174
├── movil/
│   └── android/           # App Android integrada del Sprint 2
├── database/
│   ├── script.sql         # Esquema para instalaciones nuevas
│   ├── seed.sql           # Datos iniciales de desarrollo
│   └── README.md
├── docs/
│   ├── arquitectura/arquitectura.md
│   ├── api/endpoints.md
│   ├── base-datos/modelo-bd.md
│   └── diseño/guia-interfaz.md
├── .gitignore
├── README.md
└── docker-compose.yml
```

## 4. Requisitos

| Herramienta | Versión |
| ----------- | ------- |
| JDK | 17+ |
| Maven | 3.9+ |
| Node.js | 18+ (probado con 24) |
| Python | 3.11+ (probado con 3.13) |
| MySQL | 8 (o Docker) |
| Android Studio | última versión (para el móvil) |
| Docker + Docker Compose | opcional, para levantar todo junto |

## 5. Instalación rápida (Docker)

```bash
git clone https://github.com/amoremore123/ProyectoFoundIA.git
cd ProyectoFoundIA
cp .env.example .env
# En .env, completa JWT_SECRET y DJANGO_SECRET_KEY con un texto largo al azar cada uno:
#   python -c "import secrets; print(secrets.token_urlsafe(48))"
docker compose up
```

> **Sin `JWT_SECRET` y `DJANGO_SECRET_KEY` en `.env`, `docker compose` no arranca** y dice cuál falta.
> El `.env` no se sube a Git. Al cambiar `JWT_SECRET`, las sesiones abiertas dejan de valer.

Levanta MySQL (con `script.sql` + `seed.sql` automáticos), la API de Spring
Boot, la API de Django y el frontend usuario.

| Servicio | URL |
| -------- | --- |
| Frontend usuario | http://localhost:5173 |
| API Spring Boot | http://localhost:8081 |
| API Django | http://localhost:8000 |
| MySQL | localhost:3306 (`root` / `root`) |
| Mailpit (correos de prueba) | http://localhost:8025 |
| Respaldo programado (H38) | volumen `respaldos_data`, sin puerto |

Para detener: `docker compose down` (con `-v` borra también los datos y los
respaldos guardados en `respaldos_data`).

> **Recuperar contraseña (H35):** el enlace también llega a Mailpit. Vence en 30
> minutos y sirve una sola vez. Para otro dominio, define `WEB_URL` en el servicio `api`.
>
> **Registro (H11):** al registrarte se envía un código de 6 dígitos. En
> desarrollo los correos no salen a internet: ábrelos en **Mailpit**
> (http://localhost:8025). Para enviar correos reales con Gmail, define en el
> servicio `api`: `MAIL_HOST=smtp.gmail.com`, `MAIL_PORT=587`,
> `MAIL_SMTP_AUTH=true`, `MAIL_STARTTLS=true`, `MAIL_USERNAME`, `MAIL_PASSWORD`
> (contraseña de aplicación) y `MAIL_FROM`.
>
> Para una base existente, respalda los datos y aplica las migraciones pendientes
> de `database/` según su esquema actual: H11/H12, límites de código y H20.
> No reimportes `script.sql`/`seed.sql` ni borres el volumen para actualizarla.

> El frontend admin también está en Compose: http://localhost:5174.

## 6. Configuración de MySQL

**Opción A — Docker:** no hay nada que hacer; `docker compose up` crea la base
`objetos_perdidos_db` y ejecuta `database/script.sql` + `database/seed.sql`.

**Opción B — MySQL local:**

```bash
mysql -u root -p < database/script.sql
mysql -u root -p < database/seed.sql
```

Variables de entorno (cada proyecto tiene su `.env.example`):

```
DB_HOST=localhost
DB_PORT=3306
DB_NAME=objetos_perdidos_db
DB_USERNAME=root
DB_PASSWORD=root
JWT_SECRET=<secreto-de-al-menos-32-caracteres>
```

> ⚠️ Credenciales solo de desarrollo. Nunca subir `.env` a Git (el
> `.gitignore` ya lo excluye).

## 7. Ejecución de Spring Boot

```bash
cd backend/springboot
mvn spring-boot:run
```

Queda en `http://localhost:8081`. Requiere MySQL corriendo (sección 6).
Compilación sin ejecutar: `mvn -DskipTests compile`.

**Pruebas (H11/H12):** `mvn test`. Sin Maven instalado, con Docker:

```powershell
cd backend/springboot
docker run --rm -v "${PWD}:/app" -w /app maven:3.9-eclipse-temurin-17 mvn test
```

Casos de prueba documentados en [`docs/pruebas/casos-prueba-h11-h12.md`](docs/pruebas/casos-prueba-h11-h12.md).

## 8. Ejecución de React

Frontend usuario:

```bash
cd frontend/usuario
npm install
npm run dev        # http://localhost:5173
```

Frontend administrador:

```bash
cd frontend/admin
npm install
npm run dev        # http://localhost:5174
```

Cada uno lee su URL de API de `.env` (ver `.env.example`):
usuario → `VITE_API_URL=http://localhost:8081`,
admin → `VITE_API_URL=http://localhost:8000`.

## 9. Ejecución de Django

```bash
cd backend/django-admin
py -m pip install -r requirements.txt
py manage.py runserver        # http://localhost:8000
```

> Los modelos de negocio son `managed=False`: **no ejecutes `makemigrations`**
> para el app `nucleo`. Sus tablas las crea `database/script.sql`. Un
> `py manage.py migrate` solo crea las tablas internas de Django
> (auth/sessions) y es opcional.


### Panel administrativo web de FoundIA (React)

Desde la raíz del proyecto, habilita las pantallas de gestión y levanta el panel
con Docker Compose:

```powershell
$env:HABILITAR_EXTRAS = 'true'
docker compose up -d --build frontend-admin
```

Abre [el panel web](http://localhost:5174/) e inicia sesión con una cuenta de
FoundIA con rol `ADMIN`. En una base nueva de desarrollo puedes usar la cuenta
de demostración documentada en la sección de credenciales de prueba.

Para comprobar la gestión, crea una categoría de prueba desde **Categorías** y
verifica que aparece en el listado. En **Custodia**, selecciona **En custodia**
y pulsa **Aplicar**. En **Objetos**, cada fila muestra la categoría y la persona
que hizo la publicación.

### Admin interno de Django con Docker

Desde la raíz del repositorio, ejecuta en PowerShell:

```powershell
$env:HABILITAR_EXTRAS = 'true'
docker compose up -d --build admin-api
docker compose exec admin-api python manage.py migrate
docker compose exec admin-api python manage.py createsuperuser
```

Abre [el admin de Django](http://localhost:8000/admin/) e ingresa con la cuenta
que acabas de crear. Esta cuenta pertenece al sistema de autenticación de Django
y es independiente de las cuentas de FoundIA. Si ya tienes un superusuario, puedes
cambiar su contraseña con `docker compose exec admin-api python manage.py changepassword <usuario>`.

En **Categorías** puedes registrar una categoría de prueba y encontrarla por
nombre y estado. En **Objetos**, abre un registro que tenga fotos para ver sus
archivos en el mismo formulario. Los registros de auditoría y los que dependen de
flujos propios, como la custodia, se consultan desde el admin.

## 10. Android (fuera de Sprint 1)

Este módulo se conserva como trabajo futuro. No se inicia con Compose ni forma
parte de la demostración y aceptación de H1–H20 de esta entrega.

<details>
<summary>Instrucciones del módulo móvil para retomarlo después</summary>

1. Abrir `movil/android/` con **Android Studio** (Generate/Import y esperar la
   sincronización de Gradle).
2. Crear/emular un dispositivo (la app usa `http://10.0.2.2:8081` para llegar
   al Spring Boot del host).
3. Run ▶.

Desde terminal (requiere SDK de Android configurado):

```bash
cd movil/android
./gradlew assembleDebug     # en Windows: gradlew.bat assembleDebug
```

</details>

## 11. Credenciales de desarrollo (seed)

| Correo | Contraseña | Rol |
| ------ | ---------- | --- |
| `admin@foundia.dev` | `Admin123!` | ADMIN |
| `ana@foundia.dev` | `Admin123!` | USUARIO |
| `luis@foundia.dev` | `Admin123!` | USUARIO |
| `carla@foundia.dev` | `Admin123!` | USUARIO |

Passwords guardados como hash **BCrypt** (nunca en texto plano). Solo para
desarrollo.

## 12. API principal

Documentación completa: [`docs/api/endpoints.md`](docs/api/endpoints.md).

Más usados:

| Método | Ruta | Descripción |
| ------ | ---- | ----------- |
| POST | `/api/auth/register` | Registro |
| POST | `/api/auth/login` | Login → JWT |
| GET | `/api/objetos` | Listar objetos (público) |
| GET | `/api/objetos/buscar?q=` | Búsqueda |
| GET | `/api/objetos/{id}` | Detalle |
| POST | `/api/objetos` | Publicar (JWT) |
| GET | `/api/objetos/{id}/coincidencias` | Coincidencias sugeridas |
| GET | `/api/perfil` | Perfil actual (JWT) |
| GET | `/api/notificaciones` | Notificaciones (JWT) |
| POST | `/api/admin/auth/login/` | Login admin (Django) |

## 13. Docker

```bash
docker compose up --build     # levanta todo
docker compose up -d          # en segundo plano
docker compose logs -f api    # logs de Spring Boot
docker compose logs -f respaldo  # logs del respaldo programado (H38)
docker compose down           # detener
docker compose down -v        # detener y borrar volúmenes (datos MySQL y respaldos)
```

Contenedores: `mysql` (8.0), `api` (Spring Boot), `admin-api` (Django),
`frontend-usuario` (Vite) y `respaldo` (volcado lógico de MySQL, H38).

Respaldo manual y restauración aislada:

```bash
docker compose run --rm -e RESPALDO_UNA_VEZ=1 respaldo
DB_NAME=foundia_restauracion_prueba RESPALDO_ARCHIVO=/ruta/archivo.sql.gz \
  bash scripts/restaurar_respaldo.sh
```

Detalle, frecuencia, retención y guardas:
[`docs/api/sprint3-h38.md`](docs/api/sprint3-h38.md).

## 14. Documentación

| Documento | Contenido |
| --------- | --------- |
| [`docs/arquitectura/arquitectura.md`](docs/arquitectura/arquitectura.md) | Componentes, flujos, decisiones, variables de entorno |
| [`docs/api/endpoints.md`](docs/api/endpoints.md) | Contrato de la API (request/response/errores) |
| [`docs/base-datos/modelo-bd.md`](docs/base-datos/modelo-bd.md) | Tablas, campos, relaciones, índices |
| [`docs/diseño/guia-interfaz.md`](docs/diseño/guia-interfaz.md) | Paleta, tipografía, componentes, pantallas |
| [`database/README.md`](database/README.md) | Cómo ejecutar script.sql y seed.sql |

## 15. Flujo Git recomendado

**Ramas**

```
main              ← entregas integradas (solo con autorización escrita del equipo)
dev/leonel        ← historias de Leonel (backend) e integración final
dev/yajaira       ← historias de Yajaira
dev/amore         ← historias de Amore
frontend/web      ← capa web de todas las historias
mobile/android    ← capa Android de todas las historias
```

**Flujo**

```bash
git fetch origin
git checkout <tu-rama>
git merge origin/main             # traer lo último integrado antes de empezar
# ... trabajo, un commit por cambio ...
git push origin <tu-rama>
```

**Reglas**

1. Nunca commitear directamente a `main` ni hacer push forzado.
2. Un commit por historia o cambio lógico, en español y sin punto final:
   `Hxx: acción breve y concreta`. Sin coautoría ni menciones a herramientas.
3. Revisar `git status` antes de commitear: no subir `node_modules/`,
   `target/`, `build/`, `.env`, `local.properties` (ya excluidos en
   `.gitignore`).
4. Nada se da por terminado con mocks: probar con la API real y una MySQL de QA.
   No usar `docker compose down -v` ni reimportar `script.sql` o `seed.sql` sobre datos reales.
5. La CI debe quedar en verde después de cada push.

## Entrega de Amore — Sprint 2

H33/H34 de API y la capa Android se integraron en `dev/amore` desde `mobile/android`.
[Estado, pruebas, APK y pendientes para Yajaira](docs/integracion/entrega-amore-sprint2.md).
El registro requiere ahora aceptación expresa y versión de términos/privacidad;
la adaptación web y la API de recuperación H35 están pendientes de la siguiente entrega.
