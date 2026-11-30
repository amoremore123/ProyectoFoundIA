# Auditoría de interfaz y rendimiento de la app Android · 30/11/2026

Hecha revisando el código y la app en el emulador, con criterios de Material 3 y de rendimiento de Jetpack Compose. Las dos primeras correcciones siguen buenas prácticas y **no se midieron**; las mediciones que sí se hicieron están en la sección
«Mediciones del 30/11». Capturas en `auditoria-ui/`.

## Lo que se cambió (dos cambios pequeños, con pruebas)

1. **`contentType` en las 9 listas perezosas** (`LazyColumn` y `LazyRow` de Inicio, Buscar, Detalle, Chat y Asistente). Las `key` ya
   estaban en todas; faltaba el tipo de contenido, que permite reutilizar elementos al desplazar. Cambio mecánico, sin efecto visible.
2. **«Mis publicaciones»: no se muestra el recuadro vacío «Sin fotografía» cuando el objeto no tiene foto.** Antes cada objeto sin
   foto ocupaba una tarjeta enorme con un recuadro gris de unos 140 dp (`reportes-antes.png`); ahora la tarjeta queda compacta
   (`reportes-despues.png`).

Verificado: compila, 172 de 172 pruebas unitarias en verde, y en el emulador Buscar, Inicio y Reportes se muestran y se desplazan sin
errores.

## Lo que se encontró y NO se cambió (con el motivo)

| Hallazgo | Por qué no se tocó ahora |
| --- | --- |
| «Mis publicaciones», «Avisos» y «Mensajes» dibujan **todos** sus elementos de una vez (`Column` con scroll y `forEach`) en vez de usar una lista perezosa | Pasarlas a `LazyColumn` obliga a reestructurar `Pagina`, el contenedor que usan casi todas las pantallas. Con los datos reales (pocos objetos) no se nota, y el riesgo de romper algo a pocas horas de la entrega es mayor que el beneficio |
| La compilación **release** tiene `isMinifyEnabled = false` y no hay perfil de línea base (baseline profile) | El APK release quedó **fuera del alcance** por decisión del equipo (decisión 3). Activar R8 exige reglas para Retrofit, Gson, Room y Firebase y probarlas |
| La **paleta** de la app (`Color.kt`, azul `#2563EB`, de `docs/diseño/guia-interfaz.md`) no coincide con los tokens de la web (`--primary #0b3d91`, `--accent #00a3e0`) | Visualmente se ven parecidas (mismo FINDI, azul y amarillo), y recolorear toda la app ahora puede dejar contrastes sin revisar. Conviene unificar los tokens después de la entrega |
| En «Buscar» el subtítulo queda pegado al título y hay un hueco desigual entre «Buscar con una foto» y «Más filtros» | Es un detalle menor de espacios; no se diagnosticó la causa |
| La app no usa el color dinámico de Android 12+ | Es una decisión de marca razonable, no un error |

## Limpieza de datos de la demo

En la base de la presentación se borraron dos objetos de prueba míos (ids 16 y 17, estado `ELIMINADO`, de las pruebas de M5), junto con
5 registros de eventos que apuntaban a ellos. «Mis publicaciones» de `luis@` ya solo muestra sus 5 objetos de la demo.

## Sin hacer

- Medir el rendimiento antes y después (frame times, arranque).
- Pasar a listas perezosas las tres pantallas de arriba, y unificar paleta con la web.

## Mediciones del 30/11 (emulador; 3 corridas por caso; desplazando la lista 12 veces)

| Qué | Depuración (lo que se instala hoy) | Release sin R8 |
| --- | --- | --- |
| Arranque en frío | ≈ 1,5 s (0,7 a 2,0 s) | ≈ 0,56 s (0,39 a 0,68 s) |
| Cuadros con tirón al desplazar **Buscar** | ≈ 15 % (12 a 19 %) | ≈ 4,9 % (4,4 a 5,5 %) |
| Cuadros con tirón al desplazar **Inicio** | ≈ 21 % (16 a 25 %) | ≈ 11,9 % (11,1 a 12,4 %) |
| Tamaño del APK | 39,8 MB | 34,2 MB |

**Cómo leerlo:** la compilación de depuración exagera los tirones; es normal. **Es un emulador, no un teléfono**: sirve para comparar
antes y después, no para prometer cifras en un celular real. La variación entre corridas en depuración es grande (± 5 puntos).

**Experimento que no funcionó:** se cambió `SubcomposeAsyncImage` por `AsyncImage` en las tarjetas con foto (la guía lo recomienda
para listas). **No hubo mejora medible** (Buscar 15 % → 13 %, Inicio 21 % → 22 %, dentro del ruido). **Se revirtió**: no se entrega
un cambio sin beneficio probado.

