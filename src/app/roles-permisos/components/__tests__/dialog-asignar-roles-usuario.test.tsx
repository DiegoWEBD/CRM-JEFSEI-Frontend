import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/hooks/roles/use-obtener-roles', () => ({
	useObtenerRoles: vi.fn(),
}))
vi.mock('@/hooks/usuarios/use-actualizar-roles-usuario', () => ({
	useActualizarRolesUsuario: vi.fn(),
}))

import DialogAsignarRolesUsuario from '@/app/roles-permisos/components/dialog-asignar-roles-usuario'
import Usuario from '@/dominio/usuario/usuario'
import { useObtenerRoles } from '@/hooks/roles/use-obtener-roles'
import { useActualizarRolesUsuario } from '@/hooks/usuarios/use-actualizar-roles-usuario'

const useObtenerRolesMock = vi.mocked(useObtenerRoles)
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
let cerrarDialog: ReturnType<typeof vi.fn<() => void>>

function renderDialogo() {
	return render(
		<DialogAsignarRolesUsuario usuario={usuarioFixture()} cerrarDialog={cerrarDialog} />,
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
	cerrarDialog = vi.fn<() => void>()
	useObtenerRolesMock.mockReturnValue({ data: ROLES, isFetching: false } as never)
	useActualizarRolesUsuarioMock.mockReturnValue({
		mutateAsync,
		isPending: false,
	} as never)
})

describe('DialogAsignarRolesUsuario', () => {
	it('no muestra el campo de contraseña en el diálogo principal', () => {
		renderDialogo()

		expect(screen.queryByLabelText(/Contraseña actual/)).not.toBeInTheDocument()
	})

	it('pide la contraseña en el diálogo de confirmación y envía los roles', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.click(screen.getByRole('checkbox', { name: 'Gerente General' }))
		await user.click(screen.getByRole('button', { name: 'Guardar roles' }))

		const dialogoConfirmacion = confirmacion()
		expect(
			within(dialogoConfirmacion).getByText('Confirmar asignación de roles'),
		).toBeInTheDocument()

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

	it('no confirma sin contraseña y cierra ambos diálogos tras el éxito', async () => {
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

		await user.type(
			within(confirmacion()).getByLabelText(/Contraseña actual/),
			'clave',
		)
		await user.click(
			within(confirmacion()).getByRole('button', { name: 'Guardar roles' }),
		)

		await waitFor(() => expect(cerrarDialog).toHaveBeenCalled())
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

	it('muestra el error del backend en la confirmación', async () => {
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
		expect(cerrarDialog).not.toHaveBeenCalled()
	})
})
