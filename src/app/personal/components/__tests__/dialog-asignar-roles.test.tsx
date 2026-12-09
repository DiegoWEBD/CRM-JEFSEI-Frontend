import { render } from '@testing-library/react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/hooks/usuarios/use-actualizar-roles-usuario', () => ({
	useActualizarRolesUsuario: vi.fn(),
}))

import DialogAsignarRoles from '@/app/personal/components/dialog-asignar-roles'
import Usuario from '@/dominio/usuario/usuario'
import { useActualizarRolesUsuario } from '@/hooks/usuarios/use-actualizar-roles-usuario'

const useActualizarRolesUsuarioMock = vi.mocked(useActualizarRolesUsuario)

const ROLES = [
	{ codigo: 'GERENTE_GENERAL', nombre: 'Gerente General' },
	{ codigo: 'EJECUTIVO_COMERCIAL', nombre: 'Ejecutivo Comercial' },
]

function usuarioFixture(): Usuario {
	return new Usuario(
		'11.111.111-1',
		'Ana Pérez',
		'ana@test.com',
		null,
		'Sucursal Principal',
		[{ codigo: 'EJECUTIVO_COMERCIAL', nombre: 'Ejecutivo Comercial' }] as never,
	)
}

let mutate: ReturnType<typeof vi.fn>
let onOpenChange: ReturnType<typeof vi.fn<(open: boolean) => void>>

function renderDialogo() {
	return render(
		<DialogAsignarRoles
			usuario={usuarioFixture()}
			rolesList={ROLES}
			onOpenChange={onOpenChange}
		/>,
	)
}

beforeEach(() => {
	vi.clearAllMocks()
	mutate = vi.fn(
		(_variables: unknown, options?: { onSuccess?: () => void }) =>
			options?.onSuccess?.(),
	)
	onOpenChange = vi.fn<(open: boolean) => void>()
	useActualizarRolesUsuarioMock.mockReturnValue({
		mutate,
		isPending: false,
	} as never)
})

describe('DialogAsignarRoles', () => {
	it('marca los roles actuales del usuario', () => {
		renderDialogo()

		expect(
			screen.getByRole('checkbox', { name: 'Ejecutivo Comercial' }),
		).toBeChecked()
		expect(
			screen.getByRole('checkbox', { name: 'Gerente General' }),
		).not.toBeChecked()
	})

	it('envía todos los roles seleccionados al guardar', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.type(screen.getByLabelText(/Contraseña actual/), 'clave')
		await user.click(screen.getByRole('checkbox', { name: 'Gerente General' }))
		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))

		await waitFor(() =>
			expect(mutate).toHaveBeenCalledWith(
				{
					rut: '11.111.111-1',
					codigoRoles: ['EJECUTIVO_COMERCIAL', 'GERENTE_GENERAL'],
					contrasenaReautenticacion: 'clave',
				},
				{ onSuccess: expect.any(Function) },
			),
		)
	})

	it('cierra el diálogo tras guardar con éxito', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.type(screen.getByLabelText(/Contraseña actual/), 'clave')
		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))

		await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
	})

	it('no permite guardar sin la contraseña de reautenticación', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))

		// Sin contraseña el formulario no se envía (validación requerida, L-10).
		expect(mutate).not.toHaveBeenCalled()
	})
})
