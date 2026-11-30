package com.proyectointegrador.movil

import com.google.gson.Gson
import com.proyectointegrador.movil.domain.avisoTrasBloqueo
import com.proyectointegrador.movil.domain.puedeDesbloquear
import com.proyectointegrador.movil.domain.textoBloqueo
import com.proyectointegrador.movil.model.Conversacion
import com.proyectointegrador.movil.model.MensajesRespuesta
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** H56: «Desbloquear» solo para quien bloqueó (contrato docs/api/sprint4-h55.md, `bloqueadaPorMi`). */
class BloqueoChatTest {
    @Test fun sinBloqueoNoHayNadaQueDesbloquear() {
        assertFalse(puedeDesbloquear(bloqueada = false, bloqueadaPorMi = false))
        assertFalse(puedeDesbloquear(bloqueada = false, bloqueadaPorMi = null))
    }

    @Test fun soloQuienBloqueoPuedeDesbloquear() {
        assertTrue(puedeDesbloquear(bloqueada = true, bloqueadaPorMi = true))
        assertFalse(puedeDesbloquear(bloqueada = true, bloqueadaPorMi = false))
    }

    @Test fun conUnServidorQueNoLoDiceSeActuaComoAntes() {
        assertTrue(puedeDesbloquear(bloqueada = true, bloqueadaPorMi = null))
    }

    @Test fun aLaPersonaBloqueadaNoSeLeDiceQuienBloqueo() {
        val texto = textoBloqueo(false)
        assertEquals("No puedes enviar mensajes en esta conversación.", texto)
        assertFalse(texto.contains("Bloqueaste", ignoreCase = true))
        assertTrue(textoBloqueo(true).startsWith("Bloqueaste"))
    }

    @Test fun alDesbloquearSiLaOtraPersonaTambienBloqueoSeAvisa() {
        assertEquals("Bloqueaste esta conversación.", avisoTrasBloqueo(activar = true, sigueBloqueada = true))
        assertEquals("Desbloqueaste esta conversación.", avisoTrasBloqueo(activar = false, sigueBloqueada = false))
        assertTrue(avisoTrasBloqueo(activar = false, sigueBloqueada = true).contains("la otra persona también bloqueó"))
    }

    @Test fun elJsonDelServidorNuevoYDelViejoSeLeenBien() {
        val nuevo = Gson().fromJson(
            """{"id":9,"tipo":"ENTRE_USUARIOS","objetoId":3,"estado":"ABIERTA","soloLectura":false,"bloqueada":true,"bloqueadaPorMi":false,"sinLeer":0}""",
            Conversacion::class.java
        )
        assertEquals(false, nuevo.bloqueadaPorMi)
        val viejo = Gson().fromJson(
            """{"id":9,"tipo":"ENTRE_USUARIOS","objetoId":3,"estado":"ABIERTA","soloLectura":false,"bloqueada":true,"sinLeer":0}""",
            Conversacion::class.java
        )
        assertNull(viejo.bloqueadaPorMi)
        val mensajes = Gson().fromJson(
            """{"mensajes":[],"ultimoId":0,"soloLectura":false,"bloqueada":true,"bloqueadaPorMi":true}""",
            MensajesRespuesta::class.java
        )
        assertEquals(true, mensajes.bloqueadaPorMi)
    }
}
