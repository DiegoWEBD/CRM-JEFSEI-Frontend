// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/headers', async () => {
	const { mockNextHeadersImpl } = await import('@/test/helpers/next-headers')
	return mockNextHeadersImpl
})

vi.mock('@/aplicacion/auth/use-cases/obtener-usuario-actual', () => ({
	obtenerUsuarioActual: vi.fn(),
}))

import {
	fijarCookies,
	limpiarNextHeaders,
} from '@/test/helpers/next-headers'
import { obtenerUsuarioActual } from '@/aplicacion/auth/use-cases/obtener-usuario-actual'
import type { TokenPayload } from '@/dtos/token-payload'
import { codificarJwt, payloadSesion, tokenSesion, TOKEN_MALFORMADO } from '@/test/fixtures/sesion'
import { GET } from '../route'

const obtenerUsuarioActualMock = vi.mocked(obtenerUsuarioActual)

/** Respuesta exitosa de GET /auth/me (roles y permisos frescos desde BD). */
const REMOTO_OK = {
	estado: 'ok' as const,
	datos: {
		rut: '55.555.555-5',
		nombre: 'Nombre Desde BD',
		roles: [
			{ codigo: 'GERENTE_GENERAL', nombre: 'Gerente General' },
			{ codigo: 'AUDITOR', nombre: 'Auditor' },
		],
		permisos: ['CANCELAR_POLIZA', 'VER_PLAN_PAGO_GLOBAL'],
		requiere_cambio_password: false,
	},
}

beforeEach(() => {
	limpiarNextHeaders()
	obtenerUsuarioActualMock.mockReset()
	obtenerUsuarioActualMock.mockResolvedValue(REMOTO_OK)
})

describe('GET /api/auth/get-session — qué considera una sesión válida', () => {
	it('responde 401 cuando no hay cookie de access token', async () => {
		const res = await GET()

		expect(res.status).toBe(401)
		expect((await res.json()).error).toBe('Usuario no autenticado')
	})

	it('responde 401 cuando el token ya venció, sin darlo por válido', async () => {
		fijarCookies({ token: tokenSesion({ enSegundos: -60 }) })

		const res = await GET()

		expect(res.status).toBe(401)
	})

	it('responde 401 ante un token ilegible, sin propagar el error interno', async () => {
		fijarCookies({ token: TOKEN_MALFORMADO })

		const res = await GET()

		expect(res.status).toBe(401)
		const body = await res.json()
		expect(Object.keys(body)).toEqual(['error'])
		expect(JSON.stringify(body)).not.toContain('SyntaxError')
		expect(JSON.stringify(body)).not.toHaveProperty('stack')
	})

	it('responde 401 cuando el backend rechaza la sesión (revocada), aunque el JWT no haya expirado', async () => {
		fijarCookies({ token: tokenSesion() })
		obtenerUsuarioActualMock.mockResolvedValue({ estado: 'no_autenticado' })

		const res = await GET()

		expect(res.status).toBe(401)
	})

	it('trata un token sin exp como inválido en lugar de aceptarlo por error', async () => {
		// JSON.stringify omite `exp: undefined`, así que el payload queda sin exp.
		const sinExp = { ...payloadSesion(), exp: undefined } as unknown as TokenPayload
		fijarCookies({ token: codificarJwt(sinExp) })

		const res = await GET()

		// `payload.exp > now` con exp undefined es false → sesión no válida.
		expect(res.status).toBe(401)
	})

	it('no devuelve el token crudo: solo los claims de la sesión', async () => {
		const jwt = tokenSesion()
		fijarCookies({ token: jwt })

		const res = await GET()
		const crudo = JSON.stringify(await res.json())

		expect(crudo).not.toContain(jwt)
		expect(crudo).not.toContain('firma-sintetica')
	})
})

describe('GET /api/auth/get-session — de dónde salen roles y permisos', () => {
	it('devuelve los roles y permisos frescos del backend, no los del token', async () => {
		fijarCookies({
			token: tokenSesion({
				rut: '55.555.555-5',
				codigo_roles: ['GERENTE_GENERAL'],
				codigo_permisos: ['PERMISO_VIEJO_DEL_TOKEN'],
			}),
		})

		const res = await GET()

		expect(res.status).toBe(200)
		const body = await res.json()
		// Identidad/exp del JWT…
		expect(body.rut).toBe('55.555.555-5')
		expect(body.exp).toBeGreaterThan(Math.floor(Date.now() / 1000))
		// …pero nombre, roles y permisos frescos desde BD.
		expect(body.nombre).toBe('Nombre Desde BD')
		expect(body.codigo_roles).toEqual(['GERENTE_GENERAL', 'AUDITOR'])
		expect(body.nombre_roles).toEqual(['Gerente General', 'Auditor'])
		expect(body.codigo_permisos).toEqual(['CANCELAR_POLIZA', 'VER_PLAN_PAGO_GLOBAL'])
		expect(body.codigo_permisos).not.toContain('PERMISO_VIEJO_DEL_TOKEN')
	})

	it('degrada con los claims del token cuando /auth/me falla (tokens antiguos traen permisos)', async () => {
		fijarCookies({
			token: tokenSesion({
				codigo_roles: ['GERENTE_GENERAL'],
				codigo_permisos: ['CANCELAR_POLIZA'],
			}),
		})
		obtenerUsuarioActualMock.mockResolvedValue({ estado: 'error' })

		const res = await GET()

		expect(res.status).toBe(200)
		const body = await res.json()
		expect(body.nombre).toBe('Usuario de Prueba')
		expect(body.codigo_roles).toEqual(['GERENTE_GENERAL'])
		expect(body.codigo_permisos).toEqual(['CANCELAR_POLIZA'])
	})

	it('con un token slim (sin permisos) y /auth/me caído devuelve permisos vacíos, sin romper', async () => {
		const slim = payloadSesion()
		delete (slim as Partial<TokenPayload>).codigo_permisos
		fijarCookies({ token: codificarJwt(slim) })
		obtenerUsuarioActualMock.mockResolvedValue({ estado: 'error' })

		const res = await GET()

		expect(res.status).toBe(200)
		const body = await res.json()
		expect(body.codigo_permisos).toEqual([])
		expect(body.codigo_roles).toEqual(['EJECUTIVO_COMERCIAL'])
		expect(body.nombre_roles).toEqual(['Ejecutivo Comercial'])
	})
})
