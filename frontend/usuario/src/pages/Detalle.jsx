import ImagenObjeto from '../components/ImagenObjeto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import ChipTipo from '../components/ChipTipo';
import CompartirPublicacion from '../components/CompartirPublicacion';
import ReportarPublicacion from '../components/ReportarPublicacion';
import ConfirmarDialogo from '../components/ConfirmarDialogo';
import Icono from '../components/Icono';
import Cargando from '../components/Cargando';
import MensajeError from '../components/MensajeError';
import EstadoReclamoCustodia from '../components/EstadoReclamoCustodia';
import { CompararFotosIa, ParecidoFoto } from '../components/ComparacionFotos';
import { getCoincidencias, getMiReclamoCustodia, getObjeto, iniciarContacto, iniciarConversacion, marcarDevuelto, mensajeError, reclamarObjeto, statusDe } from '../services/api';
import { useAuth } from '../context/AuthContext';

function fechaLarga(valor) {
  if (!valor) return '—';
  const soloFecha = String(valor).split('T')[0];
  const [anio, mes, dia] = soloFecha.split('-');
  if (!anio || !mes || !dia) return soloFecha;
  return `${dia}/${mes}/${anio}`;
}

// Estados en los que la API ofrece coincidencias (GET /api/objetos/{id}/coincidencias)
const ESTADOS_CON_COINCIDENCIAS = ['ACTIVO', 'RECUPERADO'];

