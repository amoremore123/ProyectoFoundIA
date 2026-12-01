# Push y Firebase Auth (H57 y H72) · pruebas del 29/11/2026

**Importante: estas pruebas se hicieron en un emulador Android (Medium_Phone, Android con Google Play), no en un teléfono
físico.** Amore no tiene un Android. Lo que solo un teléfono real demuestra se declara abajo como «sin probar».

Entorno: laptop de Amore, proyecto Docker `foundia-demo` (base nueva con los datos de demostración), la app apuntando por
HTTP a `10.0.2.2` (puertos 8081 y 8000). Proyecto de Firebase `foundia-2a615`. La cuenta de servicio se generó en la consola de
Firebase el 29/11 y se guarda fuera del proyecto y de Git; llega al servidor por `FIREBASE_CREDENCIALES_JSON` del `.env`
(también fuera de Git).

## Resultados

| Caso | Esperado | Obtenido | Estado |
| --- | --- | --- | --- |
| La API usa la cuenta de servicio | El log ya no dice «Push apagado» | Correcto | Probado |
| H72: `POST /api/auth/firebase-token` | 200 con un token personalizado (antes, sin credenciales, 503) | 200 | Probado en la API |
| Firebase acepta ese token | `signInWithCustomToken` responde 200 | 200 | Probado |
| H57: el emulador queda registrado | Una fila nueva en `dispositivos` con la cuenta | Filas `ANDROID` para `ana@` y `luis@` | Probado en emulador |
| H57/H69: push con la app cerrada | La notificación llega desde Avisos masivos | Llegó en pocos segundos con la app cerrada (`am kill`, sin «forzar detención»). Captura `push-firebase/01-push-con-la-app-cerrada.png` | Probado en emulador |
| Tocar la notificación | Abre la pantalla de avisos | Abre «Tus novedades» con el aviso. Captura `02-al-tocar-abre-novedades.png` | Probado en emulador |
| Permiso de notificaciones negado | No llega push; el aviso aparece en la bandeja | 0 notificaciones en la barra; el aviso «Aviso sin permiso» está en `GET /api/notificaciones` sin leer | Probado en emulador |
| H72: la app entra a Firebase Auth | Aparece el usuario y su fecha de acceso cambia | Con Luis (`foundia-3`, acceso 22/11) la fecha pasó a 29/11 tras iniciar sesión en la app. Captura `03-firebase-auth-usuarios-29-nov.jpg`. El log de la app dice «entrada con el token personalizado = true» | Probado en emulador |

## Error encontrado y corregido

Antes de la corrección la app **nunca entraba a Firebase Auth**: el cliente HTTP no mandaba la sesión a ninguna ruta
`/api/auth/*` salvo cerrar sesión, así que `POST /api/auth/firebase-token` llegaba sin token y el servidor respondía 401. El
fallo era silencioso (la app seguía funcionando con su sesión normal). Se corrigió para que esa ruta lleve la sesión
(`rutaLlevaSesion`) y se agregó `RutaSesionTest` (4 pruebas). Ahora la app deja una línea en el log con el resultado.

## Sin probar

- **Ningún teléfono físico.** Todo se hizo en emulador.
- «Cerrar sesión en todos los dispositivos» y que la sesión de Firebase deje de renovarse (depende de la decisión H72 A o B,
  todavía sin respuesta escrita del equipo).
- Que un push de la cuenta A **no** llegue a un dispositivo con la sesión de la cuenta B.
- H50 (aviso de reclamo aceptado con la app cerrada): el mecanismo es el mismo push, pero no se probó ese aviso concreto.
- Push con un teléfono en segundo plano largo tiempo, ahorro de batería de fabricantes distintos, etc.

## Seguridad de las claves

- **Hecho el 29/11:** se borró la clave vieja de la cuenta de servicio (creada el 21/11, id `5b3ec40a…`) en Google Cloud y el
  archivo que había en Descargas. La cuenta tiene ahora **una sola clave activa**, la del 29/11 (id `20d9c01c…`), y la API sigue
  emitiendo tokens de Firebase con ella (200).
- **Pendiente, al terminar la presentación:** borrar también la clave del 29/11 en Google Cloud (IAM y administración → Cuentas
  de servicio → `firebase-adminsdk` → Claves) y quitarla del `.env` y de la carpeta `secretos`. No se borra antes porque el push
  y Firebase Auth dejarían de funcionar.
