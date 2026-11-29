package com.proyectointegrador.movil.data.remote

import com.proyectointegrador.movil.data.session.Sesion
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

/**
 * Las rutas públicas de autenticación (iniciar sesión, registro, recuperar contraseña) y las legales no llevan la
 * sesión. Cerrar sesión y pedir el token de Firebase (H72) sí la necesitan: sin ella el servidor responde 401.
 */
internal fun rutaLlevaSesion(ruta: String): Boolean {
    val necesitaSesion = ruta == "/api/auth/logout" || ruta == "/api/auth/logout-all" || ruta == "/api/auth/firebase-token"
    return necesitaSesion || !(ruta.startsWith("/api/auth/") || ruta.startsWith("/api/legal/"))
}

object RetrofitClient {

    /** En el emulador, el host de la maquina es 10.0.2.2. */
    val BASE_URL: String = com.proyectointegrador.movil.BuildConfig.API_URL

    private val okHttpClient: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .addInterceptor { cadena ->
                val solicitud=cadena.request()
                val ruta = solicitud.url.encodedPath
                val token = Sesion.actual.takeIf { rutaLlevaSesion(ruta) }
                val respuesta=cadena.proceed(solicitud.newBuilder().apply {
                    if(token != null) header("Authorization","Bearer $token")
                }.build())
                if(respuesta.code == 401 && token != null) Sesion.cerrar(token, "La sesión ya no es válida. Inicia sesión otra vez.")
                respuesta
            }
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(20, TimeUnit.SECONDS)
            .writeTimeout(20, TimeUnit.SECONDS)
            .build()
    }

    val api: ApiService by lazy {
        Retrofit.Builder()
            .baseUrl(BASE_URL)
            .client(okHttpClient)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(ApiService::class.java)
    }

    val biblioteca: BibliotecaApi by lazy {
        Retrofit.Builder()
            .baseUrl(com.proyectointegrador.movil.BuildConfig.ADMIN_API_URL)
            .client(okHttpClient)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(BibliotecaApi::class.java)
    }

    /** Convierte rutas relativas ("/uploads/...") a URL absolutas. */
    fun urlAbsoluta(url: String?): String? {
        if (url.isNullOrBlank()) return null
        if (url.startsWith("http://") || url.startsWith("https://")) return url
        return BASE_URL.trimEnd('/') + if (url.startsWith("/")) url else "/$url"
    }
}
