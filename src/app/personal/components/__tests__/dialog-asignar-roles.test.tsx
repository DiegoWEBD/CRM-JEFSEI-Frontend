import { render, screen, waitFor, within } from '@testing-library/react'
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

let mutateAsync: ReturnType<typeof vi.fn<(...args: unknown[]) => Promise<void>>>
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

function confirmacion() {
	return screen.getByRole('alertdialog')
}

beforeEach(() => {
	vi.clearAllMocks()
	mutateAsync = vi
		.fn<(...args: unknown[]) => Promise<void>>()
		.mockResolvedValue(undefined)
	onOpenChange = vi.fn<(open: boolean) => void>()
	useActualizarRolesUsuarioMock.mockReturnValue({
		mutateAsync,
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

	it('no muestra el campo de contraseña en el diálogo principal', () => {
		renderDialogo()

		expect(screen.queryByLabelText(/Contraseña actual/)).not.toBeInTheDocument()
	})

	it('exige al menos un rol antes de abrir la confirmación', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.click(screen.getByRole('checkbox', { name: 'Ejecutivo Comercial' }))
		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))

		expect(screen.getByText('Debe asignar al menos un rol')).toBeInTheDocument()
		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
		expect(mutateAsync).not.toHaveBeenCalled()
	})

	it('el diálogo de confirmación pide la contraseña antes de guardar', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))

		const dialogoConfirmacion = confirmacion()
		expect(
			within(dialogoConfirmacion).getByText('Confirmar asignación de roles'),
		).toBeInTheDocument()
		expect(
			within(dialogoConfirmacion).getByText(/Se actualizarán los roles de/),
		).toBeInTheDocument()
		expect(
			within(dialogoConfirmacion).getByLabelText(/Contraseña actual/),
		).toBeInTheDocument()
		expect(mutateAsync).not.toHaveBeenCalled()
	})

	it('envía todos los roles seleccionados con la contraseña de la confirmación', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.click(screen.getByRole('checkbox', { name: 'Gerente General' }))
		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))

		const dialogoConfirmacion = confirmacion()
		await user.type(
			within(dialogoConfirmacion).getByLabelText(/Contraseña actual/),
			'clave',
		)
		await user.click(
			within(dialogoConfirmacion).getByRole('button', { name: 'Guardar roles' }),
		)

		await waitFor(() =>
			expect(mutateAsync).toHaveBeenCalledWith({
				rut: '11.111.111-1',
				codigoRoles: ['EJECUTIVO_COMERCIAL', 'GERENTE_GENERAL'],
				contrasenaReautenticacion: 'clave',
			}),
		)
	})

	it('no confirma sin la contraseña de reautenticación', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))
		await user.click(
			within(confirmacion()).getByRole('button', { name: 'Guardar roles' }),
		)

		expect(
			within(confirmacion()).getByText('Ingresa tu contraseña para confirmar'),
		).toBeInTheDocument()
		expect(mutateAsync).not.toHaveBeenCalled()
	})

	it('cierra ambos diálogos tras guardar con éxito', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))
		await user.type(
			within(confirmacion()).getByLabelText(/Contraseña actual/),
			'clave',
		)
		await user.click(
			within(confirmacion()).getByRole('button', { name: 'Guardar roles' }),
		)

		await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
		expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
	})

	it('tras guardar con éxito, al reabrir la confirmación el campo está vacío', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))
		await user.type(
			within(confirmacion()).getByLabelText(/Contraseña actual/),
			'clave',
		)
		await user.click(
			within(confirmacion()).getByRole('button', { name: 'Guardar roles' }),
		)
		await waitFor(() => expect(mutateAsync).toHaveBeenCalled())

		// Reabrir la confirmación para otra acción (p. ej. quitar un rol).
		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))

		expect(
			within(confirmacion()).getByLabelText(/Contraseña actual/),
		).toHaveValue('')
	})

	it('muestra el error del backend en la confirmación y la mantiene abierta', async () => {
		const user = userEvent.setup()
		mutateAsync = vi
			.fn<(...args: unknown[]) => Promise<void>>()
			.mockRejectedValue({
				response: { data: { error: 'Contraseña de reautenticación incorrecta' } },
			})
		useActualizarRolesUsuarioMock.mockReturnValue({
			mutateAsync,
			isPending: false,
		} as never)
		renderDialogo()

		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))
		await user.type(
			within(confirmacion()).getByLabelText(/Contraseña actual/),
			'incorrecta',
		)
		await user.click(
			within(confirmacion()).getByRole('button', { name: 'Guardar roles' }),
		)

		await waitFor(() =>
			expect(
				within(confirmacion()).getByText(
					'Contraseña de reautenticación incorrecta',
				),
			).toBeInTheDocument(),
		)
		expect(onOpenChange).not.toHaveBeenCalled()
		// Con fallo se conserva lo escrito para corregir y reintentar.
		expect(within(confirmacion()).getByLabelText(/Contraseña actual/)).toHaveValue(
			'incorrecta',
		)
	})
})
