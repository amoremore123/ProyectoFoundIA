// Conversación con FINDI guardada en la pestaña (sessionStorage): sigue ahí al recargar, al pasar por
// Iniciar sesión o si el celular vuelve a cargar la página. Se borra al terminar la conversación, al
// cerrar sesión o al cerrar la pestaña.
// - Es de una sola cuenta: si entra otra persona (o se cierra la sesión), no se muestra.
//   Lo conversado sin sesión sí continúa al iniciarla.
// - Las fotos no se guardan: en su lugar queda «Foto adjunta».
export const CLAVE_FINDI = 'foundia-findi';
export const MAX_MENSAJES = 40;

export const duenoDe = (usuario) => usuario?.id ?? usuario?.correo ?? null;

// Lo conversado sin sesión (null) puede seguir con cualquier cuenta; lo de una cuenta, solo con esa
export const perteneceA = (duenoGuardado, dueno) => duenoGuardado === null || duenoGuardado === dueno;

export function borrarConversacion() {
  try { sessionStorage.removeItem(CLAVE_FINDI); } catch { /* sin sessionStorage no hay nada que borrar */ }
}

export function leerConversacion(dueno) {
  try {
    const datos = JSON.parse(sessionStorage.getItem(CLAVE_FINDI));
    if (!datos) return null;
    if (!Array.isArray(datos.mensajes) || !perteneceA(datos.dueno ?? null, dueno)) {
      borrarConversacion();
      return null;
    }
    return { mensajes: datos.mensajes, abierto: datos.abierto === true };
  } catch {
    borrarConversacion(); // dato dañado
    return null;
  }
}

// Los archivos no se pueden guardar como texto: se quitan las fotos y las acciones que llevan una
function sinArchivos({ foto, ...mensaje }) {
  return {
    ...mensaje,
    ...(mensaje.acciones && { acciones: mensaje.acciones.filter((a) => !a.state?.fotoAdjunta) }),
    ...(foto !== undefined && { fotoNoGuardada: true }),
  };
}

// Se guarda todo junto para que los mensajes nunca queden a nombre de otra cuenta
export function guardarConversacion({ mensajes, dueno, abierto }) {
  const conversados = mensajes.length > 1 ? mensajes.slice(-MAX_MENSAJES).map(sinArchivos) : [];
  if (!conversados.length && !abierto) {
    borrarConversacion();
    return;
  }
  try {
    sessionStorage.setItem(CLAVE_FINDI, JSON.stringify({ dueno, abierto, mensajes: conversados }));
  } catch {
    // Sin sessionStorage o sin espacio, la conversación solo dura hasta recargar
  }
}

// Si la página se recargó antes de la respuesta, se ofrece repetir la pregunta en vez de dejarla sin contestar
export function mensajesRecuperados(guardada) {
  const mensajes = guardada?.mensajes;
  if (!mensajes?.length) return null;
  const ultimo = [...mensajes].reverse().find((m) => !m.aviso);
  if (ultimo?.de !== 'usuario') return mensajes;
  const id = Math.max(0, ...mensajes.map((m) => Number(m.id) || 0)) + 1;
  return [...mensajes, {
    id,
    de: 'bot',
    texto: ultimo.fotoNoGuardada
      ? 'La página se recargó antes de que pudiera responder. Vuelve a elegir la foto para buscar.'
      : 'La página se recargó antes de que pudiera responder.',
    ...(!ultimo.fotoNoGuardada && { reintentar: ultimo.texto }),
  }];
}
