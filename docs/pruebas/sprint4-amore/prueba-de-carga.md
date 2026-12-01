# Prueba de carga de la API de Spring · 30/11/2026

Herramienta: **k6 v2.4.0** (Grafana). Script: `scripts/prueba-carga-k6.js` (se puede repetir con las instrucciones de su cabecera).

## Cómo se hizo

- **Servidor de pruebas aparte** (no la base de la presentación): una base MySQL nueva con el esquema y el seed, más **606 objetos**
  (6 del seed y 600 sintéticos solo para esta prueba), y la API con la misma imagen que la demo, en `127.0.0.1:18900`, sin Firebase ni
  claves de IA. Se eliminó al terminar.
- **Cada usuario virtual** inicia sesión una vez y repite lo que hace la app: Inicio (categorías y lista de objetos), búsqueda,
  detalle de un objeto, perfil y avisos, con **1 a 3 segundos de pausa** entre acciones. Solo **lectura** (más el inicio de sesión).
- **Escalones** de 10, 25, 50, 100, 200, 400 y 700 usuarios simultáneos: subida de 10 a 15 s y 35 s sosteniendo el nivel.
- **Umbral de «aguanta»:** menos de 1 % de errores y el 95 % de las respuestas en menos de 1 segundo.

## Resultados

| Usuarios simultáneos | Peticiones por segundo | Errores | Respuesta media | p95 | Máxima | CPU de la API | CPU de MySQL | ¿Aguanta? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 10 | 6 | 0 % | 75 ms | 273 ms | 0,4 s | 111 % | 50 % | Sí |
| 25 | 15 | 0 % | 66 ms | 275 ms | 0,4 s | 90 % | 93 % | Sí |
| 50 | 29 | 0 % | 64 ms | 283 ms | 0,4 s | 221 % | 158 % | Sí |
| 100 | 60 | 0 % | 66 ms | 293 ms | 0,5 s | 338 % | 276 % | Sí |
| **200** | **117** | 0 % | 86 ms | **307 ms** | 0,7 s | 685 % | 518 % | **Sí** |
| 400 | 137 | 0 % | 921 ms | **2,2 s** | 4,5 s | 586 % | 560 % | **No** (p95 > 1 s) |
| 700 | 121 | 0 % | 3,2 s | **8,9 s** | 13,8 s | 556 % | 574 % | **No** |

(La CPU se mide en porcentaje de un núcleo: 100 % es un núcleo entero.)

p95 en milisegundos por acción:

| Usuarios | login | categorías | lista de objetos | búsqueda | detalle | perfil | avisos |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 10 | 155 | 26 | 392 | 124 | 33 | 32 | 30 |
| 100 | 161 | 14 | 386 | 89 | 18 | 18 | 18 |
| 200 | 265 | 119 | 414 | 196 | 142 | 136 | 132 |
| 400 | 1508 | 1854 | 2676 | 2421 | 2218 | 1993 | 2002 |
| 700 | 8870 | 9527 | 10477 | 9293 | 7901 | 4043 | 2932 |

## Qué dicen los números

- **Hasta 200 usuarios activos a la vez no hubo ningún error** y el 95 % de las respuestas llegó en unos 0,3 s.
- **El límite está entre 200 y 400 usuarios.** A 400 la API deja de dar abasto: sube a 137 peticiones por segundo, que es su techo en
  esta laptop, y a partir de ahí **no responde más rápido por tener más usuarios**: con 700 baja a 121 y las respuestas tardan segundos.
- **Nunca hubo errores, solo lentitud.** La API no se cayó ni rechazó peticiones ni siquiera con 700 usuarios; hizo cola.
- **El cuello de botella es la CPU**: se estabiliza alrededor de 560 % en la API y 570 % en MySQL (unos 11 núcleos entre las dos).
  La memoria no fue problema (1 GB la API, 0,4 GB MySQL).
- **La acción más pesada es la lista de objetos**: `GET /api/objetos` devuelve **todos** los objetos sin paginar (606 objetos ≈ 266 KB
  por petición). Crece con los datos y es la mejor candidata para mejorar (paginar o limitar), pero es del backend de Leonel.
- A 200 usuarios las respuestas rápidas (perfil, avisos, detalle) ya pasaron de ~18 ms a ~135 ms: es la señal de que se acerca al límite.

## Lo que esta prueba NO demuestra

- Es **una sola laptop con Docker Desktop**, con k6 corriendo en la misma máquina (le quita CPU al servidor). Sirve para esta laptop,
  no para decir «FoundIA aguanta N usuarios» en un servidor real.
- **Solo lectura**: no probó publicar con fotos, el chat, el escáner, ni el asistente FINDI, que usan IA y tienen límites propios.
- Una **sola instancia** de la API, 606 objetos y solo 3 cuentas compartidas por todos los usuarios virtuales.
- «Usuarios simultáneos» aquí son personas que actúan cada 1 a 3 s, que es un ritmo **muy intenso**. Una persona real espera mucho más
  entre acciones, así que el número de personas conectadas que soporta es mayor, pero **eso es una estimación, no una medición**.
- No se midió la **web** ni la **app** (solo la API), ni la API de Django del panel, ni el HTTPS del proxy (la prueba fue por HTTP directo).
- La demo siguió respondiendo mientras tanto, pero comparte el mismo Docker: **no se debe repetir esta prueba justo antes de presentar**.

## Optimización de la lista de objetos · 30/11/2026

