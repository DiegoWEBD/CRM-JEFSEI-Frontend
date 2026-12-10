import { ObtenerRegistrosAuditoriaResponse } from '@/aplicacion/auditoria/dtos/obtener-registros-auditoria-response'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import axios from 'axios'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({ default: { get: vi.fn() } }))

import { filtrosIniciales, type FiltrosAuditoria } from '../query-key-auditoria'
import { useRegistrosAuditoria } from '../use-registros-auditoria'

const axiosGetMock = vi.mocked(axios.get)

const RESPUESTA: ObtenerRegistrosAuditoriaResponse = {
	data: [],
	total: 0,
	pagina: 1,
	tamano_pagina: 15,
	total_paginas: 1,
}

function renderHookConQuery(
	filtros: FiltrosAuditoria,
	initialData?: ObtenerRegistrosAuditoriaResponse,
) {
	const queryClient = new QueryClient()
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	)
	return renderHook(
		() => useRegistrosAuditoria({ initialData, ...filtros }),
		{ wrapper },
	)
}

beforeEach(() => {
	axiosGetMock.mockResolvedValue({ data: RESPUESTA })
})

describe('useRegistrosAuditoria — hidratación', () => {
	it('con initialData y consulta inicial usa los datos sin disparar fetch', async () => {
		const { result } = renderHookConQuery(filtrosIniciales(), RESPUESTA)

		expect(result.current.data).toBe(RESPUESTA)
		// Dale tiempo a un eventual refetch en montaje para descartarlo.
		await new Promise(resolve => setTimeout(resolve, 50))
		expect(axiosGetMock).not.toHaveBeenCalled()
	})

	it('con filtros distintos consulta el BFF con todos los query keys', async () => {
		const { result } = renderHookConQuery({
			...filtrosIniciales(),
			categoria: 'ACCION_NEGOCIO',
			evento: 'PROSPECTO_CREADO',
			textoBusqueda: 'torres',
			fechaDesde: '2026-12-01',
			fechaHasta: '2026-12-09',
			ipOrigen: '192.168.1.10',
			pagina: 2,
		})

		await waitFor(() => expect(result.current.isSuccess).toBe(true))

		expect(axiosGetMock).toHaveBeenCalledTimes(1)
		const url = String(axiosGetMock.mock.calls[0][0])
		expect(url).toContain('/api/auditoria?')
		expect(url).toContain('categoria=ACCION_NEGOCIO')
		expect(url).toContain('evento=PROSPECTO_CREADO')
		expect(url).toContain('texto_busqueda=torres')
		expect(url).toContain('fecha_desde=2026-12-01')
		expect(url).toContain('fecha_hasta=2026-12-09')
		expect(url).toContain('ip_origen=192.168.1.10')
		expect(url).toContain('pagina=2')
		expect(url).toContain('tamano_pagina=15')
	})

	it('sin filtros omite categoria/evento/búsqueda/fechas/ip', async () => {
		const { result } = renderHookConQuery(filtrosIniciales())

		await waitFor(() => expect(result.current.isSuccess).toBe(true))

		const url = String(axiosGetMock.mock.calls[0][0])
		expect(url).not.toContain('categoria=')
		expect(url).not.toContain('evento=')
		expect(url).not.toContain('texto_busqueda')
		expect(url).not.toContain('fecha_desde')
		expect(url).not.toContain('fecha_hasta')
		expect(url).not.toContain('ip_origen')
		expect(url).toContain('pagina=1')
		expect(url).toContain('tamano_pagina=15')
	})
})
