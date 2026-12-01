'use client'

import { useEffect } from 'react'
import { useUserSession } from '@/hooks/auth/use-user-session'
import {
	RUTA_CAMBIO_PASSWORD,
	destinoSinCambioPendiente,
	urlCambioPasswordConDestino,
} from '@/lib/rutas'

/**
 * Navegación absoluta anclada al origen de la página.
 *
 * El destino puede venir del parámetro `?next=` de la URL, así que se resuelve
 * contra el origen actual y solo se navega si el resultado sigue en él. Cualquier
 * intento de salir del sitio (origen distinto) se descarta sin navegar: el
 * destino nunca controla el `location` del navegador.
 */
function navegarAMismoOrigen(destino: string) {
	const origen = window.location.origin
	const url = new URL(destino, origen)
	if (url.origin !== origen) return
	window.location.replace(url.href)
}

function redirigirACambioPassword() {
	const { pathname, search } = window.location
	if (pathname === RUTA_CAMBIO_PASSWORD) return
	navegarAMismoOrigen(urlCambioPasswordConDestino(pathname, search))
}

function redirigirDesdeCambioPassword() {
	const next = new URLSearchParams(window.location.search).get('next')
	navegarAMismoOrigen(destinoSinCambioPendiente(next))
}

/**
 * Redirige a la pantalla dedicada /cambiar-password cuando el usuario tiene
 * el cambio de contraseña pendiente (flag forzada por un administrador o
 * contraseña vencida por la política), y la abandona hacia `?next=` o
 * /perfil cuando el cambio deja de estar pendiente estando en ella: la
 * pantalla es exclusiva del cambio obligatorio.
 *
 * El backend ya bloquea todas las acciones del usuario con el 403
 * `CAMBIO_PASSWORD_REQUERIDO` y el layout redirige en los page loads; esta
 * guardia cubre los cambios en caliente (la sesión se refresca al llegar el
 * 403, o ya viene marcada en el payload).
 */
export default function GuardiaCambioPassword() {
	const { usuario } = useUserSession()

	useEffect(() => {
		function onPasswordChangeRequired() {
			redirigirACambioPassword()
		}

		window.addEventListener('password-change-required', onPasswordChangeRequired)
		return () =>
			window.removeEventListener(
				'password-change-required',
				onPasswordChangeRequired,
			)
	}, [])

	useEffect(() => {
		if (usuario?.requiere_cambio_password) {
			redirigirACambioPassword()
		}
	}, [usuario?.requiere_cambio_password])

	useEffect(() => {
		if (
			usuario &&
			!usuario.requiere_cambio_password &&
			window.location.pathname === RUTA_CAMBIO_PASSWORD
		) {
			redirigirDesdeCambioPassword()
		}
	}, [usuario])

	return null
}
