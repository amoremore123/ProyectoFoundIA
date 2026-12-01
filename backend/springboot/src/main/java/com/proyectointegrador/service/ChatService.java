package com.proyectointegrador.service;

import com.proyectointegrador.dto.ChatDtos.ConversacionResponse;
import com.proyectointegrador.dto.ChatDtos.IniciarRequest;
import com.proyectointegrador.dto.ChatDtos.MensajeResponse;
import com.proyectointegrador.dto.ChatDtos.MensajesResponse;
import com.proyectointegrador.dto.ChatDtos.Participante;
import com.proyectointegrador.entity.BloqueoChat;
import com.proyectointegrador.entity.Conversacion;
import com.proyectointegrador.entity.EstadoContacto;
import com.proyectointegrador.entity.EstadoObjeto;
import com.proyectointegrador.entity.MensajeChat;
import com.proyectointegrador.entity.ReporteMensaje;
import com.proyectointegrador.entity.Rol;
import com.proyectointegrador.entity.TipoConversacion;
import com.proyectointegrador.entity.Usuario;
import com.proyectointegrador.exception.ChatNoDisponibleException;
import com.proyectointegrador.exception.LimiteAsistenteException;
import com.proyectointegrador.exception.ResourceNotFoundException;
import com.proyectointegrador.exception.SolicitudInvalidaException;
import com.proyectointegrador.repository.BloqueoChatRepository;
import com.proyectointegrador.repository.ContactoRepository;
import com.proyectointegrador.repository.ConversacionRepository;
import com.proyectointegrador.repository.LecturaChatRepository;
import com.proyectointegrador.repository.MensajeChatRepository;
import com.proyectointegrador.repository.ReclamoRepository;
import com.proyectointegrador.repository.ReporteMensajeRepository;
import com.proyectointegrador.repository.UsuarioRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

/**
 * H55 a H63: conversaciones entre quien perdió y quien encontró, y entre quien reclama y la biblioteca.
 * Solo participan las personas de la conversación (y el personal de la biblioteca en las suyas).
 */
@Service
public class ChatService {

    public static final int MAXIMO_POR_MINUTO = 20;

    private final ConversacionRepository conversaciones;
    private final MensajeChatRepository mensajes;
    private final LecturaChatRepository lecturas;
    private final BloqueoChatRepository bloqueos;
    private final ReporteMensajeRepository reportes;
    private final ContactoRepository contactos;
    private final ReclamoRepository reclamos;
    private final UsuarioRepository usuarios;
    private final NotificacionService notificaciones;
    private final AlmacenamientoImagenService imagenes;
    private final FotoPerfilService fotosPerfil;

    public ChatService(ConversacionRepository conversaciones, MensajeChatRepository mensajes,
                       LecturaChatRepository lecturas, BloqueoChatRepository bloqueos,
                       ReporteMensajeRepository reportes, ContactoRepository contactos,
                       ReclamoRepository reclamos, UsuarioRepository usuarios,
                       NotificacionService notificaciones, AlmacenamientoImagenService imagenes,
                       FotoPerfilService fotosPerfil) {
        this.conversaciones = conversaciones;
        this.mensajes = mensajes;
        this.lecturas = lecturas;
        this.bloqueos = bloqueos;
        this.reportes = reportes;
        this.contactos = contactos;
        this.reclamos = reclamos;
        this.usuarios = usuarios;
        this.notificaciones = notificaciones;
        this.imagenes = imagenes;
        this.fotosPerfil = fotosPerfil;
    }

    private static boolean esPersonal(Usuario u) {
        return u.getRol() == Rol.BIBLIOTECA || u.getRol() == Rol.ADMIN;
    }

    private Usuario usuario(Long id) {
        return usuarios.findById(id).orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
    }

