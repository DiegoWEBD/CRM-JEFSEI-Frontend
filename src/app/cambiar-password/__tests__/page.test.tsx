import type { ReactElement } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { payloadSesion } from '@/test/fixtures/sesion'

const obtenerSesionCompleta = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
	redirect: (destino: string) => {
		throw new Error(`REDIRECCION_A:${destino}`)
	},
}))

vi.mock('@/lib/auth', () => ({ obtenerSesionCompleta }))

vi.mock('../cambiar-password-client', () => ({ default: () => null }))

import CambiarPasswordPage from '../page'

function ejecutar(next?: string | string[]) {
	return CambiarPasswordPage({ searchParams: Promise.resolve({ next }) })
}

describe('CambiarPasswordPage — acceso a la pantalla de cambio obligatorio', () => {
	beforeEach(() => {
		obtenerSesionCompleta.mockReset()
	})

	it('sin sesión redirige a /login', async () => {
		obtenerSesionCompleta.mockResolvedValue(null)

		await expect(ejecutar()).rejects.toThrow('REDIRECCION_A:/login')
	})

	it('sin cambio pendiente redirige a /perfil', async () => {
		obtenerSesionCompleta.mockResolvedValue(payloadSesion())

		await expect(ejecutar()).rejects.toThrow('REDIRECCION_A:/perfil')
	})

	it('sin cambio pendiente respeta ?next= seguro', async () => {
		obtenerSesionCompleta.mockResolvedValue(payloadSesion())

		await expect(ejecutar('/prospectos?estado=nuevo')).rejects.toThrow(
			'REDIRECCION_A:/prospectos?estado=nuevo',
		)
	})

	it('sin cambio pendiente descarta ?next= inseguro y va a /perfil', async () => {
		obtenerSesionCompleta.mockResolvedValue(payloadSesion())

		await expect(ejecutar('//evil.example/robar')).rejects.toThrow(
			'REDIRECCION_A:/perfil',
		)
	})

	it('con cambio pendiente renderiza el formulario', async () => {
		obtenerSesionCompleta.mockResolvedValue(
			payloadSesion({ requiere_cambio_password: true }),
		)

		const elemento = (await ejecutar('/prospectos')) as ReactElement

		expect(elemento.props).toMatchObject({
			rut: '11.111.111-1',
			next: '/prospectos',
		})
	})

	it('normaliza un ?next= repetido quedándose con el primero', async () => {
		obtenerSesionCompleta.mockResolvedValue(
			payloadSesion({ requiere_cambio_password: true }),
		)

		const elemento = (await ejecutar(['/prospectos', '/polizas'])) as ReactElement

		expect(elemento.props).toMatchObject({ next: '/prospectos' })
	})
})
