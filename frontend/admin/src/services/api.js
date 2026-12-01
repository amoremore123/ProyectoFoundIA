import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// H15: con 401 (sesión vencida) o 403 (la cuenta dejó de ser ADMIN o fue suspendida)
// se borra la sesión y se sale del panel, para que no queden datos administrativos a la vista.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if ((status === 401 || status === 403) && localStorage.getItem('admin_token')) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_usuario');
      window.location.href = `/login?motivo=${status === 403 ? 'sin-permiso' : 'sesion-vencida'}`;
    }
    return Promise.reject(error);
  }
);

// H63: el chat vive en la API de Spring. El panel usa el mismo token (Spring y Django comparten el
// secreto JWT); con 401 se sale del panel igual que con Django.
export const CHAT_URL = import.meta.env.VITE_SPRING_URL || 'http://localhost:8081';
const chatApi = axios.create({ baseURL: CHAT_URL });
chatApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
chatApi.interceptors.response.use((r) => r, (error) => {
  if (error.response?.status === 401 && localStorage.getItem('admin_token')) {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_usuario');
    window.location.href = '/login?motivo=sesion-vencida';
  }
  return Promise.reject(error);
});

// Bandeja de la biblioteca: solo las conversaciones por reclamo (CON_BIBLIOTECA)
export const getBandejaChat = async () => {
  const { data } = await chatApi.get('/api/conversaciones');
  return (Array.isArray(data) ? data : []).filter((c) => c.tipo === 'CON_BIBLIOTECA');
};
export const getMensajesChat = async (id, despuesDe = 0) => {
  const { data } = await chatApi.get(`/api/conversaciones/${id}/mensajes`, { params: { despuesDe } });
  return data;
};
export const responderChat = async (id, texto) => {
  const { data } = await chatApi.post(`/api/conversaciones/${id}/mensajes`, { texto });
  return data;
};
export const marcarChatLeido = async (id) => { await chatApi.post(`/api/conversaciones/${id}/leida`); };

// Django responde los errores en "detail"; axios trae sus mensajes en inglés.
export function mensajeError(error, fallback = 'Ocurrió un error inesperado') {
  const data = error?.response?.data;
  const servidor = data?.detail || data?.mensaje || data?.message || (typeof data === 'string' ? data : null);
  if (servidor) return servidor;
  if (error?.response) return `${fallback} (error ${error.response.status}).`;
  if (error?.code === 'ECONNABORTED') return `${fallback}: el servidor tardó demasiado en responder.`;
  if (error?.isAxiosError || error?.message === 'Network Error') {
    return `${fallback}: no hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.`;
  }
  return error?.message || fallback;
}

// El enlace «next» de Django llega como URL absoluta y, detrás del proxy HTTPS, con http:// (Django no sabe que el visitante
// entró por https). El navegador bloquea esa petición, así que se pide solo la ruta y la consulta, con el mismo origen de la API.
export function rutaSiguiente(url) {
  if (!url) return null;
  try {
    const u = new URL(url, API_URL);
    return `${u.pathname}${u.search}`;
  } catch {
    return url;
  }
}

// Las listas de Django vienen paginadas de 10 en 10: se recorren todas las páginas.
async function obtenerTodas(ruta) {
  const todos = [];
  let siguiente = ruta;
  for (let pagina = 0; siguiente && pagina < 200; pagina += 1) {
    const { data } = await api.get(siguiente);
    if (Array.isArray(data)) return data;
    todos.push(...(data?.results || []));
    siguiente = rutaSiguiente(data?.next);
  }
  return todos;
}

export function statusDe(error) {
  return error?.response?.status;
}

export function erroresDeValidacion(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== 'object') return null;
  const salida = {};
  Object.entries(data).forEach(([campo, valor]) => {
    if (campo === 'detail' || campo === 'mensaje' || campo === 'message') return;
    salida[campo] = Array.isArray(valor) ? valor.join(' ') : String(valor);
  });
  return Object.keys(salida).length ? salida : null;
}

// Auth
export const loginAdmin = async (correo, password) => {
  const { data } = await api.post('/api/admin/auth/login/', { correo, password });
  return data;
};

// Dashboard (H29: rango opcional desde/hasta AAAA-MM-DD; H30/H31 vienen en la misma respuesta)
export const getDashboard = async ({ desde, hasta } = {}, { signal } = {}) => {
  const params = {};
  if (desde) params.desde = desde;
  if (hasta) params.hasta = hasta;
  const { data } = await api.get('/api/admin/dashboard/', { params, signal });
  return data;
};

