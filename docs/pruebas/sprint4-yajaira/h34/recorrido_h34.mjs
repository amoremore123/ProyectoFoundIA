// Punto 12 (H34): eliminar desde la pantalla del panel una cuenta con publicación con foto y chat con foto.
// SOLO en el QA: se niega a correr si la base no pertenece al proyecto de Compose «foundia-qa».
// Uso, con el QA encendido:  node docs/pruebas/sprint4-yajaira/h34/recorrido_h34.mjs <raíz del repo> <foto1.jpg> <foto2.jpg>
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , RAIZ, FOTO_OBJETO, FOTO_CHAT] = process.argv;
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
for (const contenedor of ['foundia-mysql', 'foundia-api', 'foundia-admin-api']) {
  const proyecto = docker('inspect', contenedor, '--format', '{{index .Config.Labels "com.docker.compose.project"}}');
  if (proyecto !== 'foundia-qa') throw new Error(`${contenedor} es del proyecto «${proyecto}», no de foundia-qa: no se ejecuta.`);
}

const require = createRequire(path.join(RAIZ, 'frontend/usuario/package.json'));
const { chromium, expect } = require('@playwright/test');
const apoyo = await import(pathToFileURL(path.join(RAIZ, 'frontend/usuario/e2e/apoyo.js')));
const { ADMIN, API, MAILPIT, PANEL } = apoyo;
const WEB = 'http://localhost:5173';
const SALIDA = path.join(RAIZ, 'docs/pruebas/sprint4-yajaira/h34');
mkdirSync(SALIDA, { recursive: true });

const sql = (consulta) => docker('exec', 'foundia-mysql', 'sh', '-c',
  'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql --default-character-set=utf8mb4 -uroot -N -B objetos_perdidos_db -e "$1"', 'sh', consulta);
const filas = [];
const anotar = (caso, esperado, obtenido, ok) => {
  filas.push({ caso, esperado, obtenido: String(obtenido), ok: Boolean(ok) });
  console.log(ok ? 'OK   ' : 'FALLA', '|', caso, '|', obtenido);
};
const estado = async (url, opciones = {}) => (await fetch(url, { cache: 'no-store', ...opciones })).status;
const con = (token) => ({ headers: { Authorization: `Bearer ${token}` } });
const pedir = async (url, token) => (await fetch(url, { cache: 'no-store', ...con(token) })).json();

const marca = apoyo.sufijo();
const nombre = `Retiro${apoyo.letras(5)}`;
const apellido = `Privado${apoyo.letras(5)}`;
const correo = `e2e-h34-${marca}@prueba.invalid`;
const password = apoyo.passwordPrueba(); // al azar; no se guarda ni se imprime
const objeto = `Termo verde ${marca}`;
const textoChat = `Soy ${nombre}, esta es la foto de mi termo ${marca}`;

const navegador = await chromium.launch({ channel: 'chrome' });
const abrir = async () => {
  const contexto = await navegador.newContext({ baseURL: WEB, locale: 'es-PE', timezoneId: 'America/Lima', viewport: { width: 1280, height: 900 } });
  await contexto.addInitScript(() => localStorage.setItem('foundia-almacenamiento', 'esencial'));
  return contexto.newPage();
};
const capturar = async (pagina, archivo, opciones = {}) => {
  await pagina.waitForTimeout(900);
  await pagina.screenshot({ path: path.join(SALIDA, archivo), type: 'jpeg', quality: 70, ...opciones });
};

