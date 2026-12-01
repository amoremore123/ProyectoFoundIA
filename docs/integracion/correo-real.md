# Correos reales con copia en Mailpit (opcional)

Responsable: Yajaira · 30/11/2026

Por defecto, los correos de FoundIA solo llegan a Mailpit (`http://localhost:8025`). Con
`docker-compose.correo.yml`, Mailpit **guarda la copia y además reenvía** cada correo a la dirección de la persona.
Vale para todos: código de verificación, restablecer contraseña, avisos y eliminación de cuenta. Spring, Django y
`docker-compose.yml` no cambian, y quien no use el archivo opcional sigue como antes.

```
Spring / Django ──► Mailpit (guarda la copia) ──► proveedor (por ejemplo, Gmail) ──► correo de la persona
```

## Una sola vez: la cuenta que envía

1. Usar una cuenta de Gmail **solo para FoundIA**, no la personal ni la de Tecsup.
2. Activar la **verificación en dos pasos** de esa cuenta.
3. Crear una **contraseña de aplicación** en <https://myaccount.google.com/apppasswords>. No es la contraseña normal de
   Gmail y se puede revocar cuando se quiera.
4. En el `.env` de la raíz (Git lo ignora), con la contraseña de aplicación **sin espacios**:

   ```
   CORREO_USUARIO=la-cuenta-de-foundia@gmail.com
   CORREO_CLAVE=contraseña-de-aplicación
   ```

La contraseña no va en Git, en el grupo, en capturas ni en un chat. `docker inspect foundia-mailpit` también la
muestra: no compartir esa salida. Para otro proveedor que use STARTTLS y usuario con contraseña, se agregan
`CORREO_HOST` y `CORREO_PUERTO` (por defecto, `smtp.gmail.com` y `587`).

## Encender y apagar

Encender el reenvío:

```powershell
docker compose -f docker-compose.yml -f docker-compose.correo.yml up -d mailpit
```

Apagarlo (los correos vuelven a quedarse solo en Mailpit):

```powershell
docker compose up -d mailpit
```

Los dos comandos vuelven a crear el contenedor y **Mailpit pierde los correos que tenía**. Un `docker compose up` sin
el archivo opcional también apaga el reenvío. Si faltan los datos en el `.env`, el primer comando se detiene y dice
cuál falta.

## Qué se envía y qué no

- **Solo se quedan en Mailpit** los correos para `@foundia.dev` y para dominios que terminan en `.invalid`, `.test`,
  `.example` o `.localhost`: las cuentas de desarrollo y de las pruebas automáticas no existen.
- El remitente que ve la persona es `CORREO_USUARIO`, no `no-reply@foundia.dev`.
- **No usarlo en el QA** ni con direcciones de personas que no sepan que se les va a escribir.

## Límites

- **Si el proveedor rechaza el correo o no hay internet, la web igual dice que lo envió:** Mailpit ya lo aceptó. La
  copia queda en Mailpit y el motivo se ve con `docker logs foundia-mailpit`. No se reintenta.
- El correo puede llegar a «Spam» y la cuenta tiene un límite diario de envíos.
- Los enlaces de los correos abren la dirección de `WEB_URL` (Spring), que por defecto es `http://localhost:5173`:
  **solo funcionan en la laptop**. El código de verificación no usa enlace y funciona desde cualquier lugar.
- El proveedor recibe el nombre, el correo y el contenido de cada mensaje. Antes de usarlo con personas reales, el
  equipo debe revisar si corresponde decirlo en la política de privacidad (Ley 29733).

## Pruebas del 30/11/2026

En contenedores aislados, con la imagen de Mailpit 1.31.6 y la configuración de `docker-compose.correo.yml`. El
proveedor fue otro Mailpit con STARTTLS y contraseña; para la prueba solo se cambiaron el servidor, el puerto y la
validación de su certificado temporal. No se enviaron correos reales.

| Caso | Resultado |
| --- | --- |
| Faltan los datos en el `.env` | ✅ Se detiene y dice cuál falta |
| Con el archivo opcional | ✅ Mailpit conserva sus puertos |
| Sin el archivo opcional | ✅ No hay reenvío |
| Copia en Mailpit | ✅ 9 de 9 correos |
| 2 direcciones reales y 2 parecidas a las excluidas (`@latest.com`, `@foundia.dev.pe`) | ✅ Llegan las 4 |
| 5 direcciones ficticias (con mayúsculas y subdominios) | ✅ Ninguna sale de Mailpit |
| Remitente | ✅ El de `CORREO_USUARIO` |
| Texto, HTML y logo | ✅ Llegan completos |
| Proveedor caído | ✅ Mailpit acepta el correo y guarda la copia |
| Registro con el proveedor caído | ✅ Muestra el error |
| Contraseña en el registro de Mailpit | ✅ No aparece |

**Sin probar:** el envío con Gmail y la llegada a una bandeja real. Faltan la cuenta y su contraseña de aplicación.

Documentación usada: <https://mailpit.axllent.org/docs/configuration/smtp-relay/>
