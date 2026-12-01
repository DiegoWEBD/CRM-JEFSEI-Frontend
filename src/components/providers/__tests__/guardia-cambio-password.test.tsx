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

/** Destino absoluto que navega el guardia: se ancla al origen de la página. */
function absoluta(ruta: string): string {
	return new URL(ruta, window.location.origin).href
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

		expect(reemplazar).toHaveBeenCalledWith(
			absoluta('/cambiar-password?next=%2Fpersonal'),
		)
	})

	it('conserva el query actual en ?next=', async () => {
		instalarUbicacionFalsa('/prospectos', '?filtro=pendientes')

		await renderConSesion(
			payloadSesion({ requiere_cambio_password: true }),
			<GuardiaCambioPassword />,
		)

		expect(reemplazar).toHaveBeenCalledWith(
			absoluta(
				`/cambiar-password?next=${encodeURIComponent('/prospectos?filtro=pendientes')}`,
			),
		)
	})

	it('redirige también cuando el backend bloquea una acción con 403', async () => {
		instalarUbicacionFalsa('/personal')

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)
		expect(reemplazar).not.toHaveBeenCalled()

		act(() => {
			window.dispatchEvent(new Event('password-change-required'))
		})

		expect(reemplazar).toHaveBeenCalledWith(
			absoluta('/cambiar-password?next=%2Fpersonal'),
		)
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

		expect(reemplazar).toHaveBeenCalledWith(absoluta('/perfil'))
	})

	it('respeta el ?next= de la pantalla cuando es seguro', async () => {
		instalarUbicacionFalsa('/cambiar-password', '?next=%2Fprospectos')

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)

		expect(reemplazar).toHaveBeenCalledWith(absoluta('/prospectos'))
	})

	it('con ?next= inseguro va a /perfil', async () => {
		instalarUbicacionFalsa('/cambiar-password', '?next=%2F%2Fevil.example')

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)

		expect(reemplazar).toHaveBeenCalledWith(absoluta('/perfil'))
	})

	it('sin sesión no redirige: del acceso se encarga el proxy', async () => {
		instalarUbicacionFalsa('/cambiar-password')

		await renderConSesion(null, <GuardiaCambioPassword />)

		expect(reemplazar).not.toHaveBeenCalled()
	})
})

describe('GuardiaCambioPassword — sanitización del destino de navegación', () => {
	// El destino puede venir del parámetro `?next=` de la URL. Se resuelve contra
	// el origen de la página y solo se navega si el resultado sigue en él.
	// Estos casos van más allá de `destinoSeguro` (p. ej. los tabuladores y los
	// saltos de línea que el navegador elimina al resolver la URL).
	it('con ?next= que usa un tabulador para escapar del origen va a /perfil', async () => {
		instalarUbicacionFalsa('/cambiar-password', '?next=%2F%09%2F%2Fevil.example')

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)

		expect(reemplazar).toHaveBeenCalledWith(absoluta('/perfil'))
	})

	it('con ?next= que usa un salto de línea para escapar del origen va a /perfil', async () => {
		instalarUbicacionFalsa(
			'/cambiar-password',
			'?next=%2F%0A%2F%2Fevil.example',
		)

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)

		expect(reemplazar).toHaveBeenCalledWith(absoluta('/perfil'))
	})

	it('con ?next= absoluto a otro origen no navega', async () => {
		instalarUbicacionFalsa(
			'/cambiar-password',
			'?next=https%3A%2F%2Fevil.example%2Frobar',
		)

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)

		expect(reemplazar).toHaveBeenCalledWith(absoluta('/perfil'))
	})

	it('navega siempre dentro del origen de la página', async () => {
		instalarUbicacionFalsa('/cambiar-password', '?next=%2Fprospectos')

		await renderConSesion(payloadSesion(), <GuardiaCambioPassword />)

		const destino = reemplazar.mock.calls[0]?.[0] as string
		expect(new URL(destino).origin).toBe(window.location.origin)
	})
})
