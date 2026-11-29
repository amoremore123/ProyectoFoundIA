package com.proyectointegrador.service;

import com.proyectointegrador.entity.Conversacion;
import com.proyectointegrador.entity.MensajeChat;
import com.proyectointegrador.entity.Rol;
import com.proyectointegrador.entity.TipoConversacion;
import com.proyectointegrador.entity.Usuario;
import com.proyectointegrador.repository.LecturaChatRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * H55: marcar una conversación como leída cuando llegan varios pedidos a la vez (la web y el panel consultan cada
 * pocos segundos). Antes, buscar la lectura y luego crearla respondía 500 por la restricción única
 * {@code uq_lecturas_chat}, y un pedido lento podía bajar el último mensaje leído. Esta clase no es
 * {@code @Transactional}: cada pedido corre en su propia transacción, como en la API real.
 */
@DisplayName("H55 - marcar como leída con pedidos simultáneos")
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:foundia_lectura_concurrente;MODE=MySQL;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.main.banner-mode=off",
        "logging.level.root=WARN"
})
class LecturaChatConcurrenteIntegrationTest {

    private static final int PEDIDOS = 8;
    private static final int RONDAS = 10;

    @Autowired private ChatService chat;
    @Autowired private LecturaChatRepository lecturas;
    @Autowired private TransactionTemplate tx;
    @Autowired private EntityManager em;
    @Autowired private JdbcTemplate jdbc;

    private record Datos(Long conversacionId, Long usuarioId, Long ultimoMensajeId) {
    }

    private Datos conversacionConMensajes() {
        return tx.execute(estado -> {
            Usuario a = usuario("Ana");
            Usuario b = usuario("Beto");
            Conversacion c = new Conversacion();
            c.setTipo(TipoConversacion.ENTRE_USUARIOS);
            c.setUsuarioA(a);
            c.setUsuarioB(b);
            em.persist(c);
            Long ultimo = null;
            for (int i = 1; i <= 3; i++) {
                MensajeChat m = new MensajeChat();
                m.setConversacion(c);
                m.setAutor(b);
                m.setTexto("Mensaje " + i);
                m.setEnviadoEn(LocalDateTime.now());
                em.persist(m);
                em.flush();
                ultimo = m.getId();
            }
            return new Datos(c.getId(), a.getId(), ultimo);
        });
    }

    private Usuario usuario(String nombre) {
        Usuario u = new Usuario();
        u.setNombre(nombre);
        u.setApellido("Prueba");
        u.setCorreo(nombre.toLowerCase() + "-" + UUID.randomUUID() + "@prueba.invalid");
        u.setPassword("no-se-utiliza");
        u.setVerificado(true);
        u.setRol(Rol.USUARIO);
        em.persist(u);
        return u;
    }

    @Test
    void variosPedidosALaVezNoFallanYDejanUnaSolaLectura() throws Exception {
        ExecutorService hilos = Executors.newFixedThreadPool(PEDIDOS);
        try {
            for (int ronda = 0; ronda < RONDAS; ronda++) {
                Datos d = conversacionConMensajes();
                CountDownLatch salida = new CountDownLatch(1);
                List<Throwable> errores = Collections.synchronizedList(new ArrayList<>());
                List<java.util.concurrent.Future<?>> tareas = new ArrayList<>();
                for (int i = 0; i < PEDIDOS; i++) {
                    tareas.add(hilos.submit(() -> {
                        try {
                            salida.await();
                            chat.marcarLeida(d.conversacionId(), d.usuarioId());
                        } catch (Throwable e) {
                            errores.add(e);
                        }
                    }));
                }
                salida.countDown();
                for (var t : tareas) {
                    t.get(30, TimeUnit.SECONDS);
                }

                assertThat(errores).as("ronda %d", ronda).isEmpty();
                Integer filas = jdbc.queryForObject(
                        "SELECT COUNT(*) FROM lecturas_chat WHERE conversacion_id = ? AND usuario_id = ?",
                        Integer.class, d.conversacionId(), d.usuarioId());
                assertThat(filas).isEqualTo(1);
                assertThat(lecturas.findByConversacionIdAndUsuarioId(d.conversacionId(), d.usuarioId()))
                        .get().extracting(l -> l.getUltimoMensajeId()).isEqualTo(d.ultimoMensajeId());
            }
        } finally {
            hilos.shutdownNow();
        }
    }

    @Test
    void unPedidoAtrasadoNoBajaLoYaLeido() {
        Datos d = conversacionConMensajes();
        tx.executeWithoutResult(e -> lecturas.marcarLeido(d.conversacionId(), d.usuarioId(), d.ultimoMensajeId()));
        tx.executeWithoutResult(e -> lecturas.marcarLeido(d.conversacionId(), d.usuarioId(), d.ultimoMensajeId() - 2));
        assertThat(lecturas.findByConversacionIdAndUsuarioId(d.conversacionId(), d.usuarioId()))
                .get().extracting(l -> l.getUltimoMensajeId()).isEqualTo(d.ultimoMensajeId());
    }
}
