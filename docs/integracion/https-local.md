# C1 · HTTPS local en la laptop de la presentación

Responsable: Leonel (proxy, configuración del backend y guía). Android: Amore (que la app confíe en el
certificado). Decisión del equipo del 28/11/2026.

## Qué se decidió y qué queda fuera

- FoundIA se presenta **en local, en la laptop de Amore**, con HTTPS mediante un proxy inverso (nginx) y un
  certificado propio. Es lo que pide el reparto del Sprint 4 para C1: «Despliegue con HTTPS (proxy
  inverso) y certificado; actualizar los orígenes permitidos (CORS)».
- **Fuera del alcance:** publicar FoundIA en internet con un dominio y un certificado público. Motivo: no
  hay cuenta de servidor en la nube ni tiempo para asegurarlo antes de la entrega. Se presenta en la red
  Wi-Fi del salón.

## Cómo funciona

El proxy recibe HTTPS y lo pasa por dentro de Docker a cada servicio, que sigue igual que siempre.

| Puerto HTTPS | Servicio | Contenedor |
| --- | --- | --- |
| `https://IP:8443` | Web de usuarios | `frontend-usuario:5173` |
| `https://IP:8444` | Panel de administración | `frontend-admin:5174` |
| `https://IP:8445` | API de Spring (web y app) | `api:8081` |
| `https://IP:8446` | API de Django (panel y app) | `admin-api:8000` |

- El proxy está en `docker-compose.yml` con el perfil `https`: **sin ese perfil no arranca** y todo sigue
  como siempre en `localhost`. Su configuración está en `proxy/nginx.conf` y `proxy/comun`.
- **Límites por IP (H67 y FINDI):** Docker Desktop en Windows no deja ver la IP real de los teléfonos: todas
  las conexiones llegan desde el puente de Docker. Por eso Spring **no** lee `X-Forwarded-For` y los límites
  cuentan a todos los visitantes juntos (H67: 30 visitas por minuto entre todos). Alcanza para la demo y nadie
  puede saltárselo. Probado el 28/11: leer la cabecera con `server.forward-headers-strategy=native` permitía
  inventarse una IP en cada visita, tanto por el proxy como entrando directo al puerto 8081, y se descartó. El
  proxy igual reemplaza `X-Forwarded-For` con la IP que ve, nunca la que manda el navegador.
- Las URL de la web y del panel, los orígenes de CORS y los enlaces de los correos se configuran con
  variables de `.env` (ver `.env.example`, sección C1). Sin ellas quedan los valores de `localhost`.

## Una sola vez en la laptop

1. **IP de la laptop en el Wi-Fi** (PowerShell):

   ```powershell
   Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias 'Wi-Fi'
   ```

2. **Certificado** en `.certs-dev/` (el mismo del modo celular de la web; la carpeta está en `.gitignore` y
   la clave nunca se sube). En Git Bash, desde la raíz, cambiando `TU_IP`:

   ```bash
   mkdir -p .certs-dev
   MSYS_NO_PATHCONV=1 openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
     -keyout .certs-dev/clave.pem -out .certs-dev/certificado.pem -subj "/CN=FoundIA local" \
     -addext "subjectAltName=IP:TU_IP,IP:127.0.0.1,DNS:localhost"
   ```

   Si la laptop cambia de IP (otra red), hay que volver a crearlo con la IP nueva.

3. **`.env`**: además de los secretos de siempre, las líneas de la sección C1 de `.env.example` con la IP
   real, sin el `#` del inicio.

4. **Firewall de Windows**: permitir que los teléfonos del Wi-Fi lleguen a los puertos 8443 a 8446. En
   PowerShell **como administrador**:

   ```powershell
   New-NetFirewallRule -DisplayName "FoundIA HTTPS local" -Direction Inbound -Protocol TCP -LocalPort 8443-8446 -Action Allow -Profile Private
   ```

   La red del Wi-Fi tiene que estar como **privada** en Windows.

