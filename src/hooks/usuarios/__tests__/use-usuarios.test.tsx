import { ObtenerUsuariosResponse } from '@/aplicacion/usuarios/dtos/obtener-usuarios-response'
import Usuario from '@/dominio/usuario/usuario'
import {
	QueryClient,
	QueryClientProvider,
	dehydrate,
	hydrate,
} from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import axios from 'axios'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({ default: { get: vi.fn() } }))

import {
	filtrosIniciales,
	queryKeyUsuarios,
	TAMANO_PAGINA,
} from '../query-key-usuarios'
import { useUsuarios } from '../use-usuarios'

const axiosGetMock = vi.mocked(axios.get)

const USUARIO = new Usuario(
	'11.111.111-1',
	'Ana Pérez',
	'ana@test.com',
	'+56912345678',
	'Sucursal Principal',
	[{ codigo: 'EJECUTIVO_COMERCIAL', nombre: 'Ejecutivo Comercial' }] as never,
)

const RESPUESTA: ObtenerUsuariosResponse = {
	data: [USUARIO],
	total: 1,
	pagina: 1,
	tamano_pagina: TAMANO_PAGINA,
	total_paginas: 1,
}

/**
 * Simula el round-trip del prefetch SSR: el servidor guarda la consulta
 * inicial con `queryKeyUsuarios(filtrosIniciales())`, `dehydrate` la serializa
 * y el cliente la rehidrata antes del montaje del hook.
 */
function renderHookHidratado(
	params: Parameters<typeof useUsuarios>[0],
	usarPrefetchSsr = true,
) {
	const servidor = new QueryClient()
	servidor.setQueryData(queryKeyUsuarios(filtrosIniciales()), RESPUESTA)

	const queryClient = new QueryClient()
	if (usarPrefetchSsr) hydrate(queryClient, dehydrate(servidor))

	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	)
	return renderHook(() => useUsuarios(params), { wrapper })
}

beforeEach(() => {
	axiosGetMock.mockResolvedValue({ data: RESPUESTA })
})

describe('useUsuarios — hidratación del prefetch SSR', () => {
	it('con la caché hidratada y la consulta inicial no dispara fetch al montar', async () => {
		const { result } = renderHookHidratado({})

		expect(result.current.data).toBe(RESPUESTA)
		// Dale tiempo a un eventual refetch en montaje para descartarlo.
		await new Promise(resolve => setTimeout(resolve, 50))
		expect(axiosGetMock).not.toHaveBeenCalled()
	})

	it('con filtros distintos consulta el BFF con todos los query params', async () => {
		const { result } = renderHookHidratado({
			texto_busqueda: 'ana',
			pagina: 2,
			tamano_pagina: 100,
		})

		await waitFor(() => expect(result.current.isSuccess).toBe(true))

		expect(axiosGetMock).toHaveBeenCalledTimes(1)
		const url = String(axiosGetMock.mock.calls[0][0])
		expect(url).toContain('/api/usuarios?')
		expect(url).toContain('texto_busqueda=ana')
		expect(url).toContain('pagina=2')
		expect(url).toContain('tamano_pagina=100')
	})

	it('sin prefetch SSR consulta el BFF una sola vez y omite texto_busqueda', async () => {
		const { result } = renderHookHidratado({}, false)

		await waitFor(() => expect(result.current.isSuccess).toBe(true))

		expect(axiosGetMock).toHaveBeenCalledTimes(1)
		const url = String(axiosGetMock.mock.calls[0][0])
		expect(url).not.toContain('texto_busqueda')
		expect(url).toContain('pagina=1')
		expect(url).toContain(`tamano_pagina=${TAMANO_PAGINA}`)
	})

	it('con enabled: false no consulta el BFF', async () => {
		renderHookHidratado({ enabled: false })

		await new Promise(resolve => setTimeout(resolve, 50))
		expect(axiosGetMock).not.toHaveBeenCalled()
	})
})
