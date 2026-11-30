// Prueba de carga de la API de Spring con k6 (https://k6.io).
//
// Cada usuario virtual inicia sesión una vez y luego repite lo que hace la app Android: Inicio, búsqueda, detalle de un
// objeto, perfil y avisos, con una pausa de 1 a 3 segundos entre acciones (como una persona).
//
// Solo LECTURA (más el inicio de sesión): no crea ni borra nada. Aun así, córrela contra una base de pruebas, nunca contra
// la base de la presentación.
//
// Uso (PowerShell o Git Bash), desde la raíz del repositorio:
//   k6 run -e BASE=http://127.0.0.1:18900 -e CLAVE=<contraseña de las cuentas del seed> -e VUS=50 scripts/prueba-carga-k6.js
//
// Variables: BASE (URL de la API), CLAVE (contraseña del seed), VUS (usuarios simultáneos), SUBIDA (segundos para llegar a VUS,
// por defecto 10) y MANTENER (segundos sosteniendo VUS, por defecto 35).
import http from 'k6/http';
import { check, group, sleep } from 'k6';

const BASE = __ENV.BASE || 'http://127.0.0.1:18900';
const CLAVE = __ENV.CLAVE;
const VUS = parseInt(__ENV.VUS || '10', 10);
const SUBIDA = parseInt(__ENV.SUBIDA || '10', 10);
const MANTENER = parseInt(__ENV.MANTENER || '35', 10);
const CUENTAS = ['ana@foundia.dev', 'luis@foundia.dev', 'carla@foundia.dev'];
const TERMINOS = ['mochila', 'celular', 'llaves', 'laptop', 'documento', 'casaca'];

export const options = {
  scenarios: {
    carga: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: `${SUBIDA}s`, target: VUS },
        { duration: `${MANTENER}s`, target: VUS },
      ],
      gracefulRampDown: '5s',
    },
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'max'],
  // Los umbrales marcan qué se considera «aguanta»: menos de 1 % de errores y el 95 % de las respuestas en menos de 1 s.
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000'],
    'http_req_duration{name:login}': ['p(95)<2000'],
    'http_req_duration{name:categorias}': ['p(95)<1000'],
    'http_req_duration{name:listar}': ['p(95)<1000'],
    'http_req_duration{name:buscar}': ['p(95)<1000'],
    'http_req_duration{name:detalle}': ['p(95)<1000'],
    'http_req_duration{name:perfil}': ['p(95)<1000'],
    'http_req_duration{name:avisos}': ['p(95)<1000'],
  },
};

let token = null;

function entrar() {
  const cuenta = CUENTAS[(__VU - 1) % CUENTAS.length];
  const r = http.post(`${BASE}/api/auth/login`, JSON.stringify({ correo: cuenta, password: CLAVE }), {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'login' },
  });
  const ok = check(r, { 'login 200': (x) => x.status === 200 });
  token = ok ? r.json('token') : null;
}

function pedir(ruta, nombre) {
  const r = http.get(`${BASE}${ruta}`, { headers: { Authorization: `Bearer ${token}` }, tags: { name: nombre } });
  check(r, { [`${nombre} 200`]: (x) => x.status === 200 });
  return r;
}

export default function () {
  if (!CLAVE) throw new Error('Falta -e CLAVE=<contraseña de las cuentas del seed>');
  if (!token) {
    entrar();
    if (!token) { sleep(2); return; }
  }
  group('inicio', () => {
    pedir('/api/categorias', 'categorias');
    pedir('/api/objetos', 'listar');
  });
  sleep(1 + Math.random() * 2);
  group('buscar', () => {
    pedir(`/api/objetos/buscar?q=${TERMINOS[Math.floor(Math.random() * TERMINOS.length)]}`, 'buscar');
  });
  sleep(1 + Math.random() * 2);
  group('detalle', () => {
    pedir(`/api/objetos/${1 + Math.floor(Math.random() * 600)}`, 'detalle');
  });
  sleep(1 + Math.random() * 2);
  group('cuenta', () => {
    pedir('/api/perfil', 'perfil');
    pedir('/api/notificaciones', 'avisos');
  });
  sleep(1 + Math.random() * 2);
}
