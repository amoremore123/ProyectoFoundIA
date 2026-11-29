// Revisión de pantallas del Sprint 4 a 320, 375 y 1280 px contra el QA (foundia-qa):
// captura, desborde horizontal, contraste (axe-core, WCAG AA 4,5:1 y 3:1), otras reglas de axe y recorrido con Tab.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [, , RAIZ, CONV] = process.argv;
const require = createRequire(path.join(RAIZ, 'frontend/usuario/package.json'));
const { chromium } = require('@playwright/test');
const AXE = readFileSync(path.join(RAIZ, 'frontend/usuario/node_modules/axe-core/axe.min.js'), 'utf8');
const SALIDA = path.join(RAIZ, 'docs/pruebas/sprint4-yajaira');
mkdirSync(SALIDA, { recursive: true });

const CLAVE = 'Admin123!'; // cuentas de desarrollo de database/seed.sql
const WEB = 'http://localhost:5173';
const PANEL = 'http://localhost:5174';
const ANCHOS = [320, 375, 1280];

async function sesionWeb() {
  const r = await fetch('http://localhost:8081/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: 'ana@foundia.dev', password: CLAVE }) });
  return r.json();
}
async function sesionPanel() {
  const r = await fetch('http://localhost:8000/api/admin/auth/login/', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ correo: 'admin@foundia.dev', password: CLAVE }) });
  return r.json();
}

const PANTALLAS = [
  { capa: 'web', id: 'web-conversaciones', nombre: 'Conversaciones', ruta: '/mensajes' },
  { capa: 'web', id: 'web-conversacion-foto', nombre: 'Conversación (con foto)', ruta: `/mensajes/${CONV}` },
  { capa: 'web', id: 'web-perfil-foto', nombre: 'Perfil (foto)', ruta: '/perfil' },
  { capa: 'web', id: 'web-notificaciones-canal', nombre: 'Notificaciones (canal por tipo)', ruta: '/notificaciones' },
  { capa: 'web', id: 'web-inicio-avisos', nombre: 'Inicio (avisos destacados)', ruta: '/' },
  { capa: 'panel', id: 'panel-respaldos', nombre: 'Respaldos (botón de restaurar)', ruta: '/respaldos' },
  { capa: 'panel', id: 'panel-campanas-alcance', nombre: 'Campañas y Alcance', ruta: '/campanas' },
  { capa: 'panel', id: 'panel-avisos-destacados', nombre: 'Avisos destacados', ruta: '/avisos' },
  { capa: 'panel', id: 'panel-avisos-masivos', nombre: 'Avisos masivos', ruta: '/envios-masivos' },
  { capa: 'panel', id: 'panel-reportes-chat', nombre: 'Reportes del chat', ruta: '/reportes-chat' },
  { capa: 'panel', id: 'panel-mensajes-reclamos', nombre: 'Mensajes de reclamos', ruta: '/mensajes' },
  { capa: 'panel', id: 'panel-eliminaciones', nombre: 'Eliminaciones de cuenta', ruta: '/eliminaciones' },
];

async function recorrerConTab(page, veces = 30) {
  const sinFoco = new Set();
  const vistos = [];
  for (let i = 0; i < veces; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const visible = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none');
      const nombre = (el.getAttribute('aria-label') || el.innerText || el.value || el.placeholder || el.tagName).trim().slice(0, 40);
      return { nombre: `${el.tagName.toLowerCase()} «${nombre}»`, visible };
    });
    if (!info) continue;
    vistos.push(info.nombre);
    if (!info.visible) sinFoco.add(info.nombre);
  }
  return { alcanzados: new Set(vistos).size, sinFoco: [...sinFoco] };
}

const navegador = await chromium.launch({ channel: 'chrome' });
const web = await sesionWeb();
const panel = await sesionPanel();
const filas = [];

for (const p of PANTALLAS) {
  for (const ancho of ANCHOS) {
    const contexto = await navegador.newContext({ viewport: { width: ancho, height: ancho < 1000 ? 740 : 800 }, locale: 'es-PE', timezoneId: 'America/Lima' });
    const base = p.capa === 'web' ? WEB : PANEL;
    await contexto.addInitScript(([capa, w, a]) => {
      if (capa === 'web') { localStorage.setItem('token', w.token); localStorage.setItem('usuario', JSON.stringify(w.usuario)); }
      else { localStorage.setItem('admin_token', a.token); localStorage.setItem('admin_usuario', JSON.stringify(a.usuario)); }
    }, [p.capa, web, panel]);
    const page = await contexto.newPage();
    await page.goto(base + p.ruta, { waitUntil: 'networkidle' });
    const esencial = page.getByRole('button', { name: 'Solo lo esencial' });
    if (await esencial.isVisible().catch(() => false)) await esencial.click();
    await page.waitForTimeout(800);
    const archivo = `${p.id}-${ancho}.jpg`;
    await page.screenshot({ path: path.join(SALIDA, archivo), fullPage: true, type: 'jpeg', quality: 60 });
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await page.addScriptTag({ content: AXE });
    const axe = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } });
      return r.violations.map((v) => ({ id: v.id, nodos: v.nodes.length, ejemplo: v.nodes[0]?.target?.join(' ') }));
    });
    await page.mouse.click(1, 1);
    const tab = await recorrerConTab(page);
    const contraste = axe.find((v) => v.id === 'color-contrast');
    filas.push({ pantalla: p.nombre, capa: p.capa, ancho, archivo, desborde, contraste: contraste ? contraste.nodos : 0,
      contrasteEjemplo: contraste?.ejemplo || '', otras: axe.filter((v) => v.id !== 'color-contrast'), tab });
    console.log(p.id, ancho, 'desborde', desborde, 'contraste', contraste ? contraste.nodos : 0,
      'otras', axe.filter((v) => v.id !== 'color-contrast').map((v) => `${v.id}(${v.nodos})`).join(','),
      'tab', tab.alcanzados, 'sinFoco', tab.sinFoco.length);
    await contexto.close();
  }
}
await navegador.close();
writeFileSync(path.join(SALIDA, 'resultados.json'), JSON.stringify(filas, null, 2));
