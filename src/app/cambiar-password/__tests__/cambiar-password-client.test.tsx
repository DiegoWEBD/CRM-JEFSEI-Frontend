import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/hooks/usuarios/use-cambiar-password', () => ({
	useCambiarPassword: vi.fn(),
}))
vi.mock('@/hooks/auth/use-auth', () => ({
	useAuth: vi.fn(),
}))

import CambiarPasswordClient from '@/app/cambiar-password/cambiar-password-client'
import { useAuth } from '@/hooks/auth/use-auth'
import { useCambiarPassword } from '@/hooks/usuarios/use-cambiar-password'
import { renderConSesion } from '@/test/helpers/render-con-sesion'
import { payloadSesion } from '@/test/fixtures/sesion'

const useCambiarPasswordMock = vi.mocked(useCambiarPassword)
const useAuthMock = vi.mocked(useAuth)

const RUT = '11.111.111-1'

let mutateAsync: ReturnType<typeof vi.fn>
let logout: ReturnType<typeof vi.fn>
let reemplazar: ReturnType<typeof vi.fn>
let restaurarUbicacion: () => void

function instalarUbicacionFalsa() {
	reemplazar = vi.fn()
	const original = window.location
	Object.defineProperty(window, 'location', {
		configurable: true,
		writable: true,
		value: { ...original, replace: reemplazar },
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
	instalarUbicacionFalsa()
	mutateAsync = vi.fn().mockResolvedValue({})
	logout = vi.fn()
	useCambiarPasswordMock.mockReturnValue({
		mutateAsync,
		isPending: false,
	} as never)
	useAuthMock.mockReturnValue({
		logout,
		cargando: false,
	} as never)
})

afterEach(() => {
	restaurarUbicacion()
})

async function renderPagina(next?: string) {
	return renderConSesion(
		payloadSesion({ rut: RUT, requiere_cambio_password: true }),
		<CambiarPasswordClient rut={RUT} next={next} />,
	)
}

describe('CambiarPasswordClient — pantalla dedicada de cambio obligatorio', () => {
	it('muestra el formulario y la opción de cerrar sesión', async () => {
		await renderPagina()

		expect(
			screen.getByRole('heading', { name: 'Cambiar contraseña' }),
		).toBeInTheDocument()
		expect(screen.getAllByPlaceholderText('••••••••')).toHaveLength(3)
		expect(
			screen.getByRole('button', { name: 'Cerrar sesión' }),
		).toBeInTheDocument()
	})

	it('tras el cambio vuelve al destino pedido con navegación completa', async () => {
		const user = userEvent.setup()
		await renderPagina('/prospectos')

		const campos = screen.getAllByPlaceholderText('••••••••')
		await user.type(campos[0], 'PasswordActual1')
		await user.type(campos[1], 'PasswordNueva1')
		await user.type(campos[2], 'PasswordNueva1')
		await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))

		await waitFor(() => expect(mutateAsync).toHaveBeenCalled())
		expect(reemplazar).toHaveBeenCalledWith('/prospectos')
	})

	it('sin destino vuelve al inicio', async () => {
		const user = userEvent.setup()
		await renderPagina()

		const campos = screen.getAllByPlaceholderText('••••••••')
		await user.type(campos[0], 'PasswordActual1')
		await user.type(campos[1], 'PasswordNueva1')
		await user.type(campos[2], 'PasswordNueva1')
		await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))

		await waitFor(() => expect(reemplazar).toHaveBeenCalledWith('/'))
	})

	it('permite cerrar sesión sin cambiar la contraseña', async () => {
		const user = userEvent.setup()
		await renderPagina()

		await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

		expect(logout).toHaveBeenCalled()
	})
})
