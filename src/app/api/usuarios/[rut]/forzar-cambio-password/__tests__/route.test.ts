// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/headers', async () => {
	const { mockNextHeadersImpl } = await import('@/test/helpers/next-headers')
	return mockNextHeadersImpl
})

import { axiosClient } from '@/infraestructura/axios/axios-client'
import { fijarCookies, limpiarNextHeaders } from '@/test/helpers/next-headers'
import { leerData, simularRed, type RedSimulada } from '@/test/helpers/red-simulada'
import { POST } from '../route'

function crearRequest(body: unknown): Request {
	return new Request('http://crm.test/api/usuarios/11.111.111-1/forzar-cambio-password', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body),
	})
}

const PROPS = { params: Promise.resolve({ rut: '11.111.111-1' }) }

let red: RedSimulada

beforeEach(() => {
	limpiarNextHeaders()
	red = simularRed(() => ({ status: 200, data: { message: 'ok' } }), [axiosClient])
	fijarCookies({ token: 'token-sintetico' })
})

describe('POST /api/usuarios/[rut]/forzar-cambio-password — BFF', () => {
	it('reenvía la obligación al backend con el RUT de la ruta', async () => {
		const res = await POST(crearRequest({ obligatorio: true }), PROPS)

		expect(res.status).toBe(200)
		const llamada = red.buscar(l =>
			l.url.includes('/usuarios/11.111.111-1/forzar-cambio-password'),
		)
		expect(llamada).toBeDefined()
		expect(leerData(llamada!)).toEqual({ obligatorio: true })
	})

	it('reenvía la acción de quitar la obligación', async () => {
		const res = await POST(crearRequest({ obligatorio: false }), PROPS)

		expect(res.status).toBe(200)
		const llamada = red.buscar(l =>
			l.url.includes('/usuarios/11.111.111-1/forzar-cambio-password'),
		)
		expect(leerData(llamada!)).toEqual({ obligatorio: false })
	})

	it('propaga el status y el mensaje de error del backend', async () => {
		red.restaurar()
		red = simularRed(
			() => ({ status: 403, data: { detail: 'Usuario no autorizado' } }),
			[axiosClient],
		)

		const res = await POST(crearRequest({ obligatorio: true }), PROPS)

		expect(res.status).toBe(403)
		expect((await res.json()).error).toBe('Usuario no autorizado')
	})
})
