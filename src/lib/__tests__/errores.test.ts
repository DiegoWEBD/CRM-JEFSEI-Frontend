import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'

import {
	CODIGO_CAMBIO_PASSWORD_REQUERIDO,
	DIGEST_CAMBIO_PASSWORD_REQUERIDO,
	DIGEST_SESION_EXPIRADA,
	DIGEST_SIN_PERMISOS,
	esErrorCambioPasswordRequerido,
	esErrorRedireccion,
	esErrorSesionExpirada,
	esErrorSinPermisos,
	marcarErrorCambioPasswordRequerido,
	mensajeDeErrorServidor,
	marcarErrorSesionExpirada,
	marcarErrorSinPermisos,
	UnauthorizedError,
} from '../errores'

function errorDeBackend(status: number, data: unknown = {}): AxiosError {
	const config = { url: '/api/prospectos' } as AxiosRequestConfig as AxiosResponse['config']
	const response: AxiosResponse = {
		data,
		status,
		statusText: '',
		headers: {},
		config,
		request: null,
	}
	return new AxiosError('Request failed', String(status), config, null, response)
}

describe('marcarErrorSinPermisos', () => {
	it('estampa el digest de "sin permisos" sobre el mismo error, sin reemplazarlo', () => {
		const original = errorDeBackend(403)

		const resultado = marcarErrorSinPermisos(original)

		expect(resultado).toBe(original)
		expect(resultado.digest).toBe(DIGEST_SIN_PERMISOS)
		// El AxiosError se conserva completo para el BFF y los consumidores de response.
		expect(resultado.response?.status).toBe(403)
	})
})

describe('esErrorSinPermisos', () => {
	it('reconoce un 403 de axios, esté marcado o no', () => {
		expect(esErrorSinPermisos(errorDeBackend(403))).toBe(true)
		expect(esErrorSinPermisos(marcarErrorSinPermisos(errorDeBackend(403)))).toBe(true)
	})

	it('reconoce el error serializado que llega a error.tsx desde un Server Component', () => {
		// En producción el error de SSR llega como Error plano: solo sobrevive `digest`.
		const serializado = Object.assign(new Error('Request failed with status code 403'), {
			digest: DIGEST_SIN_PERMISOS,
		})

		expect(esErrorSinPermisos(serializado)).toBe(true)
	})

	it('no toma por falta de permisos otros status de axios', () => {
		expect(esErrorSinPermisos(errorDeBackend(401))).toBe(false)
		expect(esErrorSinPermisos(errorDeBackend(500))).toBe(false)
		expect(esErrorSinPermisos(new AxiosError('Network Error', 'ERR_NETWORK'))).toBe(false)
	})

	it('no toma por falta de permisos errores comunes ni valores arbitrarios', () => {
		expect(esErrorSinPermisos(new Error('boom'))).toBe(false)
		expect(esErrorSinPermisos({ digest: 'OTRO_DIGEST' })).toBe(false)
		expect(esErrorSinPermisos({})).toBe(false)
		expect(esErrorSinPermisos('SIN_PERMISOS')).toBe(false)
		expect(esErrorSinPermisos(null)).toBe(false)
		expect(esErrorSinPermisos(undefined)).toBe(false)
	})
})

describe('esErrorCambioPasswordRequerido', () => {
	it('reconoce el 403 del backend con el codigo de cambio pendiente', () => {
		const error = errorDeBackend(403, {
			detail: 'Debes cambiar tu contraseña',
			codigo: CODIGO_CAMBIO_PASSWORD_REQUERIDO,
		})

		expect(esErrorCambioPasswordRequerido(error)).toBe(true)
	})

	it('reconoce el error ya normalizado por el BFF', () => {
		expect(
			esErrorCambioPasswordRequerido({
				error: 'Debes cambiar tu contraseña',
				codigo: CODIGO_CAMBIO_PASSWORD_REQUERIDO,
			}),
		).toBe(true)
	})

	it('no confunde un 403 de permisos ni otros errores', () => {
		expect(esErrorCambioPasswordRequerido(errorDeBackend(403))).toBe(false)
		expect(
			esErrorCambioPasswordRequerido(errorDeBackend(403, { detail: 'sin permiso' })),
		).toBe(false)
		expect(esErrorCambioPasswordRequerido(new Error('boom'))).toBe(false)
		expect(esErrorCambioPasswordRequerido(null)).toBe(false)
		expect(esErrorCambioPasswordRequerido(undefined)).toBe(false)
	})

	it('reconoce el error serializado de SSR por su digest', () => {
		const serializado = Object.assign(new Error('Request failed with status code 403'), {
			digest: DIGEST_CAMBIO_PASSWORD_REQUERIDO,
		})

		expect(esErrorCambioPasswordRequerido(serializado)).toBe(true)
	})

	it('marcarErrorCambioPasswordRequerido estampa el digest sin reemplazar el error', () => {
		const original = errorDeBackend(403, { codigo: CODIGO_CAMBIO_PASSWORD_REQUERIDO })

		const resultado = marcarErrorCambioPasswordRequerido(original)

		expect(resultado).toBe(original)
		expect(resultado.digest).toBe(DIGEST_CAMBIO_PASSWORD_REQUERIDO)
		expect(resultado.response?.data).toEqual({
			codigo: CODIGO_CAMBIO_PASSWORD_REQUERIDO,
		})
	})
})

