package com.proyectointegrador.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.proyectointegrador.exception.ApiError;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.function.LongSupplier;

/**
 * H70: mientras el panel restaura una versión anterior (restauración SOLICITADA o EN_PROCESO), la API
 * rechaza las escrituras con 503: lo que se escribiera se perdería al reemplazar la base. Las lecturas y el
 * inicio de sesión siguen. Si la base no responde y hubo mantenimiento hace poco (la restauración la
 * reemplaza unos segundos), también responde 503. Y como al cargar la versión la tabla {@code restauraciones}
 * es la vieja hasta que el script devuelve el historial, se sigue en 503 hasta ver terminada la restauración
 * que estaba en curso (probado el 29/11/2026: sin esto, una escritura entraba a mitad de la restauración).
 */
@Component
public class ModoMantenimientoFiltro extends OncePerRequestFilter {

    static final String MENSAJE = "FoundIA está restaurando una versión anterior de los datos. Intenta de nuevo en unos minutos.";
    private static final Set<String> ESCRITURAS = Set.of("POST", "PUT", "PATCH", "DELETE");
    private static final long VIGENCIA_MS = 2_000;
    private static final long RECUERDA_MANTENIMIENTO_MS = 120_000;
    /** Tope para esperar el fin de una restauración que dejó de verse en la tabla. */
    private static final long ESPERA_FIN_MS = 600_000;
    private static final Set<String> TERMINADAS = Set.of("COMPLETADA", "FALLIDA");

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final LongSupplier reloj;
    private volatile long consultadoEn = Long.MIN_VALUE / 2;
    private volatile boolean enMantenimiento;
    private volatile long ultimoMantenimiento = Long.MIN_VALUE / 2;
    /** Id de la última restauración que se vio en curso; se olvida al verla terminada. */
    private volatile Long restauracionVista;

    @org.springframework.beans.factory.annotation.Autowired
    public ModoMantenimientoFiltro(JdbcTemplate jdbc, ObjectMapper json) {
        this(jdbc, json, System::currentTimeMillis);
    }

    ModoMantenimientoFiltro(JdbcTemplate jdbc, ObjectMapper json, LongSupplier reloj) {
        this.jdbc = jdbc;
        this.json = json;
        this.reloj = reloj;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String ruta = request.getRequestURI();
        return !ESCRITURAS.contains(request.getMethod()) || !ruta.startsWith("/api/")
                || ruta.equals("/api/auth/login");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!hayMantenimiento()) {
            chain.doFilter(request, response);
            return;
        }
        response.setStatus(HttpStatus.SERVICE_UNAVAILABLE.value());
        response.setHeader("Retry-After", "60");
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        json.writeValue(response.getOutputStream(),
                ApiError.of(HttpStatus.SERVICE_UNAVAILABLE, MENSAJE, request.getRequestURI()));
    }

    boolean hayMantenimiento() {
        long ahora = reloj.getAsLong();
        if (ahora - consultadoEn < VIGENCIA_MS) return enMantenimiento;
        boolean valor;
        try {
            List<Long> abiertas = jdbc.queryForList("SELECT id FROM restauraciones WHERE modo = 'APLICADA' "
                    + "AND estado IN ('SOLICITADA', 'EN_PROCESO') ORDER BY id DESC", Long.class);
            if (!abiertas.isEmpty()) {
                restauracionVista = abiertas.get(0);
                ultimoMantenimiento = ahora;
                valor = true;
            } else {
                valor = esperandoQueTermine(ahora);
            }
        } catch (DataAccessException sinTablaOSinBase) {
            // Sin la tabla (base sin H70) no hay restauraciones; durante el reemplazo, sí puede faltar unos segundos
            valor = ahora - ultimoMantenimiento < RECUERDA_MANTENIMIENTO_MS;
            if (valor) ultimoMantenimiento = ahora;
        }
        enMantenimiento = valor;
        consultadoEn = ahora;
        return valor;
    }

    /**
     * Ninguna restauración figura en curso. Si antes se vio una, la tabla puede ser todavía la de la versión que se
     * está cargando (el script devuelve el historial unos segundos después): se sigue en mantenimiento hasta ver esa
     * restauración COMPLETADA o FALLIDA, con un tope por si nunca vuelve.
     */
    private boolean esperandoQueTermine(long ahora) {
        Long vista = restauracionVista;
        if (vista == null) return false;
        List<String> estado = jdbc.queryForList("SELECT estado FROM restauraciones WHERE id = ?", String.class, vista);
        boolean terminada = !estado.isEmpty() && TERMINADAS.contains(estado.get(0));
        if (terminada || ahora - ultimoMantenimiento >= ESPERA_FIN_MS) {
            restauracionVista = null;
            return false;
        }
        return true;
    }
}