// Listas paginadas DRF {count, results, next}: se devuelven todos los registros.
export const getUsuarios = async () => obtenerTodas('/api/admin/usuarios/');

export const patchUsuario = async (id, payload) => {
  const { data } = await api.patch(`/api/admin/usuarios/${id}/`, payload);
  return data;
};

export const getPublicaciones = async () => obtenerTodas('/api/admin/publicaciones/');
export const getPublicacion = async (id) => (await api.get(`/api/admin/publicaciones/${id}/`)).data;

export const patchPublicacion = async (id, payload) => {
  const { data } = await api.patch(`/api/admin/publicaciones/${id}/`, payload);
  return data;
};

// H28: todas las páginas del listado (DRF pagina de 10 en 10)
export const getReportes = async () => obtenerTodas('/api/admin/reportes/');

// H28: resolver o rechazar con una explicación; el actor y la fecha los pone el servidor
export const resolverReporte = async (id, { estado, resolucion }) => {
  const { data } = await api.post(`/api/admin/reportes/${id}/resolver/`, { estado, resolucion });
  return data;
};

export const patchReporte = async (id, payload) => {
  const { data } = await api.patch(`/api/admin/reportes/${id}/`, payload);
  return data;
};

// H26: todas las páginas, incluidas las desactivadas
export const getCategorias = async () => obtenerTodas('/api/admin/categorias/');

export const crearCategoria = async (payload) => {
  const { data } = await api.post('/api/admin/categorias/', payload);
  return data;
};

export const patchCategoria = async (id, payload) => {
  const { data } = await api.patch(`/api/admin/categorias/${id}/`, payload);
  return data;
};

// H37: cierre de sesión en el servidor. El token va explícito porque la sesión local ya pudo borrarse.
export const cerrarSesionServidor = async (token, { todos = false } = {}) => {
  const { data } = await axios.post(
    `${API_URL}/api/admin/auth/${todos ? 'logout-all' : 'logout'}/`,
    null,
    { headers: { Authorization: `Bearer ${token}` }, timeout: 8000 },
  );
  return data;
};

// H36: cambio de rol con confirmación y motivo; el historial lo guarda el servidor
export const cambiarRolUsuario = async (id, { rol, motivo }) => {
  const { data } = await api.patch(`/api/admin/usuarios/${id}/`, { rol, confirmar: true, motivo });
  return data;
};

export const getCambiosRol = async (id) => {
  const { data } = await api.get(`/api/admin/usuarios/${id}/cambios-rol/`);
  return Array.isArray(data) ? data : data?.results || [];
};

// H38/H59: último respaldo automático ({ ultimo: {...} | null }). Sin tipo, el de la base (como en H38).
export const getUltimoRespaldo = async (tipo) => {
  const { data } = await api.get('/api/admin/respaldos/ultimo/', tipo ? { params: { tipo } } : undefined);
  return data?.ultimo ?? null;
};

// H60: campañas de difusión con enlace de origen (solo ADMIN). No se borran: se finalizan.
export const getCampanas = async (filtros, numero) => pagina('/api/admin/campanas/', filtros, numero);

export const crearCampana = async (datos) => {
  const { data } = await api.post('/api/admin/campanas/', datos);
  return data;
};

export const editarCampana = async (id, datos) => {
  const { data } = await api.patch(`/api/admin/campanas/${id}/`, datos);
  return data;
};

export const finalizarCampana = async (id) => {
  const { data } = await api.post(`/api/admin/campanas/${id}/finalizar/`);
  return data;
};

// H71: avisos destacados con vigencia (solo ADMIN). No se borran: se retiran.
export const getAvisosDestacados = async (filtros, numero) => pagina('/api/admin/avisos-destacados/', filtros, numero);
export const crearAvisoDestacado = async (datos) => {
  const { data } = await api.post('/api/admin/avisos-destacados/', datos);
  return data;
};
export const editarAvisoDestacado = async (id, datos) => {
  const { data } = await api.patch(`/api/admin/avisos-destacados/${id}/`, datos);
  return data;
};
export const retirarAvisoDestacado = async (id) => {
  const { data } = await api.post(`/api/admin/avisos-destacados/${id}/retirar/`);
  return data;
};

// H70: versiones restaurables (base + fotos de la misma ejecución) e historial de restauraciones.
// Solo lectura: restaurar se hace con scripts/restaurar_version.sh en el servidor, nunca desde el panel.
export const getVersionesRespaldo = async (numero) => pagina('/api/admin/respaldos/versiones/', {}, numero);
export const getRestauraciones = async (numero) => pagina('/api/admin/restauraciones/', {}, numero);

