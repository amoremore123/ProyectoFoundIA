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
