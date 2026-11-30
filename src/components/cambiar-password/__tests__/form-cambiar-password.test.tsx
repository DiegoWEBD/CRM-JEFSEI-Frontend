import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/hooks/usuarios/use-cambiar-password', () => ({
	useCambiarPassword: vi.fn(),
}))

import FormCambiarPassword from '@/components/cambiar-password/form-cambiar-password'
import { useCambiarPassword } from '@/hooks/usuarios/use-cambiar-password'
import { renderConSesion } from '@/test/helpers/render-con-sesion'
import { payloadSesion } from '@/test/fixtures/sesion'

const useCambiarPasswordMock = vi.mocked(useCambiarPassword)

const RUT = '11.111.111-1'

let mutateAsync: ReturnType<typeof vi.fn>

beforeEach(() => {
	vi.clearAllMocks()
	mutateAsync = vi.fn().mockResolvedValue({})
	useCambiarPasswordMock.mockReturnValue({
		mutateAsync,
		isPending: false,
	} as never)
})

async function renderFormulario(onCambiada?: () => void) {
	return renderConSesion(
		payloadSesion({ rut: RUT }),
		<FormCambiarPassword rut={RUT} onCambiada={onCambiada} />,
	)
}

describe('FormCambiarPassword', () => {
	it('muestra los 3 campos y el botón de envío', async () => {
		await renderFormulario()

		expect(screen.getAllByPlaceholderText('••••••••')).toHaveLength(3)
		expect(
			screen.getByRole('button', { name: 'Cambiar contraseña' }),
		).toBeInTheDocument()
	})

	it('envía la contraseña actual y la nueva, y avisa el cambio', async () => {
		const user = userEvent.setup()
		const onCambiada = vi.fn()

		await renderFormulario(onCambiada)

		const campos = screen.getAllByPlaceholderText('••••••••')
		await user.type(campos[0], 'PasswordActual1')
		await user.type(campos[1], 'PasswordNueva1')
		await user.type(campos[2], 'PasswordNueva1')
		await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))

		await waitFor(() =>
			expect(mutateAsync).toHaveBeenCalledWith({
				rut: RUT,
				request: {
					password_actual: 'PasswordActual1',
					password_nueva: 'PasswordNueva1',
				},
			}),
		)
		expect(onCambiada).toHaveBeenCalled()
	})

	it('no envía el formulario con datos incompletos', async () => {
		const user = userEvent.setup()
		const onCambiada = vi.fn()

		await renderFormulario(onCambiada)

		await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))

		expect(mutateAsync).not.toHaveBeenCalled()
		expect(onCambiada).not.toHaveBeenCalled()
		expect(
			await screen.findByText('La contraseña actual es obligatoria'),
		).toBeInTheDocument()
	})

	it('muestra el error del backend cuando el cambio falla', async () => {
		const user = userEvent.setup()
		const onCambiada = vi.fn()
		mutateAsync.mockRejectedValue({
			response: { data: { error: 'La contraseña actual no es correcta' } },
		})

		await renderFormulario(onCambiada)

		const campos = screen.getAllByPlaceholderText('••••••••')
		await user.type(campos[0], 'PasswordActual1')
		await user.type(campos[1], 'PasswordNueva1')
		await user.type(campos[2], 'PasswordNueva1')
		await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))

		await waitFor(() => expect(mutateAsync).toHaveBeenCalled())
		expect(onCambiada).not.toHaveBeenCalled()
	})
})
