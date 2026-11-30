package com.proyectointegrador.movil.domain

import com.proyectointegrador.movil.model.MensajeChat

const val MAXIMO_MENSAJE_CHAT = 1000

/** Devuelve el motivo por el que no se puede enviar el texto, o null si es válido. */
fun errorMensajeChat(texto: String): String? = when {
    texto.isBlank() -> "Escribe un mensaje."
    texto.trim().length > MAXIMO_MENSAJE_CHAT -> "El mensaje no puede pasar de $MAXIMO_MENSAJE_CHAT caracteres."
    else -> null
}

/** Junta lo ya mostrado con lo recién recibido sin duplicar ni desordenar (el sondeo y el envío pueden traer el mismo mensaje). */
fun fusionarMensajes(actuales: List<MensajeChat>, nuevos: List<MensajeChat>): List<MensajeChat> =
    (actuales + nuevos).associateBy { it.id }.values.sortedBy { it.id }

fun textoSinLeer(cantidad: Long): String? = when {
    cantidad <= 0 -> null
    cantidad > 99 -> "99+"
    else -> cantidad.toString()
}

/**
 * H56: solo quien bloqueó ve «Desbloquear»; `DELETE …/bloqueo` quita solo el bloqueo propio. Un servidor que todavía no manda
 * `bloqueadaPorMi` (null) se trata como antes.
 */
fun puedeDesbloquear(bloqueada: Boolean, bloqueadaPorMi: Boolean?): Boolean = bloqueada && bloqueadaPorMi != false

/** Mensaje tras bloquear o desbloquear: si al desbloquear sigue bloqueada, es porque la otra persona también bloqueó. */
fun avisoTrasBloqueo(activar: Boolean, sigueBloqueada: Boolean): String = when {
    activar -> "Bloqueaste esta conversación."
    sigueBloqueada -> "Desbloqueaste, pero la otra persona también bloqueó esta conversación."
    else -> "Desbloqueaste esta conversación."
}

/** Aviso bajo la conversación bloqueada. A quien fue bloqueado no se le dice quién bloqueó. */
fun textoBloqueo(bloqueadaPorMi: Boolean?): String = when (bloqueadaPorMi) {
    true -> "Bloqueaste esta conversación. No se pueden enviar mensajes."
    false -> "No puedes enviar mensajes en esta conversación."
    null -> "Hay un bloqueo en esta conversación. No se pueden enviar mensajes."
}
