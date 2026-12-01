import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import MensajeError from '../components/MensajeError';
import Cargando from '../components/Cargando';
import Icono from '../components/Icono';
import SugerenciaPublicacion from '../components/SugerenciaPublicacion';
import CamaraEnVivo, { camaraEnVivoDisponible } from '../components/CamaraEnVivo';
import { datosPrellenado } from '../utils/tarjetasFindi';
import {
  actualizarObjeto, crearObjeto, getMisObjetos, mensajeError, statusDe, subirFotoObjeto,
} from '../services/api';
import useCategorias from '../hooks/useCategorias';
import { MAX_DESCRIPCION, largoEnCaracteres } from '../utils/validaciones';
import { obtenerUbicacionActual } from '../services/geolocalizacion';
import { useToast } from '../context/ToastContext';
import { borrarBorrador, guardarBorrador, leerBorrador } from '../utils/borradorPublicar';
import { reducirFoto } from '../utils/fotos';
import { TEXTO_YA_NO_SE_USA } from '../components/OpcionesCategoria';

const VACIO = {
  nombre: '',
  descripcion: '',
  categoriaId: '',
  ubicacion: '',
  fechaObjeto: '',
};

const hoyISO = () => {
  const f = new Date();
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
};

const MAX_FOTO_BYTES = 5 * 1024 * 1024;

// Estados en los que el autor puede editar (la API rechaza ELIMINADO).
export const ESTADOS_EDITABLES = ['ACTIVO', 'RECUPERADO', 'OCULTO'];