export default function Detalle() {
  const { id } = useParams();
  const sesion = useAuth() || {};
  const { user, token } = sesion;
  const [indiceFoto, setIndiceFoto] = useState(0);
  const [objeto, setObjeto] = useState(null);
  const [coincidencias, setCoincidencias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [cargandoCoincidencias, setCargandoCoincidencias] = useState(true);
  const [error, setError] = useState('');
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [errorCoincidencias, setErrorCoincidencias] = useState('');
  const [reintentosCoincidencias, setReintentosCoincidencias] = useState(0);
  const [contactos, setContactos] = useState({});
  const [erroresContacto, setErroresContacto] = useState({});
  const [contactandoId, setContactandoId] = useState(null);
  const [reclamo, setReclamo] = useState('');
  const [respuestaCustodia, setRespuestaCustodia] = useState('');
  // H42/H44: estado de mi reclamo en custodia (null mientras no se sabe o no aplica)
  const [estadoCustodia, setEstadoCustodia] = useState(null);
  // H63: id de mi reclamo, para escribir a la biblioteca desde el estado del reclamo
  const [reclamoCustodiaId, setReclamoCustodiaId] = useState(null);
  const [reclamoError, setReclamoError] = useState('');
  const [reclamando, setReclamando] = useState(false);
  const [confirmarReclamo, setConfirmarReclamo] = useState(false);
  // H47: FINDI puede abrir esta pantalla con el reclamo listo para confirmar (no lo envía)
  const location = useLocation();
  const navigate = useNavigate();
  const [abriendoChat, setAbriendoChat] = useState(null);
  // Coincidencias por imagen: resultado de la IA por objeto candidato
  // Quien encontró el objeto puede cerrar la publicación al devolverlo
  const [confirmarDevuelto, setConfirmarDevuelto] = useState(false);
  const [devolviendo, setDevolviendo] = useState(false);
  const [errorDevuelto, setErrorDevuelto] = useState('');
  const [parecidoFotos, setParecidoFotos] = useState({});
  const reclamoDesdeFindi = useRef(Boolean(location.state?.abrirReclamo));

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    setNoEncontrado(false);
    try {
      const data = await getObjeto(id);
      setObjeto(data);
    } catch (e) {
      if (statusDe(e) === 404) {
        setNoEncontrado(true);
      } else {
        setError(mensajeError(e, 'No se pudo cargar el objeto'));
      }
    } finally {
      setCargando(false);
    }
  }, [id]);

  // H55: con la solicitud de contacto enviada se puede conversar con quien encontró el objeto
  const conversar = async (coincidencia) => {
    const contactoId = contactos[coincidencia.objetoId]?.id;
    if (!contactoId) return;
    setAbriendoChat(coincidencia.objetoId);
    setErroresContacto((e) => ({ ...e, [coincidencia.objetoId]: '' }));
    try {
      const conversacion = await iniciarConversacion({ contactoId });
      navigate(`/mensajes/${conversacion.id}`);
    } catch (errorChat) {
      setErroresContacto((e) => ({ ...e, [coincidencia.objetoId]: mensajeError(errorChat, 'No se pudo abrir la conversación') }));
      setAbriendoChat(null);
    }
  };

  // H18: el error se muestra en la tarjeta de esa coincidencia y el botón queda para reintentar.
  const contactar = async (coincidencia) => {
    setErroresContacto((e) => ({ ...e, [coincidencia.objetoId]: '' }));
    setContactandoId(coincidencia.objetoId);
    try {
      const respuesta = await iniciarContacto(objeto.id, coincidencia.objetoId);
      setContactos((anteriores) => ({
        ...anteriores,
        [coincidencia.objetoId]: { estado: respuesta.repetido ? 'repetido' : 'enviado', id: respuesta.id },
      }));
    } catch (errorContacto) {
      setErroresContacto((e) => ({
        ...e,
        [coincidencia.objetoId]: mensajeError(errorContacto, 'No se pudo enviar la solicitud de contacto'),
      }));
    } finally {
      setContactandoId(null);
    }
  };

  // H20: el reclamo avisa a otra persona, por eso se confirma antes de enviarlo.
  const reclamar = async () => {
    setReclamoError('');
    setReclamando(true);
    try {
      const respuesta = objeto.estado === 'EN_CUSTODIA'
        ? await reclamarObjeto(objeto.id, respuestaCustodia.trim())
        : await reclamarObjeto(objeto.id);
      setReclamo(respuesta.repetido ? 'repetido' : 'enviado');
      if (objeto.estado === 'EN_CUSTODIA') { setEstadoCustodia(respuesta.estado || 'PENDIENTE'); setReclamoCustodiaId(respuesta.id || null); }
    } catch (errorReclamo) {
      setReclamoError(mensajeError(errorReclamo, 'No se pudo enviar el reclamo'));
    } finally {
      setReclamando(false);
      setConfirmarReclamo(false);
    }
  };

  useEffect(() => {
    setIndiceFoto(0);
    setRespuestaCustodia('');
    cargar();
  }, [cargar]);

  // La API solo calcula coincidencias de objetos activos o recuperados: para uno en custodia
  // respondería 404 y se vería como un error, así que ni se piden
  const estadoObjeto = objeto?.estado;
  const conCoincidencias = ESTADOS_CON_COINCIDENCIAS.includes(estadoObjeto);

  useEffect(() => {
    if (!conCoincidencias) {
      setCoincidencias([]);
      setErrorCoincidencias('');
      setCargandoCoincidencias(false);
      return undefined;
    }
    let vivo = true;
    setCargandoCoincidencias(true);
    setErrorCoincidencias('');
    (async () => {
      try {
        const data = await getCoincidencias(id);
        if (vivo) setCoincidencias(Array.isArray(data) ? data : data?.results || []);
      } catch (e) {
        // Un fallo no es lo mismo que "no hay coincidencias"
        if (vivo) {
          setCoincidencias([]);
          setErrorCoincidencias(mensajeError(e, 'No se pudieron cargar las coincidencias'));
        }
      } finally {
        if (vivo) setCargandoCoincidencias(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, [id, reintentosCoincidencias, conCoincidencias]);

  // H42/H44: en objetos de la biblioteca se consulta si ya reclamé y cómo va (con el QR si fue aceptado)
  useEffect(() => {
    setEstadoCustodia(null);
    const ajeno = user && objeto && String(user.id) !== String(objeto.publicadoPor?.id);
    if (!token || !ajeno || objeto.tipo !== 'ENCONTRADO' || !['EN_CUSTODIA', 'RECUPERADO'].includes(objeto.estado)) return undefined;
    let vivo = true;
    getMiReclamoCustodia(objeto.id)
      .then((r) => { if (vivo) { setEstadoCustodia(r?.estado || null); setReclamoCustodiaId(r?.id || null); } })
      .catch(() => { if (vivo) setEstadoCustodia(null); });
    return () => { vivo = false; };
  }, [objeto, token, user]);

  // H47: si se llegó desde FINDI, se abre el diálogo de confirmación del reclamo (solo si se puede reclamar)
  useEffect(() => {
    if (!reclamoDesdeFindi.current || !objeto) return;
    reclamoDesdeFindi.current = false;
    const usuario = sesion.user;
    const ajeno = usuario && String(usuario.id) !== String(objeto.publicadoPor?.id);
    if (sesion.token && ajeno && objeto.tipo === 'ENCONTRADO' && objeto.estado === 'ACTIVO') setConfirmarReclamo(true);
  }, [objeto, sesion.token, sesion.user]);

  if (cargando) return <Cargando />;

  if (noEncontrado) {
    return (
      <div className="pagina">
        <div className="estado-vacio">
          <span className="estado-vacio-icono" aria-hidden="true">
            <Icono nombre="buscar" tamano={28} />
          </span>
          <p>Objeto no encontrado</p>
        </div>
      </div>
    );
  }

  if (error || !objeto) {
    return (
      <div className="pagina">
        <MensajeError mensaje={error || 'No se pudo cargar el objeto'} onReintentar={cargar} />
      </div>
    );
  }

  const autor = objeto.publicadoPor
    ? `${objeto.publicadoPor.nombre} ${objeto.publicadoPor.apellido || ''}`.trim()
    : '—';
  const puedeContactar = Boolean(token && user && objeto.tipo === 'PERDIDO'
    && String(user.id) === String(objeto.publicadoPor?.id));
  const esMia = Boolean(token && user && String(user.id) === String(objeto.publicadoPor?.id));
  const puedeCompararFotos = esMia && objeto.estado === 'ACTIVO' && (objeto.fotos?.length || 0) > 0;
  const puedeMarcarDevuelto = esMia && objeto.tipo === 'ENCONTRADO' && objeto.estado === 'ACTIVO';
  const marcarComoDevuelto = async () => {
    setDevolviendo(true);
    setErrorDevuelto('');
    try {
      setObjeto(await marcarDevuelto(objeto.id));
      setConfirmarDevuelto(false);
    } catch (e) {
      setErrorDevuelto(mensajeError(e, 'No se pudo marcar como devuelto'));
      setConfirmarDevuelto(false);
    } finally {
      setDevolviendo(false);
    }
  };
  const esReclamable = objeto.tipo === 'ENCONTRADO' && ['ACTIVO', 'EN_CUSTODIA'].includes(objeto.estado);
  const puedeReclamar = Boolean(token && user && esReclamable && String(user.id) !== String(objeto.publicadoPor?.id));
  const reclamoSinSesion = esReclamable && !token;

  return (
    <div className="pagina">
      <div className="tarjeta detalle-card">
        <div className="detalle-media">
          <div className="detalle-foto-principal"><ImagenObjeto objeto={objeto} indice={indiceFoto} /></div>
          {objeto.fotos?.length > 1 && <div className="galeria-controles" aria-label="Fotos del objeto">
            {objeto.fotos.map((_, indice) => <button key={indice} type="button" aria-label={`Ver foto ${indice + 1}`} aria-pressed={indiceFoto === indice} onClick={() => setIndiceFoto(indice)}><ImagenObjeto objeto={objeto} indice={indice} /></button>)}
            <span aria-live="polite">Foto {indiceFoto + 1} de {objeto.fotos.length}</span>
          </div>}
        </div>

        <div className="detalle-cuerpo">
          <ChipTipo tipo={objeto.tipo} />
          {objeto.estado === 'EN_CUSTODIA' && <span className="chip-estado estado-activo">En custodia</span>}
          {objeto.estado === 'RECUPERADO' && <span className="chip-estado estado-recuperado">Devuelto · caso cerrado</span>}
          {objeto.estado === 'ACTIVO' && (
            <span className="chip-estado estado-activo">{objeto.tipo === 'ENCONTRADO' ? 'Buscando a su dueño' : 'Su dueño lo busca'}</span>
          )}
          <h1 className="detalle-titulo">{objeto.nombre}</h1>
          {/* Número para entregarlo en la biblioteca: Custodia del panel lo pide como «#12» */}
          <p className="nota-suave detalle-numero">Publicación #{objeto.id}</p>
          <p className="detalle-descripcion">{objeto.descripcion || 'Sin descripción.'}</p>

          <div className="datos-grid">
            <div className="dato">
              <span className="dato-label"><Icono nombre="ubicacion" tamano={14} /> Ubicación</span>
              <span className="dato-valor">{objeto.ubicacion || '—'}</span>
            </div>
            <div className="dato">
              <span className="dato-label"><Icono nombre="calendario" tamano={14} /> Fecha</span>
              <span className="dato-valor">{fechaLarga(objeto.fechaObjeto)}</span>
            </div>
            <div className="dato">
              <span className="dato-label"><Icono nombre="etiqueta" tamano={14} /> Categoría</span>
              <span className="dato-valor">{objeto.categoria?.nombre || '—'}</span>
            </div>
            <div className="dato">
              <span className="dato-label"><Icono nombre="usuario" tamano={14} /> Publicado por</span>
              <span className="dato-valor">{autor}</span>
            </div>
          </div>

          {estadoCustodia && estadoCustodia !== 'SIN_RECLAMO' && (
            <EstadoReclamoCustodia estado={estadoCustodia} objetoId={objeto.id} nombre={objeto.nombre} reclamoId={reclamoCustodiaId} />
          )}

          {puedeReclamar && !(estadoCustodia && estadoCustodia !== 'SIN_RECLAMO') && (reclamo ? (
            <p role="status" className="aviso-accion aviso-ok">
              {objeto.estado === 'EN_CUSTODIA'
                ? 'Tu reclamo está en la bandeja de la biblioteca.'
                : reclamo === 'repetido'
                ? 'Ya habías enviado este reclamo. Para conversar, publica tu objeto como perdido y usa «Contactar» en la coincidencia.'
                : 'Reclamo enviado. Quien lo publicó fue avisado. Para conversar, publica tu objeto como perdido y usa «Contactar» en la coincidencia.'}
            </p>
          ) : (
            <div className="reclamo-objeto">
              <p className="nota-suave">
                {objeto.estado === 'EN_CUSTODIA'
                  ? 'La biblioteca revisará una respuesta de verificación antes de la entrega.'
                  : '¿Es tuyo? Al reclamarlo, avisamos a quien lo encontró; tu correo no se comparte. Para conversar con esa persona, publica tu objeto como perdido y usa «Contactar» en la coincidencia.'}
              </p>
              {objeto.estado === 'EN_CUSTODIA' && <label className="campo">
                <span>¿Qué detalle del objeto solo tú podrías reconocer?</span>
                <textarea className="input" rows={3} maxLength={500} value={respuestaCustodia}
                  onChange={(e) => setRespuestaCustodia(e.target.value)} disabled={reclamando} />
              </label>}
              {reclamoError && <MensajeError mensaje={reclamoError} />}
              <button
                type="button"
                className="btn btn-secundario btn-bloque"
                disabled={reclamando || (objeto.estado === 'EN_CUSTODIA' && respuestaCustodia.trim().length < 3)}
                onClick={() => { setReclamoError(''); setConfirmarReclamo(true); }}
              >
                Reclamar este objeto
              </button>
            </div>
          ))}

          {objeto.estado === 'RECUPERADO' && objeto.tipo === 'ENCONTRADO' && (
            <p role="status" className="aviso-accion aviso-ok">Este objeto ya volvió a su dueño. El caso está cerrado.</p>
          )}

          {puedeMarcarDevuelto && (
            <div className="reclamo-objeto">
              <p className="nota-suave">¿Ya se lo entregaste a su dueño? Ciérralo para que nadie más lo reclame.</p>
              {errorDevuelto && <MensajeError mensaje={errorDevuelto} />}
              <button type="button" className="btn btn-secundario btn-bloque" onClick={() => setConfirmarDevuelto(true)} disabled={devolviendo}>
                Ya lo devolví
              </button>
            </div>
          )}

          {reclamoSinSesion && (
            <p className="nota-suave">
              ¿Es tuyo? <Link to="/login">Inicia sesión para reclamar este objeto</Link> y avisaremos a quien lo encontró.
            </p>
          )}

          {/* H39: compartir la URL pública */}
          <CompartirPublicacion objeto={objeto} />

          {/* H27: reportar contenido inapropiado */}
          <ReportarPublicacion
            key={objeto.id}
            objetoId={objeto.id}
            conSesion={Boolean(token && user)}
            esPropia={Boolean(user && String(user.id) === String(objeto.publicadoPor?.id))}
          />
        </div>
      </div>

      {conCoincidencias && <section className="seccion">
        <h2>Coincidencias sugeridas</h2>
        {puedeContactar && (
          <p className="nota-suave">
            Si una coincidencia parece tu objeto, pulsa <strong>Contactar</strong>: quien lo encontró recibirá un aviso
            de solicitud de contacto. Tu correo no se comparte.
          </p>
        )}

        {cargandoCoincidencias ? (
          <Cargando texto="Buscando coincidencias..." />
        ) : errorCoincidencias ? (
          <MensajeError
            mensaje={errorCoincidencias}
            onReintentar={() => setReintentosCoincidencias((n) => n + 1)}
          />
        ) : coincidencias.length === 0 ? (
          <div className="estado-vacio estado-vacio-sutil">
            <p>No hay coincidencias sugeridas por ahora.</p>
          </div>
        ) : (
          <>
          {puedeCompararFotos && <CompararFotosIa objetoId={objeto.id} onResultados={setParecidoFotos} />}
          <ul className="lista-coincidencias">
            {coincidencias.map((c) => (
              <li key={c.objetoId} className="tarjeta coincidencia-card">
                <div className="coincidencia-top">
                  <ChipTipo tipo={c.tipo} />
                  <span
                    className={`chip-nivel ${c.nivel === 'ALTA' ? 'nivel-alta' : 'nivel-media'}`}
                  >
                    {c.nivel}
                  </span>
                </div>
                <h3 className="coincidencia-nombre">{c.nombre}</h3>
                {c.coincidenciaId && <Link className="btn btn-secundario" to={`/coincidencias/${encodeURIComponent(c.coincidenciaId)}`}>Comparar objetos</Link>}
                <p className="objeto-card-linea"><Icono nombre="ubicacion" tamano={14} /> {c.ubicacion || 'Sin ubicación'}</p>
                <p className="objeto-card-linea"><Icono nombre="calendario" tamano={14} /> {fechaLarga(c.fechaObjeto)}</p>
                <div className="coincidencia-barra">
                  <div
                    className="coincidencia-barra-llenado"
                    style={{ width: `${Math.max(0, Math.min(100, Number(c.porcentaje) || 0))}%` }}
                  />
                </div>
                <span className="coincidencia-porcentaje">{Number(c.porcentaje) || 0}% de similitud</span>
                <ParecidoFoto resultado={parecidoFotos[c.objetoId]} />
                {puedeContactar && (
                  <div className="coincidencia-contacto">
                    {contactos[c.objetoId] ? (
                      <>
                        <p role="status" className="aviso-accion aviso-ok">
                          {contactos[c.objetoId].estado === 'repetido'
                            ? 'Ya habías enviado una solicitud de contacto.'
                            : 'Solicitud de contacto enviada.'}
                        </p>
                        {erroresContacto[c.objetoId] && <p role="alert" className="campo-error">{erroresContacto[c.objetoId]}</p>}
                        {contactos[c.objetoId].id && (
                          <button type="button" className="btn btn-secundario" onClick={() => conversar(c)} disabled={abriendoChat === c.objetoId}>
                            {abriendoChat === c.objetoId ? 'Abriendo...' : 'Conversar'}
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {erroresContacto[c.objetoId] && (
                          <p role="alert" className="campo-error">{erroresContacto[c.objetoId]}</p>
                        )}
                        <button
                          type="button"
                          className="btn btn-primario"
                          disabled={contactandoId === c.objetoId}
                          onClick={() => contactar(c)}
                        >
                          {contactandoId === c.objetoId
                            ? 'Enviando...'
                            : erroresContacto[c.objetoId] ? 'Reintentar contacto' : 'Contactar'}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
          </>
        )}
      </section>}

      <ConfirmarDialogo
        abierto={confirmarDevuelto}
        titulo="¿Ya lo devolviste?"
        mensaje={`La publicación de "${objeto.nombre}" quedará como devuelta: nadie más podrá reclamarla y sus conversaciones quedarán solo para leer.`}
        textoConfirmar="Sí, ya lo devolví"
        procesando={devolviendo}
        onConfirmar={marcarComoDevuelto}
        onCancelar={() => setConfirmarDevuelto(false)}
      />

      <ConfirmarDialogo
        abierto={confirmarReclamo}
        titulo="¿Reclamar este objeto?"
        mensaje={objeto.estado === "EN_CUSTODIA" ? "Tu respuesta se enviará a la biblioteca para su revisión." : `Avisaremos a quien publicó "${objeto.nombre}" que crees que es tuyo, para que coordine la entrega contigo. Tu correo no se comparte.`}
        textoConfirmar="Sí, reclamar"
        procesando={reclamando}
        onConfirmar={reclamar}
        onCancelar={() => setConfirmarReclamo(false)}
      />
    </div>
  );
}
