import { beforeEach, describe, expect, it, vi } from 'vitest'

import axios from 'axios'
import { axiosClient } from '../axios-client'
import {
	CODIGO_CAMBIO_PASSWORD_REQUERIDO,
	DIGEST_CAMBIO_PASSWORD_REQUERIDO,
	DIGEST_SESION_EXPIRADA,
	DIGEST_SIN_PERMISOS,
	esErrorCambioPasswordRequerido,
	esErrorSesionExpirada,
	esErrorSinPermisos,
} from '@/lib/errores'
import {
	fijarCabeceras,
	limpiarNextHeaders,
} from '@/test/helpers/next-headers'
import { simularRed } from '@/test/helpers/red-simulada'

vi.mock('next/headers', async () => {
	const { mockNextHeadersImpl } = await import('@/test/helpers/next-headers')
	return mockNextHeadersImpl
})

beforeEach(() => {
	limpiarNextHeaders()
})

describe('axios-client — respuesta 403 del backend en render de servidor', () => {
	it('se estampa el digest de "sin permisos" sin perder la respuesta del backend', async () => {
		simularRed(() => ({ status: 403, data: { detail: 'No asignado a este prospecto' } }), [
			axiosClient,
		])

		const rechazo = await axiosClient.get('/prospectos/7').catch(e => e)

		expect(esErrorSinPermisos(rechazo)).toBe(true)
		expect(rechazo.digest).toBe(DIGEST_SIN_PERMISOS)
		// El BFF sigue reenviando status y mensaje con `normalizarErrorServidor`.
		expect(axios.isAxiosError(rechazo)).toBe(true)
		expect(rechazo.response?.status).toBe(403)
		expect(rechazo.response?.data?.detail).toBe('No asignado a este prospecto')
	})

	it('un error que no es 403 no se marca como falta de permisos', async () => {
		simularRed(() => ({ status: 500, data: { detail: 'falló algo' } }), [axiosClient])

		const rechazo = await axiosClient.get('/prospectos/7').catch(e => e)

		expect(esErrorSinPermisos(rechazo)).toBe(false)
		expect(rechazo.digest).toBeUndefined()
		expect(rechazo.response?.status).toBe(500)
	})
})

describe('axios-client — errores de sesión', () => {
	// Estos errores se resuelven con una recarga completa disparada por
	// `error.tsx` (`window.location.replace`), nunca con un `redirect()` de
	// Next: en una navegación suave el layout no se re-renderiza y la pantalla
	// de destino se mostraría con el sidebar de la página anterior.
	it('cambio de contraseña pendiente se marca con su digest, sin redirigir', async () => {
		fijarCabeceras({ 'x-pathname': '/personal' })
		simularRed(
			() => ({
				status: 403,
				data: {
					detail: 'Debes cambiar tu contraseña para poder continuar',
					codigo: CODIGO_CAMBIO_PASSWORD_REQUERIDO,
				},
			}),
			[axiosClient],
		)

		const rechazo = await axiosClient.get('/prospectos').catch(e => e)

		expect(esErrorCambioPasswordRequerido(rechazo)).toBe(true)
		expect(rechazo.digest).toBe(DIGEST_CAMBIO_PASSWORD_REQUERIDO)
		expect(axios.isAxiosError(rechazo)).toBe(true)
		expect(rechazo.response?.status).toBe(403)
	})

	it('sesión inválida se marca con el digest de sesión expirada, sin redirigir', async () => {
		fijarCabeceras({ 'x-pathname': '/personal' })
		simularRed(() => ({ status: 401, data: { detail: 'Sesión revocada o expirada' } }), [
			axiosClient,
		])

		const rechazo = await axiosClient.get('/prospectos').catch(e => e)

		expect(esErrorSesionExpirada(rechazo)).toBe(true)
		expect(rechazo.digest).toBe(DIGEST_SESION_EXPIRADA)
		expect(axios.isAxiosError(rechazo)).toBe(true)
		expect(rechazo.response?.status).toBe(401)
	})

	it('un 500 en render de página no se marca como señal de sesión', async () => {
		fijarCabeceras({ 'x-pathname': '/personal' })
		simularRed(() => ({ status: 500, data: { detail: 'falló algo' } }), [axiosClient])

		const rechazo = await axiosClient.get('/prospectos').catch(e => e)

		expect(esErrorCambioPasswordRequerido(rechazo)).toBe(false)
		expect(esErrorSesionExpirada(rechazo)).toBe(false)
		expect(rechazo.digest).toBeUndefined()
		expect(rechazo.response?.status).toBe(500)
	})
})

describe('axios-client — llamadas del BFF (sin render de página)', () => {
	it('cambio de contraseña pendiente conserva el error con su digest', async () => {
		simularRed(
			() => ({
				status: 403,
				data: { codigo: CODIGO_CAMBIO_PASSWORD_REQUERIDO },
			}),
			[axiosClient],
		)

		const rechazo = await axiosClient.get('/prospectos').catch(e => e)

		expect(esErrorCambioPasswordRequerido(rechazo)).toBe(true)
		expect(rechazo.digest).toBe(DIGEST_CAMBIO_PASSWORD_REQUERIDO)
		expect(axios.isAxiosError(rechazo)).toBe(true)
	})

	it('un 401 se marca con el digest de sesión expirada sin romper el contrato JSON', async () => {
		simularRed(() => ({ status: 401, data: { detail: 'Sesión revocada o expirada' } }), [
			axiosClient,
		])

		const rechazo = await axiosClient.get('/prospectos').catch(e => e)

		expect(esErrorSesionExpirada(rechazo)).toBe(true)
		expect(rechazo.digest).toBe(DIGEST_SESION_EXPIRADA)
		expect(axios.isAxiosError(rechazo)).toBe(true)
		expect(rechazo.response?.status).toBe(401)
	})
})
