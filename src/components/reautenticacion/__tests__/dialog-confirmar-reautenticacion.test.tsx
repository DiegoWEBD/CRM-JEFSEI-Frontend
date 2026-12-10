import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import DialogConfirmarReautenticacion from '@/components/reautenticacion/dialog-confirmar-reautenticacion'

let onOpenChange: ReturnType<typeof vi.fn<(open: boolean) => void>>
let onConfirmar: ReturnType<typeof vi.fn<(contrasena: string) => Promise<void>>>
let onCambioContrasena: ReturnType<typeof vi.fn<() => void>>

function renderDialogo(
	props: Partial<Parameters<typeof DialogConfirmarReautenticacion>[0]> = {},
) {
	const resultado = render(
		<DialogConfirmarReautenticacion
			open
			onOpenChange={onOpenChange}
			titulo='Confirmar asignación de roles'
			onConfirmar={onConfirmar}
			onCambioContrasena={onCambioContrasena}
			{...props}
		/>,
	)
	return {
		...resultado,
		dialogo: screen.getByRole('alertdialog'),
	}
}

beforeEach(() => {
	vi.clearAllMocks()
	onOpenChange = vi.fn<(open: boolean) => void>()
	onConfirmar = vi.fn<(contrasena: string) => Promise<void>>().mockResolvedValue()
	onCambioContrasena = vi.fn<() => void>()
})

describe('DialogConfirmarReautenticacion', () => {
	it('pide la contraseña dentro del diálogo de confirmación', () => {
		const { dialogo } = renderDialogo()

		expect(
			within(dialogo).getByLabelText(/Contraseña actual/),
		).toBeInTheDocument()
	})

	it('confirmar sin contraseña muestra el error y no llama a onConfirmar', async () => {
		const user = userEvent.setup()
		const { dialogo } = renderDialogo()

		await user.click(within(dialogo).getByRole('button', { name: 'Confirmar' }))

		expect(
			within(dialogo).getByText('Ingresa tu contraseña para confirmar'),
		).toBeInTheDocument()
		expect(onConfirmar).not.toHaveBeenCalled()
	})

	it('confirmar con contraseña llama a onConfirmar con el valor', async () => {
		const user = userEvent.setup()
		const { dialogo } = renderDialogo()

		await user.type(within(dialogo).getByLabelText(/Contraseña actual/), 'clave')
		await user.click(within(dialogo).getByRole('button', { name: 'Confirmar' }))

		expect(onConfirmar).toHaveBeenCalledWith('clave')
	})

	it('limpia el campo de contraseña tras una confirmación exitosa', async () => {
		const user = userEvent.setup()
		const { dialogo } = renderDialogo()

		await user.type(within(dialogo).getByLabelText(/Contraseña actual/), 'clave')
		await user.click(within(dialogo).getByRole('button', { name: 'Confirmar' }))

		await waitFor(() =>
			expect(within(dialogo).getByLabelText(/Contraseña actual/)).toHaveValue(
				'',
			),
		)
	})

	it('conserva la contraseña si la confirmación falla (para reintentar)', async () => {
		const user = userEvent.setup()
		onConfirmar = vi
			.fn<(contrasena: string) => Promise<void>>()
			.mockRejectedValue(new Error('fallo'))
		const { dialogo } = renderDialogo()

		await user.type(within(dialogo).getByLabelText(/Contraseña actual/), 'clave')
		await user.click(within(dialogo).getByRole('button', { name: 'Confirmar' }))

		await waitFor(() => expect(onConfirmar).toHaveBeenCalledWith('clave'))
		expect(within(dialogo).getByLabelText(/Contraseña actual/)).toHaveValue(
			'clave',
		)
	})

	it('muestra el mensaje de error que viene del backend', () => {
		const { dialogo } = renderDialogo({
			error: 'Contraseña de reautenticación incorrecta',
		})

		expect(
			within(dialogo).getByText('Contraseña de reautenticación incorrecta'),
		).toBeInTheDocument()
	})

	it('avisa al cambiar la contraseña para que el padre limpie el error', async () => {
		const user = userEvent.setup()
		const { dialogo } = renderDialogo({
			error: 'Contraseña de reautenticación incorrecta',
		})

		await user.type(within(dialogo).getByLabelText(/Contraseña actual/), 'c')

		expect(onCambioContrasena).toHaveBeenCalled()
	})

	it('al cerrar limpia la contraseña y no la reexpone al reabrir', async () => {
		const user = userEvent.setup()
		const { dialogo, rerender } = renderDialogo()

		await user.type(within(dialogo).getByLabelText(/Contraseña actual/), 'clave')
		await user.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))

		expect(onOpenChange).toHaveBeenCalledWith(false)

		rerender(
			<DialogConfirmarReautenticacion
				open={false}
				onOpenChange={onOpenChange}
				titulo='Confirmar asignación de roles'
				onConfirmar={onConfirmar}
			/>,
		)
		rerender(
			<DialogConfirmarReautenticacion
				open
				onOpenChange={onOpenChange}
				titulo='Confirmar asignación de roles'
				onConfirmar={onConfirmar}
			/>,
		)

		expect(screen.getByRole('alertdialog')).toBeInTheDocument()
		expect(screen.getByLabelText(/Contraseña actual/)).toHaveValue('')
	})

	it('con isPending deshabilita los botones y muestra el estado de guardado', () => {
		const { dialogo } = renderDialogo({ isPending: true })

		expect(
			within(dialogo).getByRole('button', { name: 'Cancelar' }),
		).toBeDisabled()
		expect(
			within(dialogo).getByRole('button', { name: 'Confirmando…' }),
		).toBeDisabled()
	})

	it('respeta los textos de los botones', () => {
		const { dialogo } = renderDialogo({
			textoConfirmar: 'Guardar roles',
			textoCancelar: 'Volver',
		})

		expect(within(dialogo).getByRole('button', { name: 'Volver' })).toBeInTheDocument()
		expect(
			within(dialogo).getByRole('button', { name: 'Guardar roles' }),
		).toBeInTheDocument()
	})
})