describe('marcarErrorSesionExpirada / esErrorSesionExpirada', () => {
	it('estampa el digest sin reemplazar el error', () => {
		const original = errorDeBackend(401)

		const resultado = marcarErrorSesionExpirada(original)

		expect(resultado).toBe(original)
		expect(resultado.digest).toBe(DIGEST_SESION_EXPIRADA)
		expect(resultado.response?.status).toBe(401)
	})

	it('reconoce el error serializado de SSR por su digest', () => {
		const serializado = Object.assign(new Error('Request failed with status code 401'), {
			digest: DIGEST_SESION_EXPIRADA,
		})

		expect(esErrorSesionExpirada(serializado)).toBe(true)
	})

	it('reconoce un 401 de axios y un UnauthorizedError, estén marcados o no', () => {
		expect(esErrorSesionExpirada(errorDeBackend(401))).toBe(true)
		expect(esErrorSesionExpirada(marcarErrorSesionExpirada(errorDeBackend(401)))).toBe(true)
		expect(esErrorSesionExpirada(new UnauthorizedError())).toBe(true)
	})

	it('no confunde otros status ni errores comunes', () => {
		expect(esErrorSesionExpirada(errorDeBackend(403))).toBe(false)
		expect(esErrorSesionExpirada(errorDeBackend(500))).toBe(false)
		expect(esErrorSesionExpirada(new Error('boom'))).toBe(false)
		expect(esErrorSesionExpirada(null)).toBe(false)
		expect(esErrorSesionExpirada(undefined)).toBe(false)
	})
})

describe('esErrorRedireccion', () => {
	it('reconoce el error que lanza redirect() de Next', () => {
		const nextRedirect = Object.assign(new Error('NEXT_REDIRECT'), {
			digest: 'NEXT_REDIRECT;replace;/cambiar-password;307;',
		})

		expect(esErrorRedireccion(nextRedirect)).toBe(true)
	})

	it('no reconoce errores comunes, digests ajenos ni valores arbitrarios', () => {
		expect(esErrorRedireccion(new Error('boom'))).toBe(false)
		expect(esErrorRedireccion({ digest: DIGEST_SIN_PERMISOS })).toBe(false)
		expect(esErrorRedireccion({ digest: 307 })).toBe(false)
		expect(esErrorRedireccion(errorDeBackend(401))).toBe(false)
		expect(esErrorRedireccion(null)).toBe(false)
		expect(esErrorRedireccion(undefined)).toBe(false)
	})
})

describe('mensajeDeErrorServidor', () => {
	it('devuelve el mensaje que el backend envía en `error`', () => {
		expect(
			mensajeDeErrorServidor(
				errorDeBackend(401, { error: 'Contraseña de reautenticación incorrecta' }),
			),
		).toBe('Contraseña de reautenticación incorrecta')
	})

	it('acepta `detail` y `message` como cuerpo del error', () => {
		expect(mensajeDeErrorServidor(errorDeBackend(403, { detail: 'Reautenticación requerida' }))).toBe(
			'Reautenticación requerida',
		)
		expect(mensajeDeErrorServidor(errorDeBackend(500, { message: 'falló algo' }))).toBe(
			'falló algo',
		)
	})

	it('prefiere `error` sobre `detail` y `message`', () => {
		expect(
			mensajeDeErrorServidor(
				errorDeBackend(400, { error: 'principal', detail: 'secundario', message: 'tercero' }),
			),
		).toBe('principal')
	})

	it('devuelve null sin respuesta, sin mensaje o con mensaje vacío', () => {
		expect(mensajeDeErrorServidor(new Error('boom'))).toBeNull()
		expect(mensajeDeErrorServidor(errorDeBackend(500, {}))).toBeNull()
		expect(mensajeDeErrorServidor(errorDeBackend(500, { error: '   ' }))).toBeNull()
		expect(mensajeDeErrorServidor(errorDeBackend(500, { error: 42 }))).toBeNull()
		expect(mensajeDeErrorServidor(null)).toBeNull()
	})
})
