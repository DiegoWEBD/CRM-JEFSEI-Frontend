import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AxiosError, type AxiosRequestConfig, type AxiosResponse } from 'axios'
import ErrorFallback from '../error-fallback'
import {
	CODIGO_CAMBIO_PASSWORD_REQUERIDO,
	DIGEST_CAMBIO_PASSWORD_REQUERIDO,
	DIGEST_SESION_EXPIRADA,
	DIGEST_SIN_PERMISOS,
	marcarErrorSinPermisos,
	UnauthorizedError,
} from '@/lib/errores'

function errorSerializado(digest: string): Error & { digest?: string } {
	// Así llega un error de Server Component a error.tsx: serializado, solo con
	// el digest intacto y sin las propiedades originales (p. ej. response).
	return Object.assign(new Error('Request failed with status code 403'), { digest })
}

function errorHttpDeCliente(status: number, data: unknown = {}): AxiosError {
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

function error403DeCliente(): AxiosError {
	return marcarErrorSinPermisos(errorHttpDeCliente(403))
}

let reemplazar: ReturnType<typeof vi.fn>
let restaurarUbicacion: () => void

function instalarUbicacionFalsa(pathname = '/personal', search = '?filtro=1') {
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
	restaurarUbicacion = () => {}
})

afterEach(() => {
	restaurarUbicacion()
})

describe('ErrorFallback — redirección por sesión', () => {
	it('cambio de contraseña pendiente (serializado de SSR) redirige a /cambiar-password conservando el destino', () => {
		instalarUbicacionFalsa('/personal', '?filtro=1')

		render(
			<ErrorFallback error={errorSerializado(DIGEST_CAMBIO_PASSWORD_REQUERIDO)} reset={() => {}} />,
		)

		expect(reemplazar).toHaveBeenCalledWith(
			`/cambiar-password?next=${encodeURIComponent('/personal?filtro=1')}`,
		)
		expect(screen.getByText('Redirigiendo…')).toBeInTheDocument()
		expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull()
	})

	it('cambio de contraseña pendiente (error de axios con el código) también redirige', () => {
		instalarUbicacionFalsa()

		render(
			<ErrorFallback
				error={errorHttpDeCliente(403, { codigo: CODIGO_CAMBIO_PASSWORD_REQUERIDO })}
				reset={() => {}}
			/>,
		)

		expect(reemplazar).toHaveBeenCalledWith(
			`/cambiar-password?next=${encodeURIComponent('/personal?filtro=1')}`,
		)
	})

	it('sesión inválida (serializada de SSR) redirige al logout para limpiar las cookies antes de /login', () => {
		instalarUbicacionFalsa()

		render(<ErrorFallback error={errorSerializado(DIGEST_SESION_EXPIRADA)} reset={() => {}} />)

		expect(reemplazar).toHaveBeenCalledWith('/api/auth/logout?redirect=/login')
		expect(screen.getByText('Redirigiendo…')).toBeInTheDocument()
	})

	it('un 401 de axios en el cliente redirige al logout y /login', () => {
		instalarUbicacionFalsa()

		render(<ErrorFallback error={errorHttpDeCliente(401)} reset={() => {}} />)

		expect(reemplazar).toHaveBeenCalledWith('/api/auth/logout?redirect=/login')
	})

	it('un UnauthorizedError redirige al logout y /login', () => {
		instalarUbicacionFalsa()

		render(<ErrorFallback error={new UnauthorizedError()} reset={() => {}} />)

		expect(reemplazar).toHaveBeenCalledWith('/api/auth/logout?redirect=/login')
	})
})

describe('ErrorFallback — vista de sin permisos', () => {
	it('muestra la vista de sin permisos ante un 403 serializado desde el servidor', () => {
		render(<ErrorFallback error={errorSerializado(DIGEST_SIN_PERMISOS)} reset={() => {}} />)

		expect(screen.getByRole('heading', { name: 'Sin permisos' })).toBeInTheDocument()
		expect(
			screen.getByText(/No tienes permiso para acceder a este recurso/),
		).toBeInTheDocument()
		expect(screen.getByRole('link', { name: 'Volver al inicio' })).toBeInTheDocument()
		expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull()
	})

	it('muestra la vista de sin permisos ante un 403 de axios en el cliente', () => {
		instalarUbicacionFalsa()

		render(<ErrorFallback error={error403DeCliente()} reset={() => {}} />)

		expect(screen.getByRole('heading', { name: 'Sin permisos' })).toBeInTheDocument()
		expect(reemplazar).not.toHaveBeenCalled()
	})
})

describe('ErrorFallback — errores que no son de permisos', () => {
	it('muestra la vista genérica con opción de reintentar', async () => {
		instalarUbicacionFalsa()
		const reset = vi.fn()
		const usuario = userEvent.setup()
		render(<ErrorFallback error={new Error('boom')} reset={reset} />)

		expect(screen.getByRole('heading', { name: 'Error' })).toBeInTheDocument()
		expect(
			screen.getByText('Ocurrió un error al cargar este recurso.'),
		).toBeInTheDocument()

		await usuario.click(screen.getByRole('button', { name: 'Reintentar' }))
		expect(reset).toHaveBeenCalledTimes(1)
		expect(reemplazar).not.toHaveBeenCalled()
	})

	it('ante un 500 de axios no muestra la vista de sin permisos', () => {
		render(<ErrorFallback error={errorHttpDeCliente(500)} reset={() => {}} />)

		expect(screen.queryByRole('heading', { name: 'Sin permisos' })).toBeNull()
		expect(screen.getByRole('heading', { name: 'Error' })).toBeInTheDocument()
	})
})
