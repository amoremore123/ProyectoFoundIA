# FINDI conserva la conversación y ojito en las contraseñas

Responsable: Yajaira · 30/11/2026

**Resultado: 40 de 40 comprobaciones en Chrome** con `revisar_findi_y_ojito.mjs` (Playwright 1.65.1 y axe-core), en la
base de desarrollo local. Solo se hicieron preguntas a FINDI: no se crearon cuentas ni se enviaron los formularios. La
contraseña de las capturas (`Ejemplo#123`) es inventada. El celular fue simulado (375 px, por HTTPS), no uno físico.

## FINDI

Cada caso se probó en tamaño de laptop (1280 px) y de celular (375 px, HTTPS).

| Caso | Esperado | Obtenido |
| --- | --- | --- |
| Esperar 12 segundos después de la respuesta | Sigue abierto con la conversación | ✅ En los dos |
| Recargar la página | Sigue abierto con la pregunta y la respuesta | ✅ En los dos ([celular](01-findi-celular-tras-recargar.jpg), [laptop](02-findi-laptop-tras-recargar.jpg)) |
| Pasar por Iniciar sesión y volver | La conversación sigue | ✅ En los dos |
| Pulsar «Terminar conversación» | La confirmación queda por encima del chat | ✅ En los dos ([captura](03-findi-confirmar-terminar.jpg)) |
| Confirmar | Se borra y empieza otra | ✅ En los dos |
| Errores de JavaScript en la página | Ninguno | ✅ En los dos |

**Antes del cambio** se vigiló el chat 30 segundos en 4 casos (laptop y celular simulado, con y sin sesión). No se cerró
solo, así que **el cierre a los 5 segundos no se pudo reproducir**. En los 4, al recargar la página se cerraba y perdía
la conversación. Con una sesión vencida, la web llevaba a Iniciar sesión en 1 o 2 segundos, donde no está FINDI. No está
confirmado que el cierre reportado fuera uno de estos casos.

La conversación se guarda en `sessionStorage` (`foundia-findi`): hasta 40 mensajes, sin fotos y de una sola cuenta. Se
borra al terminarla, al cerrar sesión o al cerrar la pestaña, y no se muestra a otra cuenta. Está declarada en la página
de Cookies.

## Ojito

Se probó a 320 y 1280 px, en modo claro y oscuro: en Iniciar sesión y en los dos campos de Crear cuenta.

| Caso | Esperado | Obtenido |
| --- | --- | --- |
| Pulsar el ojito con el mouse y luego con la barra espaciadora | Muestra y oculta la contraseña sin borrarla | ✅ 12 de 12 ([claro](04-ojito-iniciar-sesion-claro.jpg), [oscuro](05-ojito-iniciar-sesion-oscuro.jpg)) |
| Mostrar «Contraseña» en Crear cuenta | «Confirmar contraseña» sigue oculta | ✅ ([captura](06-ojito-crear-cuenta.jpg)) |
| Tamaño del botón | 44 px de ancho y 40 px de alto, como mínimo | ✅ 46 × 46 px |
| Accesibilidad de los campos y desborde | Sin fallas de axe ni desborde | ✅ 8 de 8 |
| Botón «Terminar conversación» de FINDI | Sin fallas de axe y dentro de la pantalla | ✅ 4 de 4 |
| Errores de JavaScript en la página | Ninguno | ✅ 4 de 4 |

## Otras pruebas

- **Vitest, web de usuarios:** 390 en verde, 16 nuevas (`ChatHistorial.test.jsx` y `CampoPassword.test.jsx`). Cubren
  también el cambio de cuenta, el cierre de sesión, las respuestas que llegan tarde, las fotos que no se guardan y los
  datos dañados. La web compila.
- **C2:** 30 de 30 con estos cambios (`docs/pruebas/c2-playwright.md`). C2 comprueba que lo anterior sigue funcionando y
  usa los nuevos campos de contraseña, pero **no tiene un recorrido para el historial de FINDI ni para el ojito**.

## Sin probar

- Un celular físico y lectores de pantalla.
- El ojito en el panel y en «Nueva contraseña»: no se agregó ahí.

## Cómo repetirla

Con el proyecto y el modo celular encendidos, desde la raíz. La dirección del modo celular está escrita en el script; hay
que cambiarla si cambió la IP. El segundo dato es una carpeta que ya exista, para las capturas:

```bash
node docs/pruebas/sprint4-yajaira/findi-y-ojito/revisar_findi_y_ojito.mjs "$(pwd -W)" carpeta-de-capturas
```