// H56: reportes de mensajes del chat (solo ADMIN): descartar, advertir o suspender al autor
export const getReportesMensajes = async (filtros, numero) => pagina('/api/admin/reportes-mensajes/', filtros, numero);
export const resolverReporteMensaje = async (id, { accion, resolucion }) => {
  const { data } = await api.post(`/api/admin/reportes-mensajes/${id}/resolver/`, { accion, resolucion });
  return data;
};

// Impacto: objetos devueltos por mes y por vía (biblioteca o entre personas), solo conteos
export const getImpacto = async () => {
  const { data } = await api.get('/api/admin/metricas/impacto/');
  return data;
};

// Mapa de pérdidas: puntos agrupados por cercanía (unos 11 m), con perdidos y encontrados
export const getMapaPerdidas = async ({ tipo, desde, hasta } = {}) => {
  const params = {};
  if (tipo) params.tipo = tipo;
  if (desde) params.desde = desde;
  if (hasta) params.hasta = hasta;
  const { data } = await api.get('/api/admin/metricas/mapa/', { params });
  return data;
};

// H67: alcance de las campañas (visitas y registros por origen, sin datos personales)
export const getAlcanceCampanas = async ({ desde, hasta } = {}) => {
  const params = {};
  if (desde) params.desde = desde;
  if (hasta) params.hasta = hasta;
  const { data } = await api.get('/api/admin/campanas/alcance/', { params });
  return data;
};
export const getAlcanceCampana = async (id, { desde, hasta } = {}) => {
  const params = {};
  if (desde) params.desde = desde;
  if (hasta) params.hasta = hasta;
  const { data } = await api.get(`/api/admin/campanas/${id}/alcance/`, { params });
  return data;
};

// H66: promociones en redes (preparar el texto y registrar lo publicado)
export const getSugerenciaPromocion = async (campana, red) => {
  const { data } = await api.get('/api/admin/promociones/sugerencia/', { params: { campana, red } });
  return data;
};
export const getPromociones = async (filtros, numero) => pagina('/api/admin/promociones/', filtros, numero);
export const registrarPromocion = async (datos) => {
  const { data } = await api.post('/api/admin/promociones/', datos);
  return data;
};

// H69: avisos masivos con vista previa, código de confirmación y registro
export const vistaPreviaEnvioMasivo = async (datos) => {
  const { data } = await api.post('/api/admin/envios-masivos/vista-previa/', datos);
  return data;
};
export const enviarEnvioMasivo = async (datos) => {
  const { data } = await api.post('/api/admin/envios-masivos/', datos);
  return data;
};
export const getEnviosMasivos = async (numero) => pagina('/api/admin/envios-masivos/', {}, numero);
export const getDestinatariosEnvio = async (id, numero) => pagina(`/api/admin/envios-masivos/${id}/destinatarios/`, {}, numero);

// H59: historial de respaldos, filtrable por tipo (BASE o FOTOS)
export const getRespaldos = async (filtros, numero) => pagina('/api/admin/respaldos/', filtros, numero);

// Archivos (PDF/Excel): se piden con el token y se devuelven como Blob.
// Si el servidor responde un error, el cuerpo JSON llega como Blob: se convierte para leer "detail".
async function pedirArchivo(ruta, params) {
  try {
    const respuesta = await api.get(ruta, { params, responseType: 'blob' });
    return respuesta.data;
  } catch (e) {
    const cuerpo = e?.response?.data;
    if (cuerpo instanceof Blob && typeof cuerpo.text === 'function') {
      try { e.response.data = JSON.parse(await cuerpo.text()); } catch { /* no era JSON */ }
    }
    throw e;
  }
}

