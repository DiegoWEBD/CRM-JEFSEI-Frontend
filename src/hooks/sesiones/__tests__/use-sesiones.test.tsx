import { ObtenerSesionesResponse } from '@/aplicacion/sesiones/dtos/obtener-sesiones-response'
import Sesion from '@/dominio/sesion/sesion'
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
	queryKeySesiones,
	TAMANO_PAGINA,
} from '../query-key-sesiones'
import { useSesiones } from '../use-sesiones'

const axiosGetMock = vi.mocked(axios.get)

const SESION = new Sesion(
	'00000000-0000-0000-0000-000000000001',
	'11.111.111-1',
	'Ana Pérez',
	'192.168.1.1',
	'Mozilla/5.0',
	'Chrome',
	'2026-12-09T10:00:00Z',
	null,
	30,
	true,
	null,
	null,
)

const RESPUESTA: ObtenerSesionesResponse = {
	data: [SESION],
	total: 1,
	pagina: 1,
	tamano_pagina: TAMANO_PAGINA,
	total_paginas: 1,
}

/**
 * Simula el round-trip del prefetch SSR: el servidor guarda la consulta
 * inicial con `queryKeySesiones(filtrosIniciales())`, `dehydrate` la serializa
 * y el cliente la rehidrata antes del montaje del hook.
 */
function renderHookHidratado(
	params: Parameters<typeof useSesiones>[0],
	usarPrefetchSsr = true,
) {
	const servidor = new QueryClient()
	servidor.setQueryData(queryKeySesiones(filtrosIniciales()), RESPUESTA)

	const queryClient = new QueryClient()
	if (usarPrefetchSsr) hydrate(queryClient, dehydrate(servidor))

	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	)
	return renderHook(() => useSesiones(params), { wrapper })
}

beforeEach(() => {
	axiosGetMock.mockResolvedValue({ data: RESPUESTA })
})

describe('useSesiones — hidratación del prefetch SSR', () => {
	it('con la caché hidratada y la consulta inicial no dispara fetch al montar', async () => {
		const { result } = renderHookHidratado(filtrosIniciales())

		expect(result.current.data).toBe(RESPUESTA)
		// Dale tiempo a un eventual refetch en montaje para descartarlo.
		await new Promise(resolve => setTimeout(resolve, 50))
		expect(axiosGetMock).not.toHaveBeenCalled()
	})

	it('con filtros distintos consulta el BFF con todos los query params', async () => {
		const { result } = renderHookHidratado({
			textoBusqueda: 'ana',
			rutUsuario: '11.111.111-1',
			estado: 'todas',
			pagina: 2,
			tamanoPagina: 100,
		})

		await waitFor(() => expect(result.current.isSuccess).toBe(true))

		expect(axiosGetMock).toHaveBeenCalledTimes(1)
		const url = String(axiosGetMock.mock.calls[0][0])
		expect(url).toContain('/api/sesiones?')
		expect(url).toContain('texto_busqueda=ana')
		expect(url).toContain('rut_usuario=11.111.111-1')
		expect(url).toContain('estado=todas')
		expect(url).toContain('pagina=2')
		expect(url).toContain('tamano_pagina=100')
	})

	it('sin prefetch SSR consulta el BFF una sola vez y omite los filtros vacíos', async () => {
		const { result } = renderHookHidratado(
			{
				textoBusqueda: '',
				rutUsuario: null,
				estado: null,
				pagina: 1,
			},
			false,
		)

		await waitFor(() => expect(result.current.isSuccess).toBe(true))

		expect(axiosGetMock).toHaveBeenCalledTimes(1)
		const url = String(axiosGetMock.mock.calls[0][0])
		expect(url).not.toContain('texto_busqueda')
		expect(url).not.toContain('rut_usuario')
		expect(url).not.toContain('estado')
		expect(url).toContain('pagina=1')
		expect(url).toContain(`tamano_pagina=${TAMANO_PAGINA}`)
	})
})
