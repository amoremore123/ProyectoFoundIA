package com.proyectointegrador.movil

import com.proyectointegrador.movil.ui.viewmodel.CargaViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test

/** M5: «Mis publicaciones» debe renovarse al volver de editar, sin vaciar la lista ni perderla si falla la red. */
@OptIn(ExperimentalCoroutinesApi::class)
class RefrescarAlVolverTest {
    @Before fun antes() { Dispatchers.setMain(UnconfinedTestDispatcher()) }
    @After fun despues() { Dispatchers.resetMain() }

    @Test fun alVolverVuelveAPedirLosDatosYMuestraLosNuevos() = runBlocking {
        var version = 1
        val vm = CargaViewModel { "nombre v$version" }
        assertEquals("nombre v1", vm.estado.value.datos)
        version = 2
        vm.refrescarAlVolver()
        assertEquals("nombre v2", vm.estado.value.datos)
    }

    @Test fun siFallaLaRenovacionConservaLosDatosQueYaSeVeian() = runBlocking {
        var falla = false
        val vm = CargaViewModel { if (falla) throw IllegalStateException("sin red") else "lista" }
        falla = true
        vm.refrescarAlVolver()
        assertEquals("lista", vm.estado.value.datos)
        assertEquals(null, vm.estado.value.error)
    }
}