5. **Confiar en el certificado** en cada equipo que vaya a abrir la web:
   - Laptop: abrir `https://TU_IP:8443` y, en el aviso, **Configuración avanzada → Continuar**. Para que no
     avise, se puede importar `.certs-dev/certificado.pem` en «Entidades de certificación raíz de confianza»
     de Windows.
   - Celular (navegador): igual, **Configuración avanzada → Continuar**.

## Cada vez

```bash
docker compose --profile https up -d --build
```

- Web: `https://TU_IP:8443`. Panel: `https://TU_IP:8444`.
- Para volver a lo de siempre: `docker compose --profile https stop proxy` y quitar las líneas C1 del
  `.env` (las web vuelven a `http://localhost`).

## Lo que le toca a Android (Amore)

1. Apuntar la app al proxy con las propiedades de Gradle que ya existen (en `~/.gradle/gradle.properties`,
   fuera de Git):

   ```properties
   foundiaApiUrl=https://TU_IP:8445/
   foundiaAdminApiUrl=https://TU_IP:8446/
   foundiaWebUrl=https://TU_IP:8443/
   ```

2. Que la app confíe en el certificado de la laptop: copiar `.certs-dev/certificado.pem` (solo el
   certificado, **nunca** `clave.pem`) y declararlo en un `network_security_config` como certificado de
   confianza para esa IP. Sin esto, Android rechaza la conexión.
3. Generar el APK y probar en el teléfono, por Wi-Fi y sin cable: inicio de sesión, publicar con foto, chat
   con foto, avisos y las páginas del WebView.

## Pruebas que pide el reparto (C1) y cómo registrarlas

| Prueba | Cómo | Resultado esperado |
| --- | --- | --- |
| Web por HTTPS | Abrir `https://TU_IP:8443` desde la laptop y desde un celular del Wi-Fi; iniciar sesión, publicar con foto y abrir el chat | Todo carga; la cámara en vivo pide permiso |
| Panel por HTTPS | `https://TU_IP:8444`, entrar como administrador, ver respaldos y el chat de reclamos | Todo carga, fotos del chat incluidas |
| App y WebView por HTTPS | APK con las URL de arriba, por Wi-Fi | Inicia sesión; Términos y Privacidad abren dentro de la app |
| Contenido mixto bloqueado | En la consola del navegador (F12), con la web abierta por HTTPS | Ningún aviso de *mixed content*: nada se pide por `http://` |
| CORS | Con la web en `https://TU_IP:8443` | Ningún error de CORS en la consola |
| Límite de H67 | 31 visitas en un minuto, cada una con otra `X-Forwarded-For` inventada, por `:8445` y por `:8081` | Pasan 30 y la 31 recibe 429: la cabecera inventada no sirve |
| Sin el perfil `https` | `docker compose up -d` sin `--profile https` | Todo sigue en `http://localhost` como antes |

Cada resultado se anota con la fecha, quién lo probó y una captura en `docs/pruebas/`.

## Problemas frecuentes

| Qué pasa | Por qué | Qué hacer |
| --- | --- | --- |
| El proxy no arranca: no encuentra `/certs/certificado.pem` | Falta el certificado | Crearlo (paso 2) |
| El celular no abre la página | Otra red, firewall o la IP cambió | Misma red Wi-Fi, regla del firewall (paso 4) y certificado con la IP actual |
| La web carga pero no inicia sesión (error de CORS) | Falta el origen HTTPS en `CORS_ALLOWED_ORIGINS` | Revisar `.env` y volver a levantar `api` y `admin-api` |
| La web pide algo por `http://localhost` | Faltan `FOUNDIA_URL_SPRING` o `FOUNDIA_URL_DJANGO` en `.env` | Agregarlas y volver a crear `frontend-usuario` y `frontend-admin` |
| La app dice que no puede conectarse | No confía en el certificado o apunta a otra IP | Revisar el `network_security_config` y las propiedades de Gradle |