export function guardarArchivo(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function abrirArchivo(blob) {
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

// H32: mismo nombre que pone el servidor (el panel no puede leer Content-Disposition por CORS)
export function nombreExportacion({ desde, hasta } = {}, formato, hoy = new Date()) {
  let rango;
  if (desde && hasta) rango = `${desde}_${hasta}`;
  else if (desde) rango = `desde-${desde}`;
  else if (hasta) rango = `hasta-${hasta}`;
  else rango = `completo-${hoy.toISOString().slice(0, 10)}`;
  return `foundia-reporte_${rango}.${formato}`;
}

export const exportarReporte = async ({ desde, hasta } = {}, formato) => {
  const params = {};
  if (desde) params.desde = desde;
  if (hasta) params.hasta = hasta;
  return pedirArchivo(`/api/admin/dashboard/exportar.${formato}`, params);
};

// Lista paginada de DRF con filtros: devuelve { count, results, next, previous }
async function pagina(ruta, filtros = {}, numero = 1) {
  const params = { page: numero };
  Object.entries(filtros).forEach(([k, v]) => { if (v !== '' && v != null) params[k] = v; });
  const { data } = await api.get(ruta, { params });
  if (Array.isArray(data)) return { count: data.length, results: data, next: null, previous: null };
  return { count: data?.count ?? 0, results: data?.results || [], next: data?.next || null, previous: data?.previous || null };
}

// H41: custodia (BIBLIOTECA y ADMIN)
export const getCustodias = async (filtros, numero) => pagina('/api/admin/custodias/', filtros, numero);

export const registrarCustodia = async ({ objetoId, observaciones }) => {
  const { data } = await api.post('/api/admin/custodias/', { objetoId: Number(objetoId), observaciones });
  return data;
};

export const getEtiquetaCustodia = async (id) => pedirArchivo(`/api/admin/custodias/${id}/etiqueta/`);
export const getConstanciaCustodia = async (id) => pedirArchivo(`/api/admin/custodias/${id}/constancia/`);

// H54: custodias que superaron el plazo, disposición con confirmación y acta
export const getCustodiasVencidas = async () => {
  const { data } = await api.get('/api/admin/custodias/vencidas/');
  return data;
};

export const disponerCustodia = async (id, { destino, motivo }) => {
  const { data } = await api.post(`/api/admin/custodias/${id}/disponer/`, { destino, motivo, confirmar: true });
  return data;
};

export const getActaDisposicion = async (id) => pedirArchivo(`/api/admin/custodias/${id}/acta/`);

export const verificarQrCustodia = async (token) => {
  const { data } = await api.get('/api/admin/custodias/verificar/', { params: { token } });
  return data;
};

// H43: bandeja de reclamos de custodia y QR de retiro
export const getReclamosCustodia = async (filtros, numero) => pagina('/api/admin/reclamos/', filtros, numero);

export const resolverReclamo = async (id, { decision, motivo }) => {
  const { data } = await api.post(`/api/admin/reclamos/${id}/resolver/`, { decision, motivo });
  return data;
};

export const getQrRetiro = async (id) => pedirArchivo(`/api/admin/reclamos/${id}/qr-retiro/`);

export const verificarQrRetiro = async (token) => {
  const { data } = await api.get('/api/admin/reclamos/verificar-qr/', { params: { token } });
  return data;
};

export const registrarRetiro = async (token, etiqueta) => {
  const { data } = await api.post('/api/admin/reclamos/retirar/', { token, etiqueta });
  return data;
};

export default api;

// H62: foto privada de un mensaje del chat, con el token del panel.
export const getFotoChat = async (url) => {
  const { data } = await chatApi.get(url, { responseType: 'blob' });
  return data;
};

// H70: pedir la restauración de una versión (doble confirmación) y seguir su avance.
export const solicitarRestauracion = async (version, { confirmacionVersion, confirmacionTexto }) => {
  const { data } = await api.post(`/api/admin/respaldos/versiones/${encodeURIComponent(version)}/restaurar/`, { confirmacionVersion, confirmacionTexto });
  return data;
};
export const getRestauracion = async (id) => {
  const { data } = await api.get(`/api/admin/restauraciones/${id}/`);
  return data;
};

// H34: solicitudes de eliminación de cuenta (solo ADMIN)
export const getSolicitudesEliminacion = async (filtros, numero) => pagina('/api/admin/solicitudes-eliminacion/', filtros, numero);
export const getEliminacion = async (id) => {
  const { data } = await api.get(`/api/admin/solicitudes-eliminacion/${id}/`);
  return data;
};
export const atenderEliminacion = async (id, confirmacion) => {
  const { data } = await api.post(`/api/admin/solicitudes-eliminacion/${id}/atender/`, { confirmacion });
  return data;
};
export const rechazarEliminacion = async (id, motivo) => {
  const { data } = await api.post(`/api/admin/solicitudes-eliminacion/${id}/rechazar/`, { motivo });
  return data;
};
export const reaplicarEliminaciones = async () => {
  const { data } = await api.post('/api/admin/solicitudes-eliminacion/reaplicar/');
  return data;
};
