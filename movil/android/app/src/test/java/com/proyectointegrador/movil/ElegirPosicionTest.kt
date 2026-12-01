package com.proyectointegrador.movil

import com.proyectointegrador.movil.domain.Coordenadas
import com.proyectointegrador.movil.domain.PosicionCandidata
import com.proyectointegrador.movil.domain.elegirPosicion
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** M4: la ubicación mostrada debe ser la de ahora; una guardada de hace horas suele ser de otro lugar. */
class ElegirPosicionTest {
    private val lima = Coordenadas(-12.0436, -76.9577)
    private val arequipa = Coordenadas(-16.409, -71.5375)

    @Test fun conUnaPosicionNuevaNoSeUsaLaVieja() {
        val r = elegirPosicion(
            frescas = listOf(PosicionCandidata(lima, 15f, 500)),
            ultimas = listOf(PosicionCandidata(arequipa, 5f, 1_000))
        )
        assertEquals(lima, r)
    }

    @Test fun entreVariasNuevasGanaLaDeMenorMargenDeError() {
        val gps = PosicionCandidata(lima, 8f, 300)
        val red = PosicionCandidata(arequipa, 900f, 200)
        assertEquals(lima, elegirPosicion(listOf(red, gps), emptyList()))
    }

    @Test fun bajoTechoSinGpsSirveLaDeLaRedAunqueSeaMenosPrecisa() {
        val r = elegirPosicion(frescas = listOf(PosicionCandidata(lima, 800f, 100)), ultimas = emptyList())
        assertEquals(lima, r)
    }

    @Test fun unaUltimaPosicionRecienteSePuedeUsar() {
        val r = elegirPosicion(frescas = emptyList(), ultimas = listOf(PosicionCandidata(lima, 10f, 60_000)))
        assertEquals(lima, r)
    }

    @Test fun unaUltimaPosicionDeHorasNoSeUsa() {
        val r = elegirPosicion(frescas = emptyList(), ultimas = listOf(PosicionCandidata(arequipa, 5f, 3 * 3_600_000L)))
        assertNull(r)
    }

    @Test fun sinNingunaPosicionNoHayResultado() {
        assertNull(elegirPosicion(emptyList(), emptyList()))
    }

    @Test fun entreVariasGuardadasRecientesGanaLaMasNueva() {
        val r = elegirPosicion(emptyList(), listOf(PosicionCandidata(arequipa, 5f, 100_000), PosicionCandidata(lima, 50f, 20_000)))
        assertEquals(lima, r)
    }
}