    @Transactional
    public ConversacionResponse iniciar(IniciarRequest req, Long usuarioId) {
        boolean porContacto = req.contactoId() != null;
        boolean porReclamo = req.reclamoId() != null;
        if (porContacto == porReclamo) {
            throw new SolicitudInvalidaException("Indica contactoId o reclamoId, pero solo uno.");
        }
        Usuario yo = usuario(usuarioId);
        if (porContacto) {
            var contacto = contactos.findById(req.contactoId())
                    .orElseThrow(() -> new ResourceNotFoundException("Contacto no encontrado"));
            Long emisor = contacto.getUsuarioEmisor().getId();
            Long receptor = contacto.getUsuarioReceptor().getId();
            if (!usuarioId.equals(emisor) && !usuarioId.equals(receptor)) {
                throw new AccessDeniedException("Esta conversación no es tuya");
            }
            var existente = conversaciones.findByContactoId(contacto.getId());
            if (existente.isPresent()) return respuesta(existente.get(), yo);
            if (contacto.getEstado() == EstadoContacto.RECHAZADO || contacto.getEstado() == EstadoContacto.CERRADO) {
                throw new ChatNoDisponibleException("El contacto ya no está activo");
            }
            Conversacion c = new Conversacion();
            c.setTipo(TipoConversacion.ENTRE_USUARIOS);
            c.setObjeto(contacto.getCoincidencia().getObjetoEncontrado());
            c.setContacto(contacto);
            c.setUsuarioA(contacto.getUsuarioEmisor());
            c.setUsuarioB(contacto.getUsuarioReceptor());
            return respuesta(conversaciones.saveAndFlush(c), yo);
        }
        var reclamo = reclamos.findById(req.reclamoId())
                .orElseThrow(() -> new ResourceNotFoundException("Reclamo no encontrado"));
        if (!reclamo.getUsuario().getId().equals(usuarioId)) {
            throw new AccessDeniedException("Esta conversación no es tuya");
        }
        var existente = conversaciones.findByReclamoId(reclamo.getId());
        if (existente.isPresent()) return respuesta(existente.get(), yo);
        Conversacion c = new Conversacion();
        c.setTipo(TipoConversacion.CON_BIBLIOTECA);
        c.setObjeto(reclamo.getObjeto());
        c.setReclamo(reclamo);
        c.setUsuarioA(reclamo.getUsuario());
        return respuesta(conversaciones.saveAndFlush(c), yo);
    }

    /**
     * Etiqueta QR: quien encontró la pertenencia escribe a su dueño. Si ya había escrito por esa
     * etiqueta, se sigue en la misma conversación. El dueño recibe un aviso con el nombre del objeto.
     */
    @Transactional
    public ConversacionResponse iniciarPorEtiqueta(com.proyectointegrador.entity.Pertenencia pertenencia, Long usuarioId, String texto) {
        String limpio = texto == null ? "" : texto.trim();
        if (limpio.isEmpty() || limpio.length() > 1000) {
            throw new SolicitudInvalidaException("Escribe un mensaje de hasta 1000 caracteres.");
        }
        Usuario yo = usuario(usuarioId);
        Usuario dueno = pertenencia.getUsuario();
        if (bloqueos.existsByBloqueadorIdAndBloqueadoId(yo.getId(), dueno.getId())
                || bloqueos.existsByBloqueadorIdAndBloqueadoId(dueno.getId(), yo.getId())) {
            throw new ChatNoDisponibleException("No puedes escribir a esta persona porque hay un bloqueo");
        }
        var existente = conversaciones.findFirstByPertenenciaIdAndUsuarioAId(pertenencia.getId(), usuarioId);
        if (existente.isPresent()) {
            enviar(existente.get().getId(), usuarioId, texto, null);
            return respuesta(existente.get(), yo);
        }
        Conversacion c = new Conversacion();
        c.setTipo(TipoConversacion.ETIQUETA);
        c.setPertenencia(pertenencia);
        c.setUsuarioA(yo);
        c.setUsuarioB(dueno);
        c = conversaciones.saveAndFlush(c);
        MensajeChat m = new MensajeChat();
        m.setConversacion(c);
        m.setAutor(yo);
        m.setTexto(limpio);
        MensajeChat guardado = mensajes.saveAndFlush(m);
        marcarLeido(c.getId(), usuarioId, guardado.getId());
        notificaciones.notificarEtiquetaEncontrada(dueno, pertenencia.getNombre(), c.getId());
        return respuesta(c, yo);
    }