const persona = await abrir();
const otra = await abrir();
const panel = await abrir();
try {
  // 1. Registro por pantalla con el código real de Mailpit
  await persona.goto('/registro');
  await persona.getByLabel('Nombre *').fill(nombre);
  await persona.getByLabel('Apellido *').fill(apellido);
  await persona.getByLabel('Correo electrónico *').fill(correo);
  await persona.getByLabel('Contraseña *', { exact: true }).fill(password);
  await persona.getByLabel('Confirmar contraseña *').fill(password);
  await persona.getByRole('checkbox', { name: /He leído y acepto los Términos/ }).check();
  await persona.getByRole('button', { name: 'Registrarme' }).click();
  await expect(persona).toHaveURL(/\/verificar\?correo=/);
  await persona.getByLabel('Código de verificación *').fill(await apoyo.codigoDeVerificacion(correo));
  await persona.getByRole('button', { name: /Verificar/ }).click();
  await expect(persona).toHaveURL(`${WEB}/`);
  const token = await persona.evaluate(() => localStorage.getItem('token'));
  const idUsuario = Number(sql(`SELECT id FROM usuarios WHERE correo='${correo}'`));
  anotar('Cuenta de prueba creada y verificada desde la web', 'Cuenta ACTIVO', `id ${idUsuario}, ${sql(`SELECT estado FROM usuarios WHERE id=${idUsuario}`)}`,
    idUsuario > 0 && sql(`SELECT estado FROM usuarios WHERE id=${idUsuario}`) === 'ACTIVO');

  // 2. La otra persona publica un hallazgo parecido; esta publica su objeto con foto por pantalla
  const categoria = await apoyo.categoriaActiva();
  const testigo = await apoyo.crearCuenta('h34otra');
  await apoyo.publicar(testigo, { tipo: 'ENCONTRADO', categoriaId: categoria.id, nombre: objeto, descripcion: 'Termo verde encontrado' });
  await persona.goto('/publicar');
  await persona.getByLabel('Nombre *').fill(objeto);
  await persona.getByLabel('Descripción *').fill(`Termo verde de ${nombre} ${apellido}`);
  await persona.getByLabel('Categoría *').selectOption(String(categoria.id));
  await persona.getByLabel('Ubicación *').fill('Biblioteca central');
  await persona.getByLabel('Fecha *').fill(apoyo.hoyLima());
  await persona.locator('#foto-objeto').setInputFiles(FOTO_OBJETO);
  await expect(persona.getByAltText(/^Vista previa de/)).toBeVisible({ timeout: 15_000 });
  await persona.getByRole('button', { name: 'PUBLICAR OBJETO' }).click();
  await expect(persona).toHaveURL(/\/objeto\/\d+$/, { timeout: 20_000 });
  const idObjeto = Number(persona.url().match(/(\d+)$/)[1]);
  await expect(persona.getByRole('heading', { level: 1, name: objeto })).toBeVisible();
  const rutaObjeto = sql(`SELECT url FROM fotos WHERE objeto_id=${idObjeto}`);
  const urlObjeto = rutaObjeto.startsWith('http') ? rutaObjeto : `${API}${rutaObjeto}`;
  const fotoAntes = await estado(urlObjeto);
  anotar('Publicación con foto, creada desde la web', 'La foto se sirve (200)', `objeto ${idObjeto}, foto ${fotoAntes}`, fotoAntes === 200);
  await capturar(persona, '01-publicacion-con-foto.jpg');

  // 3. Chat con una foto, por pantalla
  const tarjeta = persona.getByRole('listitem').filter({ hasText: objeto });
  await tarjeta.getByRole('button', { name: 'Contactar' }).click();
  await tarjeta.getByRole('button', { name: 'Conversar' }).click();
  await expect(persona).toHaveURL(/\/mensajes\/\d+$/);
  const idConv = Number(persona.url().match(/(\d+)$/)[1]);
  await persona.locator('#conv-foto').setInputFiles(FOTO_CHAT);
  await persona.getByLabel('Mensaje', { exact: true }).fill(textoChat);
  await persona.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(persona.getByRole('log').getByRole('img', { name: 'Foto enviada por ti' })).toBeVisible({ timeout: 15_000 });
  const [idMensaje, rutaChat] = sql(`SELECT id, imagen_url FROM mensajes_chat WHERE conversacion_id=${idConv} AND autor_id=${idUsuario} AND imagen_url IS NOT NULL`).split('\t');
  const urlChat = `${API}/api/conversaciones/${idConv}/mensajes/${idMensaje}/foto`;
  await apoyo.entrarConSesion(otra, testigo, `/mensajes/${idConv}`);
  await expect(otra.getByRole('log').getByRole('img', { name: new RegExp(`Foto enviada por ${nombre}`) })).toBeVisible({ timeout: 15_000 });
  const chatAntes = await estado(urlChat, con(testigo.token));
  anotar('Chat con foto, enviado desde la web', 'La otra persona ve la foto (200)', `conversación ${idConv}, foto ${chatAntes}`, chatAntes === 200);
  await capturar(otra, '02-chat-antes-la-otra-persona.jpg');

  // Archivos reales en el volumen, para comprobar después que se borraron
  const archivo = (ruta) => docker('exec', 'foundia-api', 'sh', '-c', 'find /app/uploads -type f -name "$1"', 'sh', path.posix.basename(ruta));
  const archivosAntes = [archivo(rutaObjeto), archivo(rutaChat)];
  anotar('Archivos de las dos fotos en el volumen', 'Existen los dos', archivosAntes.filter(Boolean).length, archivosAntes.every(Boolean));

  // 4. La persona pide la eliminación en su Perfil
  await persona.goto('/perfil');
  await persona.getByRole('button', { name: 'Solicitar eliminación de mi cuenta' }).click();
  await persona.getByRole('alertdialog').getByRole('button', { name: 'Sí, enviar solicitud' }).click();
  await expect(persona.getByText('Pendiente de revisión')).toBeVisible();
  anotar('Solicitud enviada desde Perfil', 'PENDIENTE; la cuenta sigue activa',
    sql(`SELECT s.estado, u.estado FROM solicitudes_eliminacion s JOIN usuarios u ON u.id=s.usuario_id WHERE u.id=${idUsuario}`).replace('\t', ' / '),
    sql(`SELECT CONCAT(s.estado,u.estado) FROM solicitudes_eliminacion s JOIN usuarios u ON u.id=s.usuario_id WHERE u.id=${idUsuario}`) === 'PENDIENTEACTIVO');
  await persona.getByRole('heading', { name: /eliminar mi cuenta/ }).scrollIntoViewIfNeeded();
  await capturar(persona, '03-solicitud-en-perfil.jpg');

  // 5. El administrador revisa la vista previa en el panel
  await panel.goto(`${PANEL}/login`);
  await panel.getByLabel('Correo electrónico *').fill(ADMIN.correo);
  await panel.getByLabel('Contraseña *').fill(ADMIN.password);
  await panel.getByRole('button', { name: 'Entrar' }).click();
  await expect(panel).not.toHaveURL(/\/login/);
  await panel.getByRole('link', { name: 'Eliminar cuentas' }).click();
  await panel.getByRole('row').filter({ hasText: correo }).getByRole('button', { name: /Abrir la solicitud/ }).click();
  const solicitud = panel.getByRole('region', { name: /^Solicitud de/ });
  await expect(solicitud).toBeVisible();
  const efecto = await solicitud.locator('dl > div').evaluateAll((divs) => Object.fromEntries(
    divs.map((d) => [d.querySelector('dt').textContent, d.querySelector('dd').textContent])));
  const vista = [efecto['Publicaciones que se eliminan'], efecto['Fotos de publicaciones'],
    efecto['Mensajes del chat (se reemplazan por «Mensaje eliminado»)'], efecto['Fotos del chat']];
  anotar('Vista previa en el panel', '1 publicación, 1 foto de publicación, 1 mensaje y 1 foto del chat', vista.join(', '), vista.join() === '1,1,1,1');
  await solicitud.scrollIntoViewIfNeeded();
  await capturar(panel, '04-panel-vista-previa.jpg', { fullPage: true });

  // 6. Con otro correo no se puede atender; con el correcto se confirma y se elimina
  const atender = solicitud.getByRole('button', { name: 'Atender y eliminar' });
  const campo = solicitud.getByLabel('Para atender, escribe el correo de la cuenta');
  await campo.fill('otro@prueba.invalid');
  anotar('Escribir otro correo en el panel', '«Atender y eliminar» deshabilitado', (await atender.isDisabled()) ? 'Deshabilitado' : 'Habilitado', await atender.isDisabled());
  await campo.fill(correo);
  await atender.click();
  await expect(panel.getByRole('alertdialog')).toContainText(correo);
  await capturar(panel, '05-panel-confirmacion.jpg');
  await panel.getByRole('alertdialog').getByRole('button', { name: 'Eliminar la cuenta' }).click();
  await expect(panel.getByRole('region', { name: 'Avisos del panel' }).getByRole('status').filter({ hasText: 'Cuenta eliminada.' })).toBeVisible({ timeout: 20_000 });
  await panel.getByRole('button', { name: 'Atendidas' }).click();
  const atendida = panel.getByRole('row').filter({ hasText: `eliminada-${idUsuario}@` });
  await expect(atendida).toBeVisible();
  const textoFila = (await atendida.innerText()).replace(/\s+/g, ' ');
  anotar('Panel, solicitudes atendidas', 'ATENDIDA, sin nombre ni correo de la persona', textoFila,
    textoFila.includes('ATENDIDA') && !textoFila.includes(nombre) && !textoFila.includes(correo));
  await capturar(panel, '06-panel-atendida-anonimizada.jpg');

  // 7. La persona ya no entra: ni con su contraseña ni con la sesión anterior
  const codigoLogin = await estado(`${API}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ correo, password }) });
  anotar('Iniciar sesión con el correo y la contraseña de antes (API)', '401', codigoLogin, codigoLogin === 401);
  const codigoSesion = await estado(`${API}/api/perfil`, con(token));
  anotar('Usar la sesión abierta antes de la eliminación (API)', '401', codigoSesion, codigoSesion === 401);
  const ingreso = await abrir();
  await ingreso.goto('/login');
  await ingreso.getByLabel('Correo electrónico *').fill(correo);
  await ingreso.getByLabel('Contraseña *', { exact: true }).fill(password);
  const [respuesta] = await Promise.all([
    ingreso.waitForResponse((r) => r.url().endsWith('/api/auth/login') && r.request().method() === 'POST'),
    ingreso.getByRole('button', { name: 'Entrar', exact: true }).click(),
  ]);
  anotar('Iniciar sesión desde la pantalla de la web', '401 y sigue en el inicio de sesión', `${respuesta.status()}, ${new URL(ingreso.url()).pathname}`,
    respuesta.status() === 401 && ingreso.url().endsWith('/login'));
  await capturar(ingreso, '07-no-puede-iniciar-sesion.jpg');

  // 8. Datos anonimizados en la base
  const cuenta = sql(`SELECT nombre, apellido, correo, estado, IFNULL(foto_perfil_url,'sin foto') FROM usuarios WHERE id=${idUsuario}`);
  anotar('Cuenta en la base', `Cuenta eliminada, apellido vacío, eliminada-${idUsuario}@foundia.invalid, ELIMINADO`, cuenta.replaceAll('\t', ' | '),
    cuenta === `Cuenta eliminada\t\teliminada-${idUsuario}@foundia.invalid\tELIMINADO\tsin foto`);
  const pub = sql(`SELECT estado, descripcion, IFNULL(ubicacion,'sin ubicación'), (SELECT COUNT(*) FROM fotos f WHERE f.objeto_id=o.id) FROM objetos o WHERE id=${idObjeto}`);
  anotar('Publicación en la base', 'ELIMINADO, descripción reemplazada, sin ubicación y 0 fotos', pub.replaceAll('\t', ' | '),
    pub === 'ELIMINADO\t[eliminada a pedido de la persona]\tsin ubicación\t0');
  const codigoObjeto = await estado(`${API}/api/objetos/${idObjeto}`);
  anotar('Abrir la publicación eliminada', '404', codigoObjeto, codigoObjeto === 404);
  const msj = sql(`SELECT texto, IFNULL(imagen_url,'sin foto') FROM mensajes_chat WHERE id=${idMensaje}`);
  anotar('Mensaje del chat en la base', 'Mensaje eliminado, sin foto', msj.replace('\t', ' | '), msj === 'Mensaje eliminado\tsin foto');

  // 9. Las fotos ya no se sirven (Spring borra los archivos cada minuto)
  const inicio = Date.now();
  let fotoDespues = await estado(urlObjeto);
  let quedan = archivosAntes.length;
  while (Date.now() - inicio < 150_000) {
    fotoDespues = await estado(urlObjeto);
    quedan = [archivo(rutaObjeto), archivo(rutaChat)].filter(Boolean).length;
    if (fotoDespues === 404 && quedan === 0) break;
    await new Promise((r) => { setTimeout(r, 3000); });
  }
  const segundos = Math.round((Date.now() - inicio) / 1000);
  anotar('Foto de la publicación (misma dirección que antes daba 200)', '404', `${fotoDespues} (a los ${segundos} s)`, fotoDespues === 404);
  const chatDespues = await estado(urlChat, con(testigo.token));
  anotar('Foto del chat, pedida por la otra persona (antes daba 200)', '404', chatDespues, chatDespues === 404);
  anotar('Archivos de las dos fotos en el volumen', 'Ninguno', `${quedan} (a los ${segundos} s)`, quedan === 0);
  const pendientes = sql('SELECT COUNT(*) FROM archivos_por_borrar');
  anotar('Tabla archivos_por_borrar', '0 filas', pendientes, pendientes === '0');

  // 10. Lo que ve la otra persona
  await otra.goto(`/mensajes/${idConv}`);
  await expect(otra.getByRole('log')).toBeVisible();
  await otra.waitForTimeout(1500);
  const visto = (await otra.locator('main').innerText()).replace(/\s+/g, ' ');
  anotar('Chat que ve la otra persona', '«Cuenta eliminada» y «Mensaje eliminado», sin nombre, apellido, correo ni texto', visto.slice(0, 330),
    visto.includes('Cuenta eliminada') && visto.includes('Mensaje eliminado') && ![nombre, apellido, correo, textoChat].some((d) => visto.includes(d)));
  const fotosVistas = await otra.getByRole('log').locator('img').count();
  const puedeEscribir = await otra.getByLabel('Mensaje', { exact: true }).count();
  anotar('Chat que ve la otra persona: fotos y escritura', '0 fotos y sin campo para escribir', `${fotosVistas} fotos, ${puedeEscribir} campos`, fotosVistas === 0 && puedeEscribir === 0);
  await capturar(otra, '08-chat-despues-la-otra-persona.jpg');
  for (const [caso, ruta] of [['Lista de conversaciones (API)', '/api/conversaciones'], ['Mensajes de la conversación (API)', `/api/conversaciones/${idConv}/mensajes`],
    ['Avisos de la otra persona (API)', '/api/notificaciones/historial']]) {
    const datos = JSON.stringify(await pedir(`${API}${ruta}`, testigo.token));
    const encontrados = Object.entries({ nombre, apellido, correo, 'texto del chat': textoChat }).filter(([, v]) => datos.includes(v)).map(([k]) => k);
    anotar(`${caso}: datos de la persona eliminada`, 'Ninguno', encontrados.length ? encontrados.join(', ') : 'Ninguno', encontrados.length === 0);
  }

  // 11. Correo de confirmación a la dirección original
  const correos = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${correo}"`)}`)).json();
  const asuntos = (correos.messages || []).map((m) => m.Subject.replace(/\d{6}/, '######'));
  anotar('Correo de confirmación en Mailpit', 'Llega a la dirección original', asuntos[0] || 'Ninguno', asuntos.some((a) => /elimin/i.test(a)));
} catch (error) {
  anotar('El recorrido se detuvo', 'Terminar completo', error.message.replace(/\x1b\[[0-9;]*m/g, '').slice(0, 600), false);
  for (const [p, n] of [[persona, 'persona'], [otra, 'otra'], [panel, 'panel']]) {
    await p.screenshot({ path: path.join(path.dirname(FOTO_CHAT), `h34-error-${n}.png`) }).catch(() => {});
  }
} finally {
  await navegador.close();
}
writeFileSync(path.join(SALIDA, 'resultados.json'), `${JSON.stringify({ fecha: new Date().toISOString(), casos: filas }, null, 2)}\n`);
const fallas = filas.filter((f) => !f.ok).length;
console.log(`\n${filas.length - fallas} de ${filas.length} comprobaciones correctas`);
process.exitCode = fallas ? 1 : 0;
