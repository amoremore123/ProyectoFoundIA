# Retrospectiva del Sprint 4 · BORRADOR para discutir con el equipo

**Esto es un borrador preparado por Amore (Scrum Master del Sprint 4) con su asistente. No es el acta de una reunión.** Sale solo de
hechos que están en el repositorio, en la CI y en los documentos de revisión del 27 y 29/11. La retrospectiva real la tiene que
hacer el equipo: cada punto de abajo se confirma, se corrige o se borra en esa conversación, y las acciones las acuerdan los tres.

## Qué salió bien

- **El código del Sprint 4 quedó completo y junto en `dev/leonel`**, con el CI en verde en las 5 suites (Spring, Django, las dos webs y
  Android).
- **HTTPS local** en la laptop de la presentación, abierto desde un celular con capturas de los 4 puertos.
- **Push con la app cerrada y Firebase Auth** probados en emulador, con capturas.
- **Probar de verdad encontró fallos reales** que las pruebas unitarias no veían: la app nunca entraba a Firebase Auth (H72), la
  búsqueda por foto fallaba siempre (M6), la lista no se actualizaba al editar (M5) y la ubicación podía mostrar un lugar viejo (M4).
- **Los documentos pasaron a decir la verdad** («probado en emulador», «sin probar»), en vez de marcar como hecho lo que no lo estaba.

## Qué salió mal (con la evidencia)

- **Integramos tarde.** Los commits se concentraron el 22, 23 y 29/11 (en `dev/leonel`: 43, 51 y 41 commits esos días; 2 el 25/11 y 4 el
  26/11). La web y Android se unieron al backend a días de la entrega.
- **Trabajo duplicado por no leer lo que subía el otro:** dos Swagger, dos versiones de la hora de Lima y dos scripts de limpieza de
  datos. Al unirlos, Spring dejó de arrancar (`DuplicateKeyException: springdoc`).
- **Cosas que solo existían en una PC:** las fotos de ejemplo de la web no estaban en Git porque `.gitignore` las excluía, y un `.env`
  obligatorio se avisó un día después.
- **CI en rojo y se siguió subiendo:** la rama de la web llegó a 7 ejecuciones seguidas en rojo.
- **Se llamó «hecho» a lo no probado de punta a punta:** push, Firebase Auth, M5, M6. Al probarlo salieron errores.
- **Documentos que decían cosas falsas:** la entrega de Android decía que no hubo teléfono físico cuando sí se usó uno, y daba un
  número de pruebas que no coincidía con el CI.
- **Pruebas inestables** que ponen el CI en rojo sin que cambie la capa (`ExperienciaTest` el 26/11, `ViewModelsMvvmTest` el 29/11).
- **Decisiones sin responder durante días:** dónde desplegar, H72 A o B, Google Maps, Crashlytics y la consulta al docente.
- **Nadie probó el proyecto en una PC limpia** hasta el final, y Docker Desktop se apagó solo varias veces en la laptop de la
  presentación.
- **Sin Android físico:** lo que define el curso de Móvil se probó solo en emulador.
- **Etiqueta `sprint-3` tardía:** el Sprint 3 llegó a main el 19/11 y la etiqueta se puso el 26/11.

## Qué mejorar (propuestas, para acordar entre los tres)

| Propuesta | Por qué | Quién (a definir) |
| --- | --- | --- |
| Fechas fijas de integración cada pocos días desde el inicio del sprint | Se integró al final y todo falló junto | Scrum Master |
| Traer `dev/leonel` y revisar si ya existe lo que se va a hacer antes de empezar | Evitar duplicados | Los tres |
| Con el CI en rojo no se sube nada más hasta arreglarlo | Siete ejecuciones en rojo seguidas | Los tres |
| «Hecho» solo con prueba de punta a punta y evidencia | Push, Firebase, M5 y M6 | Los tres |
| Probar en una PC limpia a mitad del sprint, no al final | Fotos y `.env` solo en una máquina | Leonel |
| Decisiones con fecha límite escrita; sin respuesta no se avanza | Decisiones de 10 días sin respuesta | Scrum Master |
| Tener un Android disponible desde el principio del sprint | Todo lo de Móvil quedó en emulador | Amore |
| Una sola persona confirma el cierre (etiqueta en main) el mismo día | La etiqueta de `sprint-3` tardó una semana | Scrum Master |

## Lo que falta para que esto sea la retrospectiva del sprint

- Que el equipo se reúna, corrija este borrador y apruebe las acciones.
- Registrar **fecha, quiénes asistieron** y qué se acordó. Sin eso, este archivo sigue siendo solo un borrador.

## Burndown y daily: no incluidos

El **burndown** y el **registro de las daily** no están en el repositorio y **no se reconstruyen aquí**: inventar horas o asistencias
sería escribir cosas que no ocurrieron. Si existen fuera de GitHub, hay que mostrarlos tal cual; si no existen, se dice en la
presentación que no se llevaron.
