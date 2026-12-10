import Cotizacion from '@/dominio/cotizacion/cotizacion'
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

import { useCotizaciones } from '../use-cotizaciones'

const axiosGetMock = vi.mocked(axios.get)

const COTIZACIONES = [
	{ id: 5, company: 'Compañía', nombre_archivo: 'cotizacion.pdf' },
] as unknown as Cotizacion[]

function crearCliente() {
	return new QueryClient()
}

function renderHookConCliente(queryClient: QueryClient, idSolicitud = 5) {
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	)
	return renderHook(() => useCotizaciones(idSolicitud), { wrapper })
}

beforeEach(() => {
	axiosGetMock.mockResolvedValue({ data: COTIZACIONES })
})

describe('useCotizaciones — caché entre tabs', () => {
	it('con la caché hidratada (remontar el tab) no dispara fetch al montar', async () => {
		const servidor = crearCliente()
		servidor.setQueryData(['cotizaciones', 5], COTIZACIONES)

		const queryClient = crearCliente()
		hydrate(queryClient, dehydrate(servidor))

		renderHookConCliente(queryClient)

		await waitFor(() => expect(axiosGetMock).not.toHaveBeenCalled())
	})

	it('sin caché consulta el BFF una sola vez', async () => {
		const { result } = renderHookConCliente(crearCliente())

		await waitFor(() => expect(result.current.data).toEqual(COTIZACIONES))
		expect(axiosGetMock).toHaveBeenCalledTimes(1)
		expect(axiosGetMock).toHaveBeenCalledWith(
			'/api/solicitudes-cotizacion/5/cotizaciones',
		)
	})

	it('al remontar con data fresca (staleTime) no vuelve a consultar', async () => {
		const queryClient = crearCliente()

		const primero = renderHookConCliente(queryClient)
		await waitFor(() => expect(axiosGetMock).toHaveBeenCalledTimes(1))
		primero.unmount()

		renderHookConCliente(queryClient)

		await waitFor(() => expect(axiosGetMock).toHaveBeenCalledTimes(1))
	})

	it('con idSolicitud inválido no consulta el BFF', () => {
		renderHookConCliente(crearCliente(), 0)

		expect(axiosGetMock).not.toHaveBeenCalled()
	})
})
