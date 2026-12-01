import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/hooks/seguridad/use-configuracion-seguridad', () => ({
	useConfiguracionSeguridad: vi.fn(),
}))
vi.mock('@/hooks/seguridad/use-guardar-configuracion-seguridad', () => ({
	useGuardarConfiguracionSeguridad: vi.fn(),
}))

import PoliticaPasswordCard from '@/app/personal/components/politica-password-card'
import { useConfiguracionSeguridad } from '@/hooks/seguridad/use-configuracion-seguridad'
import { useGuardarConfiguracionSeguridad } from '@/hooks/seguridad/use-guardar-configuracion-seguridad'
import { renderConSesion } from '@/test/helpers/render-con-sesion'
import { payloadSesion } from '@/test/fixtures/sesion'

const useConfiguracionSeguridadMock = vi.mocked(useConfiguracionSeguridad)
const useGuardarMock = vi.mocked(useGuardarConfiguracionSeguridad)

let mutateAsync: ReturnType<typeof vi.fn>

function configurarMocks(configuracion: {
	vigencia_password_valor: number | null
	vigencia_password_unidad: 'DIAS' | 'MESES' | null
}) {
	useConfiguracionSeguridadMock.mockReturnValue({
		data: {
			...configuracion,
			actualizado_por: null,
			actualizado_en: null,
		},
		isFetching: false,
	} as never)
	mutateAsync = vi.fn().mockResolvedValue({})
	useGuardarMock.mockReturnValue({
		mutateAsync,
		isPending: false,
	} as never)
}

async function renderTarjeta() {
	return renderConSesion(payloadSesion(), <PoliticaPasswordCard />)
}

beforeEach(() => {
	vi.clearAllMocks()
})

describe('PoliticaPasswordCard — vigencia máxima de contraseña', () => {
	it('muestra la política vigente en el formulario', async () => {
		configurarMocks({ vigencia_password_valor: 3, vigencia_password_unidad: 'MESES' })

		await renderTarjeta()

		expect(screen.getByLabelText('Vigencia máxima')).toHaveValue(3)
		expect(screen.getByLabelText('Unidad')).toBeInTheDocument()
		expect(screen.getByText('Vigencia actual: 3 meses')).toBeInTheDocument()
	})

	it('muestra "Sin vigencia" cuando la vigencia está desactivada', async () => {
		configurarMocks({ vigencia_password_valor: null, vigencia_password_unidad: null })

		await renderTarjeta()

		expect(screen.getByText('Sin vigencia')).toBeInTheDocument()
	})

	it('guarda la vigencia con la unidad seleccionada', async () => {
		configurarMocks({ vigencia_password_valor: null, vigencia_password_unidad: null })
		const user = userEvent.setup()

		await renderTarjeta()

		await user.type(screen.getByLabelText('Vigencia máxima'), '3')
		await user.click(screen.getByLabelText('Unidad'))
		await user.click(await screen.findByRole('option', { name: 'Meses' }))
		await user.click(screen.getByRole('button', { name: 'Guardar' }))

		await waitFor(() =>
			expect(mutateAsync).toHaveBeenCalledWith({
				vigencia_password_valor: 3,
				vigencia_password_unidad: 'MESES',
			}),
		)
	})

	it('con el valor vacío desactiva la vigencia', async () => {
		configurarMocks({ vigencia_password_valor: 3, vigencia_password_unidad: 'MESES' })
		const user = userEvent.setup()

		await renderTarjeta()

		const input = screen.getByLabelText('Vigencia máxima')
		await user.clear(input)
		await user.click(screen.getByRole('button', { name: 'Guardar' }))

		await waitFor(() =>
			expect(mutateAsync).toHaveBeenCalledWith({
				vigencia_password_valor: null,
				vigencia_password_unidad: null,
			}),
		)
	})
})
