# HTTPS en la laptop de la presentación (C1) · 29/11/2026

Probado por: Amore, con apoyo de su asistente. Entorno: laptop de Amore, IP del Wi-Fi `192.168.1.10`, proyecto Docker
`foundia-demo` con el perfil `https` (proxy nginx, base nueva con `script.sql`, `seed.sql` y los datos de demostración).
Guía: `docs/integracion/https-local.md`.

**Cómo se probó:** la tabla de abajo se comprobó **desde la propia laptop con `curl`** (el navegador integrado de la herramienta
rechaza el certificado propio, así que esa parte no tiene capturas). **Después, el 29/11, se abrieron los 4 puertos desde un
celular en el mismo Wi-Fi** y hay capturas de cada uno (sección «Desde otro dispositivo»). Lo que sigue sin probarse está en
«Sin probar»: usar el panel desde otro dispositivo, la cámara en vivo y la app en un Android físico.

| Caso | Esperado | Obtenido |
| --- | --- | --- |
| `https://192.168.1.10:8443/` (web de usuarios) | 200 | 200 |
| `https://192.168.1.10:8444/` (panel) | 200 | 200 |
| `https://192.168.1.10:8445/api/categorias` (Spring) | 200 | 200 |
| `https://192.168.1.10:8446/api/admin/respaldos/` (Django, sin sesión) | 401 | 401 |
| Certificado | válido para la IP, `127.0.0.1` y `localhost` | `IP:192.168.1.10, IP:127.0.0.1, DNS:localhost`, vence el 29/11/2027 |
| Contenido mixto en el HTML de la web y del panel | ningún `src`/`href` con `http://` | 0 en ambos |
| CORS de Spring con el origen de la web | `Access-Control-Allow-Origin: https://192.168.1.10:8443` | Igual |
| CORS de Django con el origen del panel | `Access-Control-Allow-Origin: https://192.168.1.10:8444` | Igual |
| CORS con un origen ajeno | rechazado | 403 |
| Servidor tras reiniciar Docker | vuelve con `docker compose -p foundia-demo --profile https up -d` | Volvió; la API tardó unos segundos (502 al inicio) |
| Push | apagado sin cuenta de servicio | El log de la API dice «Push apagado: falta FIREBASE_CREDENCIALES_JSON» |

## Desde otro dispositivo (29/11/2026)

- Se creó la regla de firewall «FoundIA HTTPS local» (puertos 8443 a 8446, solo red privada) y el Wi-Fi pasó a **red privada**;
  la salida del comando confirmó la regla activa y los 4 puertos escuchan en `0.0.0.0`.
- **Amore abrió la web de FoundIA desde su celular, en el mismo Wi-Fi, por `https://192.168.1.10:8443`, y carga.** Captura:
  `https-celular-web-8443.webp` (hora 4:20 p. m., la barra muestra `…68.1.10:8443`). El navegador del celular marca el
  certificado con una advertencia roja: es lo esperado, porque el certificado es propio de la laptop y no está instalado en el
  celular. No se anotó el modelo ni el navegador exacto.
- **API de Spring** `https://192.168.1.10:8445/api/categorias` desde el celular (4:21 p. m.): devuelve las 8 categorías en JSON.
  Captura `https-celular-api-8445.png`. Los acentos se ven mal (`TelÃ©fonos`) porque el servidor responde `application/json` sin
  `charset` y el navegador del celular adivinó mal al mostrar el JSON crudo; los bytes son UTF-8 válido y la web y la app los
  leen bien. No es un error de la web ni de la app.
- **API de Django** `https://192.168.1.10:8446/api/admin/respaldos/` desde el celular (4:22 p. m.): responde «401 No autorizado»,
  que es lo correcto sin sesión. Captura `https-celular-django-8446.png` (la página salió traducida por el navegador).
- **Panel de administración** `https://192.168.1.10:8444` desde el celular (4:27 p. m.): carga la pantalla de inicio de sesión de
  administradores. Captura `https-celular-panel-8444.png`. Solo se abrió la pantalla de inicio de sesión; **no se entró** al panel
  desde el celular.

## Sin probar

- Iniciar sesión y usar el **panel** desde otro dispositivo: solo se vio su pantalla de inicio de sesión.
- Que la **cámara en vivo** de la web pida permiso por HTTPS.
- El **límite de visitas de H67** por HTTPS: lo probó Leonel el 28/11 (ver `docs/integracion/https-local.md`); aquí no se repitió.
- La app Android por HTTPS **en un teléfono físico**: en emulador sí se probó (inicio de sesión, Firebase y WebView, ver `emulador-6-3.md`), instalando antes el certificado de la laptop.
- **Las 4 capturas del PDF «Cierre final» (6.1) ya están** (`:8443`, `:8444`, `:8445` y `:8446`), tomadas desde un celular en el mismo Wi-Fi.

## Riesgo observado

Docker Desktop se detuvo solo al menos dos veces mientras se preparaba esto (27 y 29/11) y los contenedores quedaron
apagados hasta volver a encenderlo. Antes de la presentación hay que dejar Docker corriendo y comprobar los cuatro puertos.