// H1/H3/H4 al publicar y H5/H14 al editar: un solo formulario con las mismas reglas.
export default function Publicar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { mostrarToast } = useToast();
  const { id: idEditar } = useParams();
  const editando = Boolean(idEditar);
  // H47: datos que FINDI propuso y la persona confirmó; solo prellenan, no publican
  const prellenado = editando ? {} : datosPrellenado(location.state?.prellenar);
  const [cargandoEdicion, setCargandoEdicion] = useState(editando);
  const [errorEdicion, setErrorEdicion] = useState('');
  const [intentoEdicion, setIntentoEdicion] = useState(0);

  const vinoDeFindi = Object.keys(prellenado).length > 0;
  // H52: si el navegador recargó la página (por ejemplo, al volver de la cámara), se recupera lo escrito
  const [borrador] = useState(() => (editando || vinoDeFindi ? null : leerBorrador()));
  const [avisoBorrador, setAvisoBorrador] = useState(Boolean(borrador));
  const [tipo, setTipo] = useState(prellenado.tipo || borrador?.tipo || 'PERDIDO');
  const [form, setForm] = useState(() => (borrador
    ? { ...VACIO, ...borrador.form }
    : { ...VACIO, ...(prellenado.categoriaId ? { categoriaId: prellenado.categoriaId } : {}), ...(prellenado.ubicacion ? { ubicacion: prellenado.ubicacion } : {}) }));
  const { categorias, cargandoCategorias, errorCategorias, reintentarCategorias } = useCategorias();
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [archivoFoto, setArchivoFoto] = useState(null);
  const [errorFoto, setErrorFoto] = useState('');
  const [preparandoFoto, setPreparandoFoto] = useState(false);
  // H52: con HTTPS la foto se toma dentro de la página (sin abrir la app de cámara)
  const [camaraVivo] = useState(camaraEnVivoDisponible);
  const [camaraAbierta, setCamaraAbierta] = useState(false);
  const [vistaPrevia, setVistaPrevia] = useState('');
  const [progresoFoto, setProgresoFoto] = useState(null); // null = sin subida en curso
  const entradaFoto = useRef(null);
  const entradaCamara = useRef(null);
  const [publicacionCreada, setPublicacionCreada] = useState(null);
  const [coordenadas, setCoordenadas] = useState({ latitud: null, longitud: null });
  const [ubicando, setUbicando] = useState(false);
  const [avisoUbicacion, setAvisoUbicacion] = useState('');
  const solicitudUbicacion = useRef(0);

  useEffect(() => () => {
    solicitudUbicacion.current += 1;
  }, []);

  // H52: el borrador se guarda mientras se escribe una publicación nueva (no al editar)
  useEffect(() => {
    if (!editando && !publicacionCreada) guardarBorrador(tipo, form);
  }, [editando, publicacionCreada, tipo, form]);

  const empezarDeNuevo = () => {
    borrarBorrador();
    setForm({ ...VACIO });
    setTipo('PERDIDO');
    setAvisoBorrador(false);
  };

  // H2: vista previa de la foto elegida, para comprobar que es la del objeto antes de publicar.
  useEffect(() => {
    if (!archivoFoto || typeof URL.createObjectURL !== 'function') {
      setVistaPrevia('');
      return undefined;
    }
    const url = URL.createObjectURL(archivoFoto);
    setVistaPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [archivoFoto]);

  const quitarFoto = () => {
    setArchivoFoto(null);
    setErrorFoto('');
    if (entradaFoto.current) entradaFoto.current.value = '';
    if (entradaCamara.current) entradaCamara.current.value = '';
  };

  // Al editar se toma la publicación de la lista propia: así solo se edita lo que es tuyo,
  // incluso si la administración la ocultó (el detalle público ya no la muestra).
  useEffect(() => {
    if (!editando) return undefined;
    let vigente = true;
    setCargandoEdicion(true);
    setErrorEdicion('');
    getMisObjetos()
      .then((lista) => {
        if (!vigente) return;
        const objeto = (Array.isArray(lista) ? lista : []).find((o) => String(o.id) === String(idEditar));
        if (!objeto || !ESTADOS_EDITABLES.includes(objeto.estado)) {
          setErrorEdicion('No encontramos esta publicación entre las tuyas o ya no se puede editar.');
          return;
        }
        setTipo(objeto.tipo || 'PERDIDO');
        setForm({
          nombre: objeto.nombre || '',
          descripcion: objeto.descripcion || '',
          categoriaId: objeto.categoria?.id ? String(objeto.categoria.id) : '',
          ubicacion: objeto.ubicacion || '',
          fechaObjeto: String(objeto.fechaObjeto || '').split('T')[0],
        });
        setCoordenadas({ latitud: objeto.latitud ?? null, longitud: objeto.longitud ?? null });
        setPublicacionCreada(null);
      })
      .catch((e) => { if (vigente) setErrorEdicion(mensajeError(e, 'No se pudo cargar la publicación')); })
      .finally(() => { if (vigente) setCargandoEdicion(false); });
    return () => { vigente = false; };
  }, [editando, idEditar, intentoEdicion]);

  const cambiar = (campo) => (e) => {
    const valor = e.target.value;
    setForm((f) => ({ ...f, [campo]: valor }));
    setErrores((er) => ({ ...er, [campo]: undefined }));
    if (campo === 'ubicacion') {
      // Una dirección manual ya no representa las coordenadas obtenidas por GPS.
      solicitudUbicacion.current += 1;
      setCoordenadas({ latitud: null, longitud: null });
      setAvisoUbicacion('');
      setUbicando(false);
    }
  };

  // Valida y guarda la foto venga de la galería, de la app de cámara o de la cámara en vivo
  const aceptarFoto = async (original, entrada = null) => {
    setErrorFoto('');
    if (!original) {
      return;
    }
    // H52: las fotos de la cámara se reducen antes de validar (máx. 1920 px, JPEG)
    setPreparandoFoto(true);
    const archivo = await reducirFoto(original);
    setPreparandoFoto(false);
    const rechazar = (mensaje) => {
      setArchivoFoto(null);
      setErrorFoto(mensaje);
      if (entrada) entrada.value = '';
    };
    if (!['image/jpeg', 'image/png'].includes(archivo.type)) {
      rechazar('Elige una imagen JPEG o PNG.');
      return;
    }
    if (archivo.size > MAX_FOTO_BYTES) {
      rechazar('La imagen no debe superar los 5 MiB.');
      return;
    }
    setArchivoFoto(archivo);
  };

  const seleccionarFoto = (e) => aceptarFoto(e.target.files?.[0] || null, e.target);

  // Buscar con una foto (chat de FINDI): «Publicar con esta foto» llega con la foto ya adjunta
  const fotoDelChat = !editando && location.state?.fotoAdjunta instanceof Blob ? location.state.fotoAdjunta : null;
  const fotoDelChatUsada = useRef(false);
  useEffect(() => {
    if (fotoDelChat && !fotoDelChatUsada.current) {
      fotoDelChatUsada.current = true;
      aceptarFoto(fotoDelChat);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fotoDelChat]);

  const fotoDeCamara = (archivo) => {
    setCamaraAbierta(false);
    aceptarFoto(archivo);
  };

  const usarMiUbicacion = async () => {
    const solicitud = ++solicitudUbicacion.current;
    setAvisoUbicacion('');
    setUbicando(true);
    try {
      const { latitud, longitud, direccion } = await obtenerUbicacionActual();
      if (solicitud !== solicitudUbicacion.current) return;
      setCoordenadas({ latitud, longitud });
      setForm((f) => ({
        ...f,
        ubicacion: direccion || `${latitud}, ${longitud}`,
      }));
      setErrores((er) => ({ ...er, ubicacion: undefined }));
    } catch (e) {
      if (solicitud === solicitudUbicacion.current) setAvisoUbicacion(e.message);
    } finally {
      if (solicitud === solicitudUbicacion.current) setUbicando(false);
    }
  };

  const validar = () => {
    const er = {};
    if (!form.nombre.trim()) er.nombre = 'El nombre es obligatorio';
    else if (form.nombre.trim().length > 150) er.nombre = 'El nombre no debe superar los 150 caracteres';
    if (!form.descripcion.trim()) er.descripcion = 'La descripción es obligatoria';
    else if (largoEnCaracteres(form.descripcion) > MAX_DESCRIPCION) {
      er.descripcion = `La descripción no debe superar los ${MAX_DESCRIPCION} caracteres`;
    }
    if (!form.categoriaId) er.categoriaId = 'Selecciona una categoría';
    if (!form.ubicacion.trim()) er.ubicacion = 'La ubicación es obligatoria';
    else if (form.ubicacion.trim().length > 255) er.ubicacion = 'La ubicación no debe superar los 255 caracteres';
    if (!form.fechaObjeto) er.fechaObjeto = 'La fecha es obligatoria';
    else if (form.fechaObjeto > hoyISO()) er.fechaObjeto = 'La fecha no puede ser futura';
    setErrores(er);
    return Object.keys(er).length === 0;
  };

  const asignarErrorDeCampo = (mensaje) => {
    const texto = (mensaje || '').toLowerCase();
    const campoDetectado = ['nombre', 'descripcion', 'ubicacion', 'fecha', 'categoria'].find((c) =>
      texto.includes(c)
    );
    if (campoDetectado) {
      const mapa = {
        nombre: 'nombre',
        descripcion: 'descripcion',
        ubicacion: 'ubicacion',
        fecha: 'fechaObjeto',
        categoria: 'categoriaId',
      };
      setErrores((er) => ({ ...er, [mapa[campoDetectado]]: mensaje }));
      return true;
    }
    return false;
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (enviando || ubicando) return;
    setErrorGeneral('');
    setErrores({});
    if (!validar()) return;

    setEnviando(true);
    try {
      let creado = publicacionCreada;
      if (!creado) {
        const payload = {
          nombre: form.nombre.trim(),
          descripcion: form.descripcion.trim(),
          categoriaId: Number(form.categoriaId),
          ubicacion: form.ubicacion.trim(),
          fechaObjeto: form.fechaObjeto,
          tipo,
          latitud: coordenadas.latitud,
          longitud: coordenadas.longitud,
        };
        creado = editando ? await actualizarObjeto(idEditar, payload) : await crearObjeto(payload);
        setPublicacionCreada(creado);
        // La publicación ya existe: el borrador no debe ofrecerse de nuevo
        if (!editando) borrarBorrador();
      }
      if (archivoFoto) {
        setProgresoFoto(0);
        try {
          await subirFotoObjeto(creado.id, archivoFoto, setProgresoFoto);
        } catch (errorCarga) {
          // No se anuncia éxito: la publicación existe, pero la foto no se guardó.
          setErrorGeneral(`La publicación quedó guardada, pero no se pudo subir la foto: ${mensajeError(errorCarga, 'Error de carga')}`);
          return;
        } finally {
          setProgresoFoto(null);
        }
      }
      if (editando) {
        mostrarToast('Los cambios de tu publicación se guardaron.', 'exito');
        navigate('/mis-publicaciones', { replace: true });
        return;
      }
      mostrarToast(
        tipo === 'PERDIDO'
          ? 'Tu objeto perdido ya está publicado. Te avisaremos si aparece una coincidencia.'
          : '¡Gracias por reportarlo! Tu hallazgo ya es visible para la comunidad.',
        'exito',
      );
      navigate(`/objeto/${creado.id}`, { replace: true });
    } catch (err) {
      if (statusDe(err) === 400) {
        const mensaje = mensajeError(err, 'Revisa los datos del formulario');
        if (!asignarErrorDeCampo(mensaje)) setErrorGeneral(mensaje);
      } else if (statusDe(err) === 401) {
        setErrorGeneral('Tu sesión expiró. Inicia sesión nuevamente.');
      } else if (editando && (statusDe(err) === 403 || statusDe(err) === 404)) {
        setErrorGeneral('No puedes editar esta publicación: no es tuya o ya fue eliminada.');
      } else {
        setErrorGeneral(mensajeError(err, editando ? 'No se pudieron guardar los cambios' : 'No se pudo publicar el objeto'));
      }
    } finally {
      setEnviando(false);
    }
  };

  const volver = () => navigate(editando ? '/mis-publicaciones' : '/');

  if (editando && cargandoEdicion) return <Cargando texto="Cargando tu publicación..." />;

  if (editando && errorEdicion) {
    return (
      <div className="pagina pagina-estrecha">
        <button type="button" className="btn-fantasma btn-volver" onClick={volver}>
          <Icono nombre="flechaIzq" tamano={16} /> Volver a mis publicaciones
        </button>
        <h1 className="pagina-titulo">Editar publicación</h1>
        <MensajeError mensaje={errorEdicion} onReintentar={() => setIntentoEdicion((n) => n + 1)} />
      </div>
    );
  }

  return (
    <div className="pagina pagina-estrecha">
      <button type="button" className="btn-fantasma btn-volver" onClick={volver}>
        <Icono nombre="flechaIzq" tamano={16} /> {editando ? 'Volver a mis publicaciones' : 'Volver'}
      </button>
      <h1 className="pagina-titulo">{editando ? 'Editar publicación' : 'Publicar objeto'}</h1>
      {avisoBorrador && (
        <p className="aviso-accion aviso-ok" role="status">
          <Icono nombre="info" tamano={16} /> Recuperamos lo que estabas escribiendo. Si tomaste una foto, vuelve a elegirla.
          <button type="button" className="btn-enlace" onClick={empezarDeNuevo}>Empezar de nuevo</button>
        </p>
      )}
      {fotoDelChat && (
        <p className="aviso-accion aviso-ok" role="status">
          <Icono nombre="camara" tamano={16} /> Adjuntamos la foto que usaste en FINDI. Completa los datos y revísala antes de publicar.
        </p>
      )}
      {vinoDeFindi && (
        <p className="aviso-accion aviso-ok" role="status">
          <Icono nombre="chispa" tamano={16} /> FINDI completó algunos datos con lo que le contaste. Revísalos antes de publicar.
        </p>
      )}
      <p className="pagina-subtitulo">
        {editando
          ? 'Corrige los datos de tu publicación. Se aplican las mismas reglas que al publicar.'
          : 'Completa los datos para que la comunidad Tecsup pueda ayudarte.'}
      </p>

      <form className="tarjeta formulario" onSubmit={enviar} noValidate>
        <MensajeError mensaje={errorGeneral} />

        <fieldset className="campo grupo-toggle">
          <legend className="campo-label">¿Qué tipo de publicación es? *</legend>
          <div className="toggle-tipos">
            <button
              type="button"
              className={`toggle-tipo${tipo === 'PERDIDO' ? ' activo-perdido' : ''}`}
              aria-pressed={tipo === 'PERDIDO'}
              onClick={() => setTipo('PERDIDO')}
            >
              Perdí un objeto
            </button>
            <button
              type="button"
              className={`toggle-tipo${tipo === 'ENCONTRADO' ? ' activo-encontrado' : ''}`}
              aria-pressed={tipo === 'ENCONTRADO'}
              onClick={() => setTipo('ENCONTRADO')}
            >
              Encontré un objeto
            </button>
          </div>
        </fieldset>

        <label className="campo">
          <span className="campo-label">Nombre *</span>
          <input
            type="text"
            className={`input${errores.nombre ? ' input-error' : ''}`}
            value={form.nombre}
            onChange={cambiar('nombre')}
            placeholder="Ej. Celular Samsung Galaxy"
            maxLength={150}
          />
          {errores.nombre && <span className="campo-error">{errores.nombre}</span>}
        </label>

        <label className="campo">
          <span className="campo-label">Descripción *</span>
          <textarea
            className={`input textarea${errores.descripcion ? ' input-error' : ''}`}
            rows={4}
            value={form.descripcion}
            onChange={cambiar('descripcion')}
            placeholder="Describe el objeto con detalle..."
            maxLength={MAX_DESCRIPCION}
            aria-invalid={Boolean(errores.descripcion)}
            aria-describedby="descripcion-contador"
          />
          <span
            id="descripcion-contador"
            className={`nota-suave contador-caracteres${largoEnCaracteres(form.descripcion) > MAX_DESCRIPCION ? ' excedido' : ''}`}
          >
            {largoEnCaracteres(form.descripcion)} / {MAX_DESCRIPCION} caracteres
          </span>
          {errores.descripcion && <span className="campo-error">{errores.descripcion}</span>}
        </label>

        <label className="campo">
          <span className="campo-label">Categoría *</span>
          <select
            className={`input${errores.categoriaId ? ' input-error' : ''}`}
            value={form.categoriaId}
            onChange={cambiar('categoriaId')}
            disabled={cargandoCategorias || Boolean(errorCategorias)}
          >
            <option value="">{cargandoCategorias ? 'Cargando categorías...' : 'Selecciona una categoría'}</option>
            {/* M1 (H26): solo las activas; al editar se conserva la que ya tenía aunque esté desactivada */}
            {categorias.filter((c) => c.estado !== false || String(c.id) === String(form.categoriaId)).map((c) => (
              <option key={c.id} value={c.id} disabled={c.estado === false}>
                {c.nombre}{c.estado === false ? TEXTO_YA_NO_SE_USA : ''}
              </option>
            ))}
          </select>
          {errores.categoriaId && <span className="campo-error">{errores.categoriaId}</span>}
        </label>
        <MensajeError mensaje={errorCategorias} onReintentar={reintentarCategorias} />

        {/* H49: sugerencia opcional; sin IA o si falla, el formulario funciona igual */}
        {!editando && (
          <SugerenciaPublicacion
            nombre={form.nombre}
            descripcion={form.descripcion}
            tipo={tipo}
            categorias={categorias}
            onAplicar={({ categoriaId, descripcion }) => {
              setForm((f) => ({
                ...f,
                ...(categoriaId ? { categoriaId } : {}),
                ...(descripcion ? { descripcion } : {}),
              }));
              setErrores((er) => ({
                ...er,
                ...(categoriaId ? { categoriaId: undefined } : {}),
                ...(descripcion ? { descripcion: undefined } : {}),
              }));
            }}
          />
        )}

        <label className="campo">
          <span className="campo-label">Ubicación *</span>
          <input
            type="text"
            className={`input${errores.ubicacion ? ' input-error' : ''}`}
            value={form.ubicacion}
            onChange={cambiar('ubicacion')}
            placeholder="Ej. Biblioteca central"
            maxLength={255}
          />
          {errores.ubicacion && <span className="campo-error">{errores.ubicacion}</span>}
        </label>

        <label className="campo">
          <span className="campo-label">Fecha *</span>
          <input
            type="date"
            className={`input${errores.fechaObjeto ? ' input-error' : ''}`}
            value={form.fechaObjeto}
            max={hoyISO()}
            onChange={cambiar('fechaObjeto')}
          />
          {errores.fechaObjeto && <span className="campo-error">{errores.fechaObjeto}</span>}
        </label>

        <div className="campo">
          <button
            type="button"
            className="btn btn-secundario"
            onClick={usarMiUbicacion}
            disabled={ubicando || enviando}
          >
            <Icono nombre="ubicacion" tamano={16} />
            {ubicando ? 'Ubicando...' : 'Usar mi ubicación'}
          </button>
          {coordenadas.latitud != null && (
            <span className="nota-suave">
              Ubicación obtenida: {coordenadas.latitud}, {coordenadas.longitud}
            </span>
          )}
          {avisoUbicacion && <span className="campo-error">{avisoUbicacion}</span>}
        </div>

        <fieldset className="campo campo-foto">
          <legend className="campo-label">
            {editando ? 'Agregar otra foto (opcional)' : 'Foto (opcional)'}
          </legend>
          {/* H2/H52: dos maneras de elegir la foto. Cada entrada de archivo queda oculta a la
              vista pero accesible; su etiqueta es el botón visible con su ícono. */}
          <div className="foto-opciones">
            <input
              id="foto-objeto"
              ref={entradaFoto}
              type="file"
              className="foto-entrada"
              accept="image/jpeg,image/png"
              aria-describedby="foto-ayuda"
              onChange={seleccionarFoto}
              disabled={enviando}
            />
            <label className="foto-opcion" htmlFor="foto-objeto">
              <Icono nombre="imagen" tamano={22} />
              <span>Elegir archivo</span>
            </label>
            {camaraVivo ? (
              <button
                type="button"
                className="foto-opcion"
                aria-describedby="foto-ayuda camara-ayuda"
                onClick={() => setCamaraAbierta(true)}
                disabled={enviando}
              >
                <Icono nombre="camara" tamano={22} />
                <span>Tomar foto</span>
              </button>
            ) : (
              <>
                {/* Sin HTTPS no hay cámara en vivo: se abre la app de cámara con la entrada de archivo */}
                <input
                  id="foto-camara"
                  ref={entradaCamara}
                  type="file"
                  className="foto-entrada"
                  accept="image/*"
                  capture="environment"
                  aria-describedby="foto-ayuda camara-ayuda"
                  onChange={seleccionarFoto}
                  disabled={enviando}
                />
                <label className="foto-opcion" htmlFor="foto-camara">
                  <Icono nombre="camara" tamano={22} />
                  <span>Tomar foto</span>
                </label>
              </>
            )}
          </div>
          <span id="foto-ayuda" className="nota-suave">JPEG o PNG · máximo 5 MiB</span>
          <span id="camara-ayuda" className="nota-suave">
            {camaraVivo
              ? '«Tomar foto» abre la cámara aquí mismo: captura, revisa y repite si hace falta.'
              : 'En el celular, «Tomar foto» abre la cámara trasera; en una computadora abre el selector de archivos. Revisa la foto antes de publicar.'}
          </span>
          <CamaraEnVivo abierto={camaraAbierta} onCapturar={fotoDeCamara} onCerrar={() => setCamaraAbierta(false)} />
          {preparandoFoto && <span className="nota-suave" role="status">Preparando la foto…</span>}
          {errorFoto && <span className="campo-error" role="alert">{errorFoto}</span>}

          {archivoFoto && (
            <div className="foto-seleccionada">
              {vistaPrevia && <img src={vistaPrevia} alt={`Vista previa de ${archivoFoto.name}`} />}
              <div className="foto-seleccionada-info">
                <span className="nota-suave">Seleccionada: {archivoFoto.name}</span>
                {progresoFoto !== null ? (
                  <div className="progreso-foto">
                    <div
                      className="progreso-foto-barra"
                      role="progressbar"
                      aria-label="Subida de la foto"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={progresoFoto}
                    >
                      <span style={{ width: `${progresoFoto}%` }} />
                    </div>
                    <span className="nota-suave" aria-live="polite">Subiendo foto… {progresoFoto}%</span>
                  </div>
                ) : (
                  !enviando && (
                    <button type="button" className="btn-fantasma btn-quitar-foto" onClick={quitarFoto}>
                      Quitar foto
                    </button>
                  )
                )}
              </div>
            </div>
          )}
        </fieldset>

        <button type="submit" className="btn btn-primario btn-bloque" disabled={enviando || ubicando || preparandoFoto}>
          {enviando
            ? 'Guardando...'
            : publicacionCreada && archivoFoto
              ? 'Reintentar carga de foto'
              : editando ? 'GUARDAR CAMBIOS' : 'PUBLICAR OBJETO'}
        </button>
        {publicacionCreada && archivoFoto && !enviando && (
          <button
            type="button"
            className="btn btn-secundario btn-bloque"
            onClick={() => navigate(editando ? '/mis-publicaciones' : `/objeto/${publicacionCreada.id}`, { replace: true })}
          >
            Continuar sin foto
          </button>
        )}
        {editando && !enviando && (
          <button type="button" className="btn btn-secundario btn-bloque" onClick={volver}>
            Cancelar
          </button>
        )}
      </form>
    </div>
  );
}
