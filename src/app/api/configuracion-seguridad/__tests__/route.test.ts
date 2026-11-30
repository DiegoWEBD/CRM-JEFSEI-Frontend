// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/headers', async () => {
	const { mockNextHeadersImpl } = await import('@/test/helpers/next-headers')
	return mockNextHeadersImpl
})

import { axiosClient } from '@/infraestructura/axios/axios-client'
import { fijarCookies, limpiarNextHeaders } from '@/test/helpers/next-headers'
import { leerData, simularRed, type RedSimulada } from '@/test/helpers/red-simulada'
import { GET, PUT } from '../route'

function crearRequestPut(body: unknown): Request {
	return new Request('http://crm.test/api/configuracion-seguridad', {
		method: 'PUT',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body),
	})
}

const POLITICA = {
	vigencia_password_valor: 3,
	vigencia_password_unidad: 'MESES',
	actualizado_por: '11.111.111-1',
	actualizado_en: '2026-01-15T00:00:00',
}

let red: RedSimulada

beforeEach(() => {
	limpiarNextHeaders()
	red = simularRed(
		() => ({ status: 200, data: { data: POLITICA } }),
		[axiosClient],
	)
	fijarCookies({ token: 'token-sintetico' })
})

describe('GET /api/configuracion-seguridad — BFF', () => {
	it('devuelve la política de contraseñas del backend', async () => {
		const res = await GET()

		expect(res.status).toBe(200)
		expect((await res.json()).data).toEqual(POLITICA)
		expect(red.buscar(l => l.url.includes('/configuracion-seguridad'))).toBeDefined()
	})
})

describe('PUT /api/configuracion-seguridad — BFF', () => {
	it('reenvía la vigencia al backend', async () => {
		const res = await PUT(
			crearRequestPut({
				vigencia_password_valor: 90,
				vigencia_password_unidad: 'DIAS',
			}),
		)

		expect(res.status).toBe(200)
		const llamada = red.buscar(l => l.url.includes('/configuracion-seguridad'))
		expect(leerData(llamada!)).toEqual({
			vigencia_password_valor: 90,
			vigencia_password_unidad: 'DIAS',
		})
	})

	it('reenvía la desactivación de la vigencia', async () => {
		const res = await PUT(
			crearRequestPut({
				vigencia_password_valor: null,
				vigencia_password_unidad: null,
			}),
		)

		expect(res.status).toBe(200)
		const llamada = red.buscar(l => l.url.includes('/configuracion-seguridad'))
		expect(leerData(llamada!)).toEqual({
			vigencia_password_valor: null,
			vigencia_password_unidad: null,
		})
	})

	it('propaga el status y el error del backend, incluido el codigo', async () => {
		red.restaurar()
		red = simularRed(
			() => ({
				status: 403,
				data: { detail: 'Debes cambiar tu contraseña', codigo: 'CAMBIO_PASSWORD_REQUERIDO' },
			}),
			[axiosClient],
		)

		const res = await PUT(crearRequestPut({}))

		expect(res.status).toBe(403)
		const cuerpo = await res.json()
		expect(cuerpo.error).toBe('Debes cambiar tu contraseña')
		expect(cuerpo.codigo).toBe('CAMBIO_PASSWORD_REQUERIDO')
	})
})
