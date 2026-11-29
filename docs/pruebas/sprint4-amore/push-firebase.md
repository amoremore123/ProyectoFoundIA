# Push y Firebase Auth (H57 y H72) · estado al 29/11/2026

Entorno: laptop de Amore, proyecto Docker `foundia-demo` (perfil `https`), proyecto de Firebase `foundia-2a615`.
La cuenta de servicio se generó en la consola de Firebase el 29/11 y se guarda **fuera del proyecto y de Git** (carpeta
`secretos` del usuario); en el servidor llega por la variable `FIREBASE_CREDENCIALES_JSON` del `.env`, que tampoco está en Git.

| Caso | Esperado | Obtenido | Estado |
| --- | --- | --- | --- |
| La API reconoce la cuenta de servicio | La variable llega a `api` y `admin-api` y el log ya no dice «Push apagado» | La variable está en los dos contenedores y el log ya no dice «Push apagado» | Probado |
| H72: `POST /api/auth/firebase-token` con sesión de `ana@` | 200 con un token personalizado (antes, sin credenciales, daba 503) | 200 con `token`, `uid` y `expiraEn` | Probado en la API (por HTTPS, `:8445`) |
| H72: la app inicia sesión en Firebase con ese token y aparece el UID en Firebase → Authentication | UID visible en la consola | — | **Sin probar** (falta un Android y la app apuntando al servidor) |
| H72: «cerrar sesión en todos los dispositivos» revoca la sesión de Firebase | La sesión deja de renovarse | — | **Sin probar** |
| H57: el teléfono queda registrado (fila en `dispositivos`) | Una fila nueva para la cuenta | — | **Sin probar** (falta un Android) |
| H57/H69: push con la app cerrada desde Avisos masivos | Llega en menos de un minuto, con captura; al tocarlo abre la pantalla correcta | — | **Sin probar** (falta un Android) |
| Push con el permiso negado y con otra cuenta | No llega el push; el aviso sí aparece en la bandeja | — | **Sin probar** |

## Conclusión

El **servidor** ya tiene Firebase activo y emite tokens de Firebase Auth. **Falta todo lo que ocurre en un teléfono**:
registro del dispositivo, llegada del push con la app cerrada y el inicio de sesión en Firebase desde la app. No se marca
H57 ni H72 como terminados hasta tener esas pruebas con captura.

## Pendiente de seguridad

Al terminar la presentación, borrar la clave de la cuenta de servicio en la consola de Firebase (Configuración del proyecto →
Cuentas de servicio) y quitarla del `.env`. En la carpeta Descargas queda además una clave más vieja (21/11) que conviene
borrar o revocar.
