import { ObtenerRegistrosAuditoriaResponse } from '@/aplicacion/auditoria/dtos/obtener-registros-auditoria-response'
import RegistroAuditoria from '@/dominio/registro-auditoria/registro-auditoria'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({ default: { get: vi.fn() } }))

import AuditoriaClient from '../components/auditoria-client'

const axiosGetMock = vi.mocked(axios.get)

const REGISTRO = new RegistroAuditoria(
	1,
	'2026-12-01T10:00:00.000Z',
	'AUTENTICACION',
	'LOGIN_EXITOSO',
	'EXITO',
	200,
	'11111111-1',
	'Diego Pérez',
	'192.168.1.10',
	'Mozilla/5.0',
	'id-peticion-1',
	'POST',
	'/auth/login',
	null,
	null,
	'Inicio de sesión exitoso',
	42,
)

const RESPUESTA: ObtenerRegistrosAuditoriaResponse = {
	data: [REGISTRO],
	total: 1,
	pagina: 1,
	tamano_pagina: 15,
	total_paginas: 1,
}

function renderCliente(initialData?: ObtenerRegistrosAuditoriaResponse) {
	const queryClient = new QueryClient()
	return render(
		<QueryClientProvider client={queryClient}>
			<AuditoriaClient initialData={initialData!} />
		</QueryClientProvider>,
	)
}

beforeEach(() => {
	axiosGetMock.mockResolvedValue({ data: RESPUESTA })
})

describe('AuditoriaClient — hidratación del prefetch SSR', () => {
	it('con initialData y el estado inicial (tab "TODAS") no dispara fetch al montar', async () => {
		renderCliente(RESPUESTA)

		// Los datos del prefetch se renderizan de inmediato…
		expect(screen.getAllByText('Inicio de sesión exitoso').length).toBeGreaterThan(0)
		// …y se descarta cualquier refetch tardío del montaje.
		await new Promise(resolve => setTimeout(resolve, 50))
		expect(axiosGetMock).not.toHaveBeenCalled()
	})

	it('al cambiar de tab consulta el BFF una sola vez con la categoría elegida', async () => {
		renderCliente(RESPUESTA)

		const usuario = userEvent.setup()
		await usuario.click(screen.getByRole('tab', { name: 'Conexiones' }))

		await waitFor(() => expect(axiosGetMock).toHaveBeenCalledTimes(1))
		const url = String(axiosGetMock.mock.calls[0][0])
		expect(url).toContain('/api/auditoria?')
		expect(url).toContain('categoria=AUTENTICACION')
		expect(url).toContain('pagina=1')
		expect(url).toContain('tamano_pagina=15')
	})
})
