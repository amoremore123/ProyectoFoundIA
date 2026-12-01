package com.proyectointegrador.movil

import android.graphics.Bitmap
import android.graphics.Color
import androidx.core.content.FileProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.proyectointegrador.movil.data.repository.FotografiasLocales
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File

/**
 * M6: la foto elegida se prepara para la búsqueda. Antes fallaba siempre con «No se pudo abrir la fotografía»
 * porque `decodeStream` con `inJustDecodeBounds` devuelve null y el código lo tomaba como un error.
 * Necesita un dispositivo o emulador (BitmapFactory y ContentResolver reales).
 */
@RunWith(AndroidJUnit4::class)
class FotoBusquedaTest {
    private val contexto = InstrumentationRegistry.getInstrumentation().targetContext

    private fun uriDeFoto(nombre: String, formato: Bitmap.CompressFormat): String {
        val carpeta = File(contexto.cacheDir, "capturas").apply { mkdirs() }
        val archivo = File(carpeta, nombre)
        val imagen = Bitmap.createBitmap(1200, 900, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.rgb(40, 90, 200)) }
        archivo.outputStream().use { imagen.compress(formato, 90, it) }
        return FileProvider.getUriForFile(contexto, contexto.packageName + ".capturas", archivo).toString()
    }

    @Test fun unaFotoJpegSePreparaComoDataUrlJpeg() = runBlocking {
        val resultado = FotografiasLocales(contexto).prepararParaBusqueda(uriDeFoto("m6-prueba.jpg", Bitmap.CompressFormat.JPEG))
        assertTrue(resultado.startsWith("data:image/jpeg;base64,"))
        assertTrue(resultado.length > 100)
    }

    @Test fun unaFotoPngTambienSePrepara() = runBlocking {
        val resultado = FotografiasLocales(contexto).prepararParaBusqueda(uriDeFoto("m6-prueba.png", Bitmap.CompressFormat.PNG))
        assertTrue(resultado.startsWith("data:image/jpeg;base64,"))
    }
}
