import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/hooks/sesiones/use-revocar-sesion', () => ({
	useRevocarSesion: vi.fn(),
}))
vi.mock('@/hooks/sesiones/use-revocar-todas-sesiones-usuario', () => ({
	useRevocarTodasSesionesUsuario: vi.fn(),
}))

import DialogRevocarSesion from '@/app/sesiones/components/dialog-revocar-sesion'
import Sesion from '@/dominio/sesion/sesion'
import { useRevocarSesion } from '@/hooks/sesiones/use-revocar-sesion'
import { useRevocarTodasSesionesUsuario } from '@/hooks/sesiones/use-revocar-todas-sesiones-usuario'

const useRevocarSesionMock = vi.mocked(useRevocarSesion)
const useRevocarTodasMock = vi.mocked(useRevocarTodasSesionesUsuario)

function sesionFixture(): Sesion {
	return new Sesion(
		's-1',
		'11.111.111-1',
		'Ana Pérez',
		'1.2.3.4',
		'Mozilla/5.0',
		'Chrome',
		'2026-01-01T10:00:00Z',
		null,
		30,
		true,
		null,
		null,
	)
}

let revocarMutate: ReturnType<typeof vi.fn>
let revocarTodasMutate: ReturnType<typeof vi.fn>
let cerrarDialog: ReturnType<typeof vi.fn<() => void>>

function renderDialogo() {
	return render(
		<DialogRevocarSesion sesion={sesionFixture()} cerrarDialog={cerrarDialog} />,
	)
}

beforeEach(() => {
	vi.clearAllMocks()
	revocarMutate = vi.fn()
	revocarTodasMutate = vi.fn()
	cerrarDialog = vi.fn<() => void>()
	useRevocarSesionMock.mockReturnValue({
		mutate: revocarMutate,
		isPending: false,
	} as never)
	useRevocarTodasMock.mockReturnValue({
		mutate: revocarTodasMutate,
		isPending: false,
	} as never)
})

describe('DialogRevocarSesion — reautenticación (L-10)', () => {
	it('deshabilita las acciones sin contraseña', () => {
		renderDialogo()

		expect(
			screen.getByRole('button', { name: /Revocar este dispositivo/ }),
		).toBeDisabled()
		expect(
			screen.getByRole('button', { name: /Revocar todos los dispositivos/ }),
		).toBeDisabled()
	})

	it('envía la contraseña al revocar este dispositivo', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.type(screen.getByLabelText(/Contraseña actual/), 'clave')
		await user.click(
			screen.getByRole('button', { name: /Revocar este dispositivo/ }),
		)

		expect(revocarMutate).toHaveBeenCalledWith(
			{ sesionId: 's-1', contrasenaReautenticacion: 'clave' },
			{ onSuccess: expect.any(Function) },
		)
	})

	it('envía la contraseña al revocar todos los dispositivos', async () => {
		const user = userEvent.setup()
		renderDialogo()

		await user.type(screen.getByLabelText(/Contraseña actual/), 'clave')
		await user.click(
			screen.getByRole('button', { name: /Revocar todos los dispositivos/ }),
		)

		expect(revocarTodasMutate).toHaveBeenCalledWith(
			{ rutUsuario: '11.111.111-1', contrasenaReautenticacion: 'clave' },
			{ onSuccess: expect.any(Function) },
		)
	})
})