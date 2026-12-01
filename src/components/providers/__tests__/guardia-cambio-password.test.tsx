import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import GuardiaCambioPassword from '@/components/providers/guardia-cambio-password'
import { renderConSesion } from '@/test/helpers/render-con-sesion'
import { payloadSesion } from '@/test/fixtures/sesion'

let reemplazar: ReturnType<typeof vi.fn>
let restaurarUbicacion: () => void

function instalarUbicacionFalsa(pathname = '/personal', search = '') {
	reemplazar = vi.fn()
	const original = window.location
	Object.defineProperty(window, 'location', {
		configurable: true,
		writable: true,
		value: { ...original, pathname, search, replace: reemplazar },
	})
	restaurarUbicacion = () =>
		Object.defineProperty(window, 'location', {
			configurable: true,
			writable: true,
			value: original,
		})
}

beforeEach(() => {
	vi.clearAllMocks()
	restaurarUbicacion = () => {}
})

afterEach(() => {
	restaurarUbicacion()
})

describe('GuardiaCambioPassword — redirección a /cambiar-password', () => {
	it('no redirige cuando el usuario no tiene el cambio pendiente', async () => {
		instalarUbicacionFalsa()

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)

		expect(reemplazar).not.toHaveBeenCalled()
	})

	it('redirige a /cambiar-password cuando la flag está marcada en la sesión', async () => {
		instalarUbicacionFalsa('/personal')

		await renderConSesion(
			payloadSesion({ requiere_cambio_password: true }),
			<GuardiaCambioPassword />,
		)

		expect(reemplazar).toHaveBeenCalledWith('/cambiar-password?next=%2Fpersonal')
	})

	it('conserva el query actual en ?next=', async () => {
		instalarUbicacionFalsa('/prospectos', '?filtro=pendientes')

		await renderConSesion(
			payloadSesion({ requiere_cambio_password: true }),
			<GuardiaCambioPassword />,
		)

		expect(reemplazar).toHaveBeenCalledWith(
			`/cambiar-password?next=${encodeURIComponent('/prospectos?filtro=pendientes')}`,
		)
	})

	it('redirige también cuando el backend bloquea una acción con 403', async () => {
		instalarUbicacionFalsa('/personal')

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)
		expect(reemplazar).not.toHaveBeenCalled()

		act(() => {
			window.dispatchEvent(new Event('password-change-required'))
		})

		expect(reemplazar).toHaveBeenCalledWith('/cambiar-password?next=%2Fpersonal')
	})

	it('no redirige si ya está en la pantalla de cambio de contraseña', async () => {
		instalarUbicacionFalsa('/cambiar-password')

		await renderConSesion(
			payloadSesion({ requiere_cambio_password: true }),
			<GuardiaCambioPassword />,
		)

		act(() => {
			window.dispatchEvent(new Event('password-change-required'))
		})

		expect(reemplazar).not.toHaveBeenCalled()
	})
})

describe('GuardiaCambioPassword — salida de /cambiar-password sin cambio pendiente', () => {
	it('redirige a /perfil cuando el cambio deja de estar pendiente', async () => {
		instalarUbicacionFalsa('/cambiar-password')

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)

		expect(reemplazar).toHaveBeenCalledWith('/perfil')
	})

	it('respeta el ?next= de la pantalla cuando es seguro', async () => {
		instalarUbicacionFalsa('/cambiar-password', '?next=%2Fprospectos')

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)

		expect(reemplazar).toHaveBeenCalledWith('/prospectos')
	})

	it('con ?next= inseguro va a /perfil', async () => {
		instalarUbicacionFalsa('/cambiar-password', '?next=%2F%2Fevil.example')

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)

		expect(reemplazar).toHaveBeenCalledWith('/perfil')
	})

	it('sin sesión no redirige: del acceso se encarga el proxy', async () => {
		instalarUbicacionFalsa('/cambiar-password')

		await renderConSesion(null, <GuardiaCambioPassword />)

		expect(reemplazar).not.toHaveBeenCalled()
	})
})