    /** Lista las conversaciones propias; el personal de la biblioteca ve además la bandeja de reclamos. */
    @Transactional(readOnly = true)
    public List<ConversacionResponse> listar(Long usuarioId) {
        Usuario yo = usuario(usuarioId);
        List<Conversacion> lista = esPersonal(yo)
                ? conversaciones.findTop100ByTipoOrderByIdDesc(TipoConversacion.CON_BIBLIOTECA)
                : conversaciones.delUsuario(usuarioId);
        return lista.stream().map(c -> respuesta(c, yo)).toList();
    }

    @Transactional(readOnly = true)
    public ConversacionResponse obtener(Long id, Long usuarioId) {
        Usuario yo = usuario(usuarioId);
        return respuesta(propia(id, yo), yo);
    }

    @Transactional(readOnly = true)
    public MensajesResponse leer(Long id, Long usuarioId, long despuesDe) {
        if (despuesDe < 0) throw new SolicitudInvalidaException("El cursor no puede ser negativo.");
        Usuario yo = usuario(usuarioId);
        Conversacion c = propia(id, yo);
        var lista = mensajes.findTop50ByConversacionIdAndIdGreaterThanOrderByIdAsc(id, despuesDe)
                .stream().map(this::mensaje).toList();
        long ultimo = lista.isEmpty() ? despuesDe : lista.get(lista.size() - 1).id();
        return new MensajesResponse(lista, ultimo, soloLectura(c), bloqueada(c, yo), bloqueadaPorMi(c, yo));
    }

    @Transactional
    public MensajeResponse enviar(Long id, Long usuarioId, String texto, MultipartFile foto) {
        return enviar(id, usuarioId, texto, foto, null).mensaje();
    }

    /** H65: resultado de un envío; {@code repetido} si ya existía con la misma Idempotency-Key. */
    public record Envio(MensajeResponse mensaje, boolean repetido) {}

    @Transactional
    public Envio enviar(Long id, Long usuarioId, String texto, MultipartFile foto, String idempotencyKey) {
        String clave = ClaveIdempotencia.validar(idempotencyKey);
        Usuario yo = usuario(usuarioId);
        Conversacion c = propia(id, yo);
        if (clave != null) {
            // Reintento de un envío que ya llegó: se devuelve el original, sin límite, aviso ni foto nueva
            var previo = mensajes.findByAutorIdAndIdCliente(usuarioId, clave);
            if (previo.isPresent()) {
                if (!previo.get().getConversacion().getId().equals(c.getId())) {
                    throw new com.proyectointegrador.exception.DuplicateResourceException(
                            "Esa Idempotency-Key ya se usó en otra conversación.");
                }
                return new Envio(mensaje(previo.get()), true);
            }
        }
        if (soloLectura(c)) {
            throw new ChatNoDisponibleException("La conversación ya terminó y está en solo lectura");
        }
        if (bloqueada(c, yo)) {
            throw new ChatNoDisponibleException("No puedes escribir en esta conversación porque hay un bloqueo");
        }
        String limpio = texto == null ? null : texto.trim();
        boolean hayFoto = foto != null && !foto.isEmpty();
        if ((limpio == null || limpio.isEmpty()) && !hayFoto) {
            throw new SolicitudInvalidaException("Escribe un mensaje o adjunta una foto.");
        }
        if (limpio != null && limpio.length() > 1000) {
            throw new SolicitudInvalidaException("El mensaje no puede pasar de 1000 caracteres.");
        }
        long recientes = mensajes.countByAutorIdAndEnviadoEnAfter(usuarioId,
                LocalDateTime.now(ZoneOffset.UTC).minusMinutes(1));
        if (recientes >= MAXIMO_POR_MINUTO) {
            throw new LimiteAsistenteException("Estás enviando muchos mensajes seguidos. Espera un momento.", 30);
        }
        MensajeChat m = new MensajeChat();
        m.setConversacion(c);
        m.setAutor(yo);
        m.setTexto(limpio == null || limpio.isEmpty() ? null : limpio);
        m.setIdCliente(clave);
        // H62: la foto queda en la carpeta privada chat/; se entrega con sesión (fotoDeMensaje)
        if (hayFoto) m.setImagenUrl(imagenes.guardarChat(foto));
        MensajeChat guardado = mensajes.saveAndFlush(m);
        marcarLeido(c.getId(), usuarioId, guardado.getId());
        for (Usuario destino : destinatarios(c, yo)) {
            notificaciones.notificarMensajeChat(destino, c.getId());
        }
        return new Envio(mensaje(guardado), false);
    }

