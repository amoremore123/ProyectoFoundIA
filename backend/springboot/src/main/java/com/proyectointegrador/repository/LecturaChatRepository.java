package com.proyectointegrador.repository;

import com.proyectointegrador.entity.LecturaChat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface LecturaChatRepository extends JpaRepository<LecturaChat, Long> {

    Optional<LecturaChat> findByConversacionIdAndUsuarioId(Long conversacionId, Long usuarioId);

    /** Hasta qué mensaje leyó, leído de la base (no de una entidad en memoria que {@link #marcarLeido} no actualiza). */
    @Query("SELECT l.ultimoMensajeId FROM LecturaChat l WHERE l.conversacionId = :conversacionId AND l.usuarioId = :usuarioId")
    Optional<Long> ultimoLeido(@Param("conversacionId") Long conversacionId, @Param("usuarioId") Long usuarioId);

    /**
     * H55: marca como leído hasta {@code hasta} en una sola sentencia. Crea la fila si no existe y, si existe, se queda
     * con el mayor de los dos valores. Así dos pedidos a la vez no chocan con {@code uq_lecturas_chat} (antes daba 500)
     * y un pedido atrasado no baja lo que ya se leyó. No limpia el contexto de JPA: el resto de la transacción sigue
     * usando sus entidades (en una misma transacción no se carga una lectura antes de marcarla).
     */
    @Modifying(flushAutomatically = true)
    @Query(value = """
            INSERT INTO lecturas_chat (conversacion_id, usuario_id, ultimo_mensaje_id)
            VALUES (:conversacionId, :usuarioId, :hasta)
            ON DUPLICATE KEY UPDATE ultimo_mensaje_id = GREATEST(ultimo_mensaje_id, :hasta)
            """, nativeQuery = true)
    int marcarLeido(@Param("conversacionId") Long conversacionId, @Param("usuarioId") Long usuarioId,
                    @Param("hasta") long hasta);
}
