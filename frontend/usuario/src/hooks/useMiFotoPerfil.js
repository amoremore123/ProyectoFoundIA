import { useEffect, useState } from 'react';
import { getFotoPerfil } from '../services/api';

// H64: la foto propia en el avatar de la barra. Es privada, así que se descarga con la sesión y se
// muestra como blob. Sin foto (404) o si falla, quien la usa muestra las iniciales.
const EVENTO = 'foundia:foto-perfil';

/** Avisa a la barra que la foto de perfil cambió (se subió o se quitó). */
export function avisarCambioFotoPerfil() {
  window.dispatchEvent(new Event(EVENTO));
}

export function useMiFotoPerfil(token, usuarioId) {
  const [imagen, setImagen] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const alCambiar = () => setVersion((v) => v + 1);
    window.addEventListener(EVENTO, alCambiar);
    return () => window.removeEventListener(EVENTO, alCambiar);
  }, []);

  useEffect(() => {
    if (!token) { setImagen(''); return undefined; }
    let vigente = true;
    let objeto = '';
    getFotoPerfil()
      .then((blob) => {
        if (!vigente) return;
        if (blob) { objeto = URL.createObjectURL(blob); setImagen(objeto); } else setImagen('');
      })
      .catch(() => { if (vigente) setImagen(''); });
    return () => { vigente = false; if (objeto) URL.revokeObjectURL(objeto); };
  }, [token, usuarioId, version]);

  return imagen;
}
