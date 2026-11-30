'use client'

import { useEffect } from 'react'
import { useUserSession } from '@/hooks/auth/use-user-session'
import {
	RUTA_CAMBIO_PASSWORD,
	urlCambioPasswordConDestino,
} from '@/lib/rutas'

function redirigirACambioPassword() {
	const { pathname, search } = window.location
	if (pathname === RUTA_CAMBIO_PASSWORD) return
	// nosemgrep: javascript.browser.security.open-redirect
	// Falso positivo: urlCambioPasswordConDestino() arma el destino con la ruta
	// actual validada (solo rutas internas, ver src/lib/rutas.ts).
	window.location.replace(urlCambioPasswordConDestino(pathname, search))
}

/**
 * Redirige a la pantalla dedicada /cambiar-password cuando el usuario tiene
 * el cambio de contraseña pendiente (flag forzada por un administrador o
 * contraseña vencida por la política).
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

	return null
}