    @Transactional
    public void marcarLeida(Long id, Long usuarioId) {
        Usuario yo = usuario(usuarioId);
        Conversacion c = propia(id, yo);
        long ultimo = mensajes.findTopByConversacionIdOrderByIdDesc(c.getId()).map(MensajeChat::getId).orElse(0L);
        marcarLeido(c.getId(), usuarioId, ultimo);
    }

    @Transactional
    public ConversacionResponse bloquear(Long id, Long usuarioId) {
        Usuario yo = usuario(usuarioId);
        Conversacion c = propia(id, yo);
        Usuario otro = otro(c, yo);
        if (otro == null || esPersonal(otro) || esPersonal(yo)) {
            throw new SolicitudInvalidaException("Solo se puede bloquear a otra persona usuaria.");
        }
        if (!bloqueos.existsByBloqueadorIdAndBloqueadoId(usuarioId, otro.getId())) {
            BloqueoChat b = new BloqueoChat();
            b.setBloqueadorId(usuarioId);
            b.setBloqueadoId(otro.getId());
            bloqueos.saveAndFlush(b);
        }
        return respuesta(c, yo);
    }

    @Transactional
    public ConversacionResponse desbloquear(Long id, Long usuarioId) {
        Usuario yo = usuario(usuarioId);
        Conversacion c = propia(id, yo);
        Usuario otro = otro(c, yo);
        if (otro != null) {
            bloqueos.findByBloqueadorIdAndBloqueadoId(usuarioId, otro.getId()).ifPresent(bloqueos::delete);
        }
        return respuesta(c, yo);
    }

