// Comprueba en Chrome FINDI y el ojito (sin registrar cuentas ni enviar formularios).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const [, , RAIZ, SALIDA] = process.argv;
const require = createRequire(path.join(RAIZ, 'frontend/usuario/package.json'));
const { chromium, expect } = require('@playwright/test');
const AXE = readFileSync(path.join(RAIZ, 'frontend/usuario/node_modules/axe-core/axe.min.js'), 'utf8');
const nav = await chromium.launch({ channel: 'chrome' });
let fallas = 0;
const ver = (caso, bien, detalle = '') => { if (!bien) fallas += 1; console.log(bien ? 'OK   ' : 'FALLA', '|', caso, '|', detalle); };
const abrir = async (base, ancho, tema = 'claro') => {
  const ctx = await nav.newContext({ baseURL: base, ignoreHTTPSErrors: true, viewport: { width: ancho, height: ancho < 700 ? 740 : 850 } });
  await ctx.addInitScript((t) => { localStorage.setItem('foundia-almacenamiento', 'preferencias'); localStorage.setItem('foundia-tema', t); }, tema);
  const p = await ctx.newPage();
  p.errores = [];
  p.on('pageerror', (e) => p.errores.push(e.message));
  return p;
};
const axe = async (p, selector) => {
  await p.addScriptTag({ content: AXE });
  return p.evaluate(async (s) => (await window.axe.run(document.querySelector(s), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } }))
    .violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`)), selector);
};

// FINDI en la laptop y en el modo celular HTTPS
for (const [nombre, base, ancho] of [['laptop', 'http://localhost:5173', 1280], ['celular HTTPS', 'https://192.168.18.24:5180', 375]]) {
  const p = await abrir(base, ancho);
  await p.goto('/buscar');
  await p.getByRole('button', { name: 'Abrir asistente FINDI' }).click();
  const chat = p.getByRole('dialog', { name: /FINDI/ });
  await chat.getByLabel('Escribe tu mensaje al asistente').fill('¿Cómo funciona FoundIA?');
  await chat.getByRole('button', { name: 'Enviar mensaje' }).click();
  await expect(chat.locator('.fc-fuente')).toHaveCount(1, { timeout: 20_000 });
  await p.waitForTimeout(12_000);
  ver(`FINDI (${nombre}): a los 12 s sigue abierto con la conversación`, await chat.getByText('¿Cómo funciona FoundIA?', { exact: true }).isVisible());
  await p.reload();
  await expect(chat).toBeVisible();
  ver(`FINDI (${nombre}): al recargar sigue abierto con pregunta y respuesta`,
    await chat.getByText('¿Cómo funciona FoundIA?', { exact: true }).isVisible() && await chat.locator('.fc-fuente').count() === 1);
  await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(SALIDA, `ver-findi-${ancho}.png`) });
  await p.goto('/login');
  await p.goto('/');
  ver(`FINDI (${nombre}): vuelve después de pasar por Iniciar sesión`, await chat.getByText('¿Cómo funciona FoundIA?', { exact: true }).isVisible({ timeout: 5000 }).catch(() => false));
  await chat.getByRole('button', { name: 'Terminar conversación' }).click();
  await p.waitForTimeout(500);
  const dialogo = p.getByRole('alertdialog');
  // El diálogo debe quedar por encima del chat y recibir el clic
  const encima = await dialogo.getByRole('button', { name: 'Sí, terminar' }).evaluate((b) => {
    const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return b === e || b.contains(e);
  });
  ver(`FINDI (${nombre}): la confirmación queda por encima del chat`, encima);
  await p.screenshot({ path: path.join(SALIDA, `ver-findi-fin-${ancho}.png`) });
  await dialogo.getByRole('button', { name: 'Sí, terminar' }).click();
  await expect(chat.getByText(/Conversación terminada/)).toBeVisible();
  const borrada = await p.evaluate(() => !(sessionStorage.getItem('foundia-findi') || '').includes('Cómo funciona'));
  ver(`FINDI (${nombre}): terminar la borra y empieza otra`, borrada && await chat.getByRole('group', { name: 'Accesos rápidos' }).isVisible());
  ver(`FINDI (${nombre}): sin errores en la página`, p.errores.length === 0, p.errores.join(' / '));
  await p.context().close();
}

// Accesibilidad y desborde del botón nuevo
for (const [ancho, tema] of [[320, 'claro'], [320, 'oscuro'], [1280, 'claro'], [1280, 'oscuro']]) {
  const p = await abrir('http://localhost:5173', ancho, tema);
  await p.goto('/buscar');
  await p.getByRole('button', { name: 'Abrir asistente FINDI' }).click();
  await p.getByRole('dialog', { name: /FINDI/ }).getByRole('button', { name: /reportar/i }).first().click();
  await p.waitForTimeout(1500);
  const malas = (await axe(p, '.fc-pie')).filter((v) => v.includes('fc-terminar') || v.includes('fc-nota'));
  const caja = await p.locator('.fc-terminar').boundingBox();
  ver(`«Terminar conversación» ${ancho} px ${tema}`, malas.length === 0 && caja.x >= 0 && caja.x + caja.width <= ancho && caja.height >= 24,
    malas.join('; ') || `${Math.round(caja.width)}×${Math.round(caja.height)} px, sin fallas de axe`);

  // Ojito: Iniciar sesión y Crear cuenta
  for (const [ruta, campos] of [['/login', [['Contraseña *', 'Mostrar contraseña']]],
    ['/registro', [['Contraseña *', 'Mostrar contraseña'], ['Confirmar contraseña *', 'Mostrar la confirmación']]]]) {
    await p.goto(ruta);
    for (const [etiqueta, boton] of campos) {
      const campo = p.getByLabel(etiqueta, { exact: true }); // el mismo selector que usa C2
      const ojito = p.getByRole('button', { name: boton });
      await campo.fill('Ejemplo#123');
      const antes = await campo.getAttribute('type');
      await ojito.click();
      const visto = await campo.getAttribute('type');
      const b = await ojito.boundingBox();
      const otro = campos.length > 1 && etiqueta === 'Contraseña *' ? await p.getByLabel('Confirmar contraseña *', { exact: true }).getAttribute('type') : 'password';
      if (ruta === '/registro' && etiqueta === 'Contraseña *') await p.screenshot({ path: path.join(SALIDA, `ver-registro-${ancho}-${tema}.png`), fullPage: true });
      if (ruta === '/login') await p.screenshot({ path: path.join(SALIDA, `ver-login-${ancho}-${tema}.png`) });
      await ojito.focus();
      await p.keyboard.press('Space');
      const despues = await campo.getAttribute('type');
      ver(`Ojito ${ruta} «${etiqueta}» ${ancho} px ${tema}`,
        antes === 'password' && visto === 'text' && despues === 'password' && otro === 'password' && await campo.inputValue() === 'Ejemplo#123' && b.width >= 44 && b.height >= 40 && b.x + b.width <= ancho,
        `${antes} → ${visto} → ${despues}; ${Math.round(b.width)}×${Math.round(b.height)} px`);
    }
    const v = (await axe(p, 'form')).filter((x) => x.includes('campo-password') || x.startsWith('label'));
    const desborde = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ver(`Accesibilidad ${ruta} ${ancho} px ${tema}`, v.length === 0 && desborde <= 0, v.join('; ') || `sin fallas en el campo, desborde ${Math.max(0, desborde)} px`);
  }
  ver(`Sin errores en la página ${ancho} px ${tema}`, p.errores.length === 0, p.errores.join(' / '));
  await p.context().close();
}
await nav.close();
console.log('fallas:', fallas);
process.exitCode = fallas ? 1 : 0;
