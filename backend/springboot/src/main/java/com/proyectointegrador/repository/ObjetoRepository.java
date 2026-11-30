package com.proyectointegrador.repository;

import com.proyectointegrador.entity.EstadoObjeto;
import com.proyectointegrador.entity.Objeto;
import com.proyectointegrador.entity.TipoObjeto;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ObjetoRepository extends JpaRepository<Objeto, Long>, JpaSpecificationExecutor<Objeto> {

    /**
     * Listados con filtros: trae autor, categoría y fotos en una sola consulta. Sin esto cada objeto
     * disparaba consultas aparte (606 objetos = más de 600 consultas por petición).
     */
    @Override
    @EntityGraph(attributePaths = {"usuario", "categoria", "fotos"})
    List<Objeto> findAll(Specification<Objeto> spec, Sort sort);

    @Override
    @EntityGraph(attributePaths = {"usuario", "categoria", "fotos"})
    List<Objeto> findAll(Specification<Objeto> spec);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Objeto o where o.id = :id")
    Optional<Objeto> findByIdForUpdate(@Param("id") Long id);

    List<Objeto> findByCategoriaIdAndEstadoInOrderByFechaPublicacionDescIdDesc(Long categoriaId, List<EstadoObjeto> estados);

    List<Objeto> findByUbicacionContainingIgnoreCaseAndEstadoInOrderByFechaPublicacionDescIdDesc(String ubicacion, List<EstadoObjeto> estados);

    List<Objeto> findByUsuarioIdOrderByFechaPublicacionDesc(Long usuarioId);

    @EntityGraph(attributePaths = {"usuario", "categoria", "fotos"})
    List<Objeto> findByTipoAndCategoriaIdAndEstado(TipoObjeto tipo, Long categoriaId, EstadoObjeto estado);

    /**
     * H53: objetos perdidos que siguen sin resolverse. Se usa la fecha de
     * publicación, no la fecha del hecho, para no recordar publicaciones
     * recién creadas sobre hechos antiguos.
     */
    @EntityGraph(attributePaths = {"usuario"})
    List<Objeto> findByTipoAndEstadoAndFechaRecuperacionIsNullAndFechaPublicacionLessThanEqualOrderById(
            TipoObjeto tipo, EstadoObjeto estado, LocalDateTime limite);

    long countByUsuarioId(Long usuarioId);

    long countByUsuarioIdAndEstado(Long usuarioId, EstadoObjeto estado);

    /** H65 */
    java.util.Optional<Objeto> findByUsuarioIdAndIdCliente(Long usuarioId, String idCliente);
}
