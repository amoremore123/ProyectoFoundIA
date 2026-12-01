package com.proyectointegrador.movil

import com.proyectointegrador.movil.data.remote.rutaLlevaSesion
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** H72: qué rutas llevan la sesión. Faltaba `/api/auth/firebase-token` y el servidor respondía 401. */
class RutaSesionTest {
    @Test
    fun elTokenDeFirebaseLlevaLaSesion() {
        assertTrue(rutaLlevaSesion("/api/auth/firebase-token"))
    }

    @Test
    fun cerrarSesionSigueLlevandoLaSesion() {
        assertTrue(rutaLlevaSesion("/api/auth/logout"))
        assertTrue(rutaLlevaSesion("/api/auth/logout-all"))
    }

    @Test
    fun iniciarSesionRegistroYRecuperarNoLlevanLaSesion() {
        assertFalse(rutaLlevaSesion("/api/auth/login"))
        assertFalse(rutaLlevaSesion("/api/auth/register"))
        assertFalse(rutaLlevaSesion("/api/auth/verificar"))
        assertFalse(rutaLlevaSesion("/api/auth/recuperar-password"))
        assertFalse(rutaLlevaSesion("/api/legal/documentos"))
    }

    @Test
    fun lasRutasNormalesLlevanLaSesion() {
        assertTrue(rutaLlevaSesion("/api/objetos"))
        assertTrue(rutaLlevaSesion("/api/dispositivos"))
        assertTrue(rutaLlevaSesion("/api/conversaciones"))
    }
}