    /** H56: se denuncia un mensaje ajeno; repetir la denuncia no crea otra. */
    @Transactional
    public void reportar(Long id, Long mensajeId, Long usuarioId, String motivo) {
        Usuario yo = usuario(usuarioId);
        Conversacion c = propia(id, yo);
        MensajeChat m = mensajes.findByIdAndConversacionId(mensajeId, c.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Mensaje no encontrado"));
        if (m.getAutor().getId().equals(usuarioId)) {
            throw new SolicitudInvalidaException("No puedes reportar tus propios mensajes.");
        }
        if (reportes.existsByMensajeIdAndUsuarioId(m.getId(), usuarioId)) return;
        ReporteMensaje r = new ReporteMensaje();
        r.setMensajeId(m.getId());
        r.setUsuarioId(usuarioId);
        r.setMotivo(motivo.trim());
        reportes.saveAndFlush(r);
    }

    /** H62: la foto ya no es pública: se pide por esta ruta, con sesión. */
    public static String rutaFoto(MensajeChat m) {
        return m.getImagenUrl() == null ? null
                : "/api/conversaciones/" + m.getConversacion().getId() + "/mensajes/" + m.getId() + "/foto";
    }

    /**
     * H62: la foto de un mensaje, para quien participa en la conversación (o el personal en una con la
     * biblioteca) y para el ADMIN si el mensaje fue reportado. Vacío en cualquier otro caso (404).
     */
    @Transactional(readOnly = true)
    public java.util.Optional<java.nio.file.Path> fotoDeMensaje(Long id, Long mensajeId, Long usuarioId) {
        Usuario yo = usuario(usuarioId);
        MensajeChat m = mensajes.findById(mensajeId).orElse(null);
        if (m == null || !m.getConversacion().getId().equals(id) || m.getImagenUrl() == null) {
            return java.util.Optional.empty();
        }
        boolean moderacion = yo.getRol() == Rol.ADMIN && reportes.existsByMensajeId(mensajeId);
        if (!moderacion) {
            try {
                propia(id, yo);
            } catch (ResourceNotFoundException ajena) {
                return java.util.Optional.empty();
            }
        }
        return imagenes.archivoChat(m.getImagenUrl());
    }

    /**
     * H64: la foto de perfil de la otra persona de la conversación. Vacío si no participas (igual que no
     * existir), si la otra persona es «Biblioteca», si no tiene foto o si la conversación está bloqueada.
     */
    @Transactional(readOnly = true)
    public java.util.Optional<java.nio.file.Path> fotoDelOtro(Long id, Long usuarioId) {
        Usuario yo = usuario(usuarioId);
        Conversacion c = propia(id, yo);
        if (c.getTipo() == TipoConversacion.CON_BIBLIOTECA && !esPersonal(yo)) return java.util.Optional.empty();
        Usuario otro = otro(c, yo);
        if (otro == null || bloqueada(c, yo)) return java.util.Optional.empty();
        return fotosPerfil.archivo(otro.getId());
    }

    // --- reglas ---

    private Conversacion propia(Long id, Usuario yo) {
        Conversacion c = conversaciones.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Conversación no encontrada"));
        boolean participante = c.getUsuarioA().getId().equals(yo.getId())
                || (c.getUsuarioB() != null && c.getUsuarioB().getId().equals(yo.getId()));
        boolean personal = c.getTipo() == TipoConversacion.CON_BIBLIOTECA && esPersonal(yo);
        if (!participante && !personal) {
            // Se responde igual que si no existiera para no revelar conversaciones ajenas.
            throw new ResourceNotFoundException("Conversación no encontrada");
        }
        return c;
    }

    /** H61: cuando el objeto ya no está en juego o el reclamo se cerró, solo se puede leer. */
    private boolean soloLectura(Conversacion c) {
        if (c.getEstado() != null && c.getEstado().name().equals("SOLO_LECTURA")) return true;
        // Etiqueta QR: termina cuando el dueño la desactiva
        if (c.getTipo() == TipoConversacion.ETIQUETA) return c.getPertenencia() == null || !c.getPertenencia().isActiva();
        if (c.getObjeto() != null && terminado(c.getObjeto().getEstado())) return true;
        if (c.getReclamo() != null) {
            // Estados reales del reclamo: PENDIENTE, ACEPTADO, RECHAZADO y RETIRADO
            String r = c.getReclamo().getEstado();
            return "RECHAZADO".equals(r) || "RETIRADO".equals(r);
        }
        if (c.getContacto() == null) return false;
        if (c.getContacto().getEstado() == EstadoContacto.RECHAZADO
                || c.getContacto().getEstado() == EstadoContacto.CERRADO) return true;
        // La conversación apunta al objeto encontrado, pero al confirmar la recuperación (H22)
        // el que pasa a RECUPERADO es el perdido: también termina la conversación.
        return terminado(c.getContacto().getCoincidencia().getObjetoPerdido().getEstado());
    }

    private static boolean terminado(EstadoObjeto e) {
        return e == EstadoObjeto.RECUPERADO || e == EstadoObjeto.ELIMINADO || e == EstadoObjeto.OCULTO;
    }

    private boolean bloqueada(Conversacion c, Usuario yo) {
        Usuario otro = otro(c, yo);
        if (otro == null) return false;
        return bloqueos.existsByBloqueadorIdAndBloqueadoId(yo.getId(), otro.getId())
                || bloqueos.existsByBloqueadorIdAndBloqueadoId(otro.getId(), yo.getId());
    }

    /**
     * H56: si el bloqueo es mío. Solo quien bloqueó puede desbloquear; la persona bloqueada ve la conversación
     * cerrada, sin el botón y sin que se le diga quién bloqueó.
     */
    private boolean bloqueadaPorMi(Conversacion c, Usuario yo) {
        Usuario otro = otro(c, yo);
        return otro != null && bloqueos.existsByBloqueadorIdAndBloqueadoId(yo.getId(), otro.getId());
    }

    /** La otra persona de una conversación entre usuarios; en la biblioteca, nadie en concreto. */
    private Usuario otro(Conversacion c, Usuario yo) {
        if (c.getUsuarioB() == null) return c.getUsuarioA().getId().equals(yo.getId()) ? null : c.getUsuarioA();
        return c.getUsuarioA().getId().equals(yo.getId()) ? c.getUsuarioB() : c.getUsuarioA();
    }

    private List<Usuario> destinatarios(Conversacion c, Usuario autor) {
        if (c.getTipo() != TipoConversacion.CON_BIBLIOTECA) return List.of(otro(c, autor));
        // Con la biblioteca: si escribe el personal avisa a quien reclamó; si escribe la persona, lo ve la bandeja.
        return esPersonal(autor) && !c.getUsuarioA().getId().equals(autor.getId())
                ? List.of(c.getUsuarioA()) : List.of();
    }

    private void marcarLeido(Long conversacionId, Long usuarioId, long hasta) {
        // Una sola sentencia: con varios pedidos a la vez, buscar y luego crear chocaba con uq_lecturas_chat (500)
        lecturas.marcarLeido(conversacionId, usuarioId, hasta);
    }

    // --- respuestas ---

    private MensajeResponse mensaje(MensajeChat m) {
        return new MensajeResponse(m.getId(), m.getAutor().getId(), m.getAutor().getNombre(), m.getTexto(),
                rutaFoto(m), m.getEnviadoEn());
    }

    private ConversacionResponse respuesta(Conversacion c, Usuario yo) {
        Usuario otro = otro(c, yo);
        Participante participante = c.getTipo() == TipoConversacion.CON_BIBLIOTECA && !esPersonal(yo)
                ? new Participante(null, "Biblioteca", false)
                : otro == null ? null : new Participante(otro.getId(), otro.getNombre(),
                        otro.getFotoPerfilUrl() != null && !bloqueada(c, yo));
        long leido = lecturas.ultimoLeido(c.getId(), yo.getId()).orElse(0L);
        long sinLeer = mensajes.countByConversacionIdAndIdGreaterThanAndAutorIdNot(c.getId(), leido, yo.getId());
        MensajeResponse ultimo = mensajes.findTopByConversacionIdOrderByIdDesc(c.getId()).map(this::mensaje).orElse(null);
        boolean lectura = soloLectura(c);
        Long objetoId = c.getObjeto() == null ? null : c.getObjeto().getId();
        String nombre = c.getObjeto() != null ? c.getObjeto().getNombre()
                : c.getPertenencia() != null ? c.getPertenencia().getNombre() : "Etiqueta QR";
        return new ConversacionResponse(c.getId(), c.getTipo().name(), objetoId, nombre,
                lectura ? "SOLO_LECTURA" : "ABIERTA", lectura, bloqueada(c, yo), participante, ultimo, sinLeer,
                bloqueadaPorMi(c, yo));
    }
}