**Hallazgo importante para la presentación:** un APK **release no puede conectarse** al HTTPS de la laptop. La configuración que
confía en el certificado instalado en el teléfono (`debug-overrides` en `network_security_config.xml`) solo vale para compilaciones de
depuración, así que el release muestra «No hay conexión con FoundIA». Por eso **la presentación debe usar el APK de depuración**
(`FoundIA-Sprint4-Amore-https-laptop.apk`). Las cifras del release salen de datos en caché local, no del flujo completo.

**Lo que más mejoraría la fluidez es la compilación release** (menos de la mitad de tirones y arranque ≈ 3 veces más rápido), y el
APK release quedó fuera del alcance por decisión del equipo. Queda como mejora posterior, junto con R8 y un perfil de línea base.

## Listas perezosas en «Mis publicaciones», «Avisos» y «Mensajes» · 30/11/2026

Antes dibujaban **todos** sus elementos de una vez (`Column` con scroll y `forEach`). Ahora usan una lista perezosa (`LazyColumn`):
solo se dibujan los elementos que se ven, con `key` (el id) y `contentType` en cada uno. Se agregaron dos piezas reutilizables en
`Formularios.kt`: `PaginaLazy` (la página con lista perezosa) y `consultaLazy` (lo mismo que `Consulta`, para listas perezosas). El
resto de pantallas no cambia.

Verificado: compila; **180 de 180 pruebas unitarias en verde**; en el emulador, con la cuenta de Ana y datos reales de la demo,
«Avisos» (5 sin leer, desplazamiento, botones), «Mis publicaciones» (fotos, Ver/Editar/Eliminar/Revisar coincidencias, desplazamiento)
y «Mensajes» (estado vacío) se muestran y funcionan, sin cierres de la app.

**No probado:** que sea más rápido (no se midió; con pocos elementos la diferencia no se nota y el beneficio aparece con listas
largas), la acción de eliminar y la de marcar leídas desde la nueva lista, ni la lista de Mensajes con conversaciones (la cuenta de
prueba no tenía).

## Paleta y estilo alineados con la web · 30/11/2026

La web de usuario usa azul `#0866F5`, amarillo `#FFD400`, naranja `#FF8500` y marino `#14234B` (`styles/foundia.css`), con héroes en
degradado azul, la frase destacada en amarillo, el trazo amarillo y naranja detrás, botones azules con brillo, chips de «Perdido» en
naranja y «Encontrado» en azul. La app ya compartía el azul y a FINDI, pero sus pantallas internas se veían planas (botones sin
relleno, chips verde azulado, encabezados sin marca). Cambios, todos de apariencia (no cambian datos ni flujos):

1. **Tema** (`Theme.kt`): el color secundario pasó del verde azulado `#006B8A` a azul de marca (`#0552C7` en claro, `#8AB8FF` en oscuro).
   Así los chips seleccionados, avisos y filtros salen azules, como en la web.
2. **Chips «Perdido» / «Encontrado»** (`ObjetoCard.kt`): naranja y azul, con borde fino, en claro y en oscuro.
3. **Botón principal** (`BotonPrincipal`): degradado azul `#0A3FB8 → #0866F5` con brillo azul; deshabilitado se ve gris.
4. **Encabezados** (`Cabecera`): una marca amarilla y naranja bajo el título de cada pantalla.
5. **Encabezado «héroe» de Buscar** (`CabeceraHero`): degradado azul, «que importa.» en amarillo y el trazo de la marca en la esquina.
6. **Tarjetas y paneles**: esquinas de 24 dp y sombra suave. **Campo de búsqueda** relleno, sin borde, con la lupa en azul.
   **«Buscar con una foto»** como botón tonal con ícono.
7. **Arreglo de paso:** en Buscar desapareció el hueco desigual entre «Buscar con una foto» y «Más filtros» (había un elemento vacío
   que sumaba espacio; es el hallazgo del espaciado de la auditoría).

Capturas en `auditoria-ui/`: `rediseno-buscar-antes.png`, `rediseno-buscar-despues-oscuro.png`, `rediseno-buscar-despues-claro.png` y
`rediseno-inicio-despues-claro.png`.

Verificado: compila, **181 de 181 pruebas unitarias en verde**, y en el emulador (con datos reales de la demo) se vieron Inicio y
Buscar en claro y en oscuro, y «Mis publicaciones» en claro.

**No probado:** las demás pantallas con el tema nuevo (Publicar, Detalle, Chat, FINDI, Perfil, formularios, avisos de error); no se
midió el rendimiento ni se probó en un teléfono real; el modo oscuro solo se vio en Inicio y Buscar. Es una opinión de diseño, no una
medición: «se ve más impactante» lo decide Amore al verla. `Color.kt` (la paleta vieja de la guía) no se tocó: ya no la usa nada del tema.
