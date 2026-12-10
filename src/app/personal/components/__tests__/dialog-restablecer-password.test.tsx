import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import DialogRestablecerPassword from '@/app/personal/components/dialog-restablecer-password'

const CONTRASENA = {
	rut: '11.111.111-1',
	nombre: 'Ana Pérez',
	contrasena: 'Temp-1234',
}

let onOpenChange: ReturnType<typeof vi.fn<(open: boolean) => void>>

beforeEach(() => {
	vi.clearAllMocks()
	onOpenChange = vi.fn<(open: boolean) => void>()
})

function renderDialogo() {
	return render(
		<DialogRestablecerPassword
			contrasenaTemporal={CONTRASENA}
			onOpenChange={onOpenChange}
		/>,
	)
}

describe('DialogRestablecerPassword', () => {
	it('muestra la contraseña temporal generada', () => {
		renderDialogo()

		expect(
			screen.getByRole('heading', { name: 'Contraseña temporal' }),
		).toBeInTheDocument()
		expect(screen.getByText('Temp-1234')).toBeInTheDocument()
	})

	it('permite copiar la contraseña al portapapeles', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined)
		Object.assign(navigator, { clipboard: { writeText } })

		renderDialogo()

		fireEvent.click(screen.getByRole('button', { name: /Copiar/ }))

		await waitFor(() => expect(writeText).toHaveBeenCalledWith('Temp-1234'))
	})

	it('cierra el diálogo con "Entendido"', async () => {
		const user = userEvent.setup()

		renderDialogo()

		await user.click(screen.getByRole('button', { name: /Entendido/ }))

		expect(onOpenChange).toHaveBeenCalledWith(false)
	})
})