**Causa:** `GET /api/objetos` hacía una consulta por cada objeto para traer autor, categoría y fotos (606 objetos = **620 consultas** a
MySQL por petición; con `?tipo=` eran 315). Además la respuesta (248 KB) viajaba sin comprimir.

**Cambios (sin cambiar el formato de la respuesta ni exigir paginación, para no romper la web, el panel ni la app):**

1. `ObjetoRepository`: los listados con filtros (`findAll` con `Specification`, que usan la lista y la búsqueda) cargan autor, categoría
   y fotos en **una sola consulta** (`@EntityGraph`).
2. `application.yml`: compresión de las respuestas JSON de más de 1 KB (`server.compression`).

**Medido en el mismo servidor de pruebas (606 objetos):**

| | Antes | Después |
| --- | --- | --- |
| Consultas a MySQL por `GET /api/objetos` | 620 | 10 |
| Bytes de la respuesta de la lista | 248 149 | 248 149 sin comprimir (el mismo contenido) / 11 754 comprimida |
| Pruebas de Spring (614) | verdes | verdes |

| Usuarios | Peticiones/s antes → después | p95 antes → después | p95 de la lista antes → después |
| --- | --- | --- | --- |
| 200 | 117 → 121 | 307 ms → **40 ms** | 414 ms → **47 ms** |
| 300 | — → 178 | — → 356 ms | — → 389 ms |
| 400 | 137 → 197 | 2,2 s → 3,0 s | 2,7 s → 4,6 s |
| 700 | 121 → 242 | 8,9 s → 9,8 s | 10,5 s → 10,6 s |

**Cómo leerlo:**

- A 200 usuarios la API responde unas **7 veces más rápido** y el servidor atiende el doble de peticiones por segundo a 700.
- El límite sube de «entre 200 y 400» a «alrededor de 300» usuarios activos (a 300: 0 % de errores y p95 de 356 ms).
- **A 400 sigue sin cumplir el umbral** (p95 > 1 s), y el número no mejoró. Mirando por acción, el cuello de botella pasó al **inicio de
  sesión**: en la prueba los 400 usuarios entran en 10 s y el cifrado de contraseñas consume la CPU (login p95 = 3,8 s), mientras
  que detalle, perfil y avisos siguen en ~16 ms. Es un efecto de arrancar la prueba, no de la lista; no se midió con los usuarios ya
  conectados de forma escalonada (no está probado).
- La comparación es de una sola corrida por nivel en una laptop; las diferencias pequeñas (como el p95 de 400 usuarios) no son concluyentes.
- Este cambio toca el backend (capa de Leonel); hay que avisar al grupo antes de subirlo.

## 1000 usuarios simultáneos (con la lista optimizada) · 30/11/2026

Mismo servidor de pruebas aparte (606 objetos, 203 fotos), mismo guion y misma laptop. Se corrió con dos formas de llegar a 1000:

| Forma de llegar a 1000 | Peticiones/s | Errores | Respuesta media | p95 | Máxima | CPU de la API (pico) | CPU de MySQL (pico) | ¿Cumple el umbral? |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Todos entran en 10 s** (como en las pruebas anteriores) | 131 | 0 % | 5,1 s | **22,9 s** | 28,6 s | 1555 % | 427 % | **No** |
| **Entran de forma escalonada en 60 s** y se sostienen 40 s | 502 | 0 % | 20 ms | **46 ms** | 0,9 s | 673 % | 311 % | **Sí** |

p95 en milisegundos por acción:

| Forma de llegar | login | categorías | lista de objetos | búsqueda | detalle | perfil | avisos |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Todos en 10 s | 24 836 | 25 758 | 23 322 | 3 088 | 106 | 52 | 45 |
| Escalonado en 60 s | 218 | 21 | 53 | 37 | 26 | 24 | 21 |

**Qué dicen los números:**

- **Sin errores en ningún caso**, ni siquiera con 1000 usuarios entrando a la vez: la API hace cola, no rechaza.
- **El problema no es la cantidad de usuarios, es que todos inicien sesión al mismo instante.** Con 1000 entrando en 10 s, el inicio de
  sesión (que cifra la contraseña y gasta mucha CPU) deja en cola al resto: login, categorías y lista tardan unos 23 a 25 s. Los que ya
  estaban dentro (detalle, perfil, avisos) siguen respondiendo en 45 a 106 ms.
- **Con la entrada escalonada, 1000 usuarios activos a la vez responden en 46 ms (p95)** y la API atiende 502 peticiones por segundo.
  Esto corrige la lectura de la prueba anterior, donde el «límite» cerca de 300 usuarios venía en buena parte de arrancar todos a la vez.
- **Por qué la prueba lenta es más realista:** en la vida real las personas no inician sesión todas en el mismo segundo.

**Lo que esto NO demuestra** (además de lo de arriba):

- Es **una sola corrida por caso**, y la de entrada escalonada se hizo **con la API ya «caliente»** (después de la primera de 1000), así que
  puede verse mejor que una API recién encendida. No se repitió en frío.
- Solo **3 cuentas** compartidas entre los 1000 usuarios virtuales: el cifrado de la contraseña se paga igual en cada inicio de sesión,
  pero el resto de las consultas (perfil, avisos) cae sobre solo 3 usuarios, algo más fácil para la base que 1000 cuentas distintas.
- No se probaron las pruebas anteriores (200, 300, 400 y 700 usuarios) con entrada escalonada, así que no se puede decir dónde estaría
  el límite real con ese guion. Con 1000 no se encontró.
- Sigue siendo solo lectura y solo la API de Spring, en una laptop con k6 en la misma máquina.
