import { simularFetch, type FetchSimulado } from '@/test/helpers/fetch-simulado'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
	STALE_TIME_UF,
	URL_API_UF,
	useUfValue,
	type ObtenerValorUfOpciones,
} from '../use-uf-value'

const RESPUESTA_UF = { unidad: 'UF', fecha: '2026-12-16', valor: 41558.04 }

function crearWrapper() {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false } },
	})
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	)
	return { wrapper, queryClient }
}

function renderHookUf(opciones: ObtenerValorUfOpciones = {}) {
	const { wrapper, queryClient } = crearWrapper()
	return {
		...renderHook(() => useUfValue(opciones), { wrapper }),
		queryClient,
	}
}

describe('useUfValue — valor de la UF desde valor-uf.cl', () => {
	let fetchSimulado: FetchSimulado

	beforeEach(() => {
		fetchSimulado = simularFetch(() => ({
			status: 200,
			json: RESPUESTA_UF,
		}))
	})

	afterEach(() => {
		fetchSimulado.restaurar()
		vi.useRealTimers()
	})

	it('consulta valor-uf.cl directamente y devuelve el valor del día', async () => {
		const { result } = renderHookUf()

		await waitFor(async () => {
			expect(await result.current.refrescar()).toBe(41558.04)
		})

		expect(fetchSimulado.llamadas[0]!.url).toBe(URL_API_UF)
	})

	it('no consulta al montar: solo bajo demanda (botón)', () => {
		renderHookUf()

		expect(fetchSimulado.llamadas).toHaveLength(0)
	})

	it('con la respuesta fresca (staleTime) no vuelve a consultar', async () => {
		const { result } = renderHookUf()

		await result.current.refrescar()
		expect(fetchSimulado.llamadas).toHaveLength(1)

		await result.current.refrescar()
		expect(fetchSimulado.llamadas).toHaveLength(1)
	})

	it('vuelve a consultar cuando la respuesta ya está vencida', async () => {
		vi.useFakeTimers()
		const { result } = renderHookUf()

		await result.current.refrescar()
		expect(fetchSimulado.llamadas).toHaveLength(1)

		vi.advanceTimersByTime(STALE_TIME_UF + 1)
		await result.current.refrescar()
		expect(fetchSimulado.llamadas).toHaveLength(2)
	})

	it('devuelve null si la API no responde, y reintenta en el siguiente clic', async () => {
		const { result } = renderHookUf()

		fetchSimulado.restaurar()
		fetchSimulado = simularFetch(() => {
			throw new Error('network down')
		})

		expect(await result.current.refrescar()).toBeNull()
		// El fallo no queda cacheado: el siguiente clic vuelve a intentarlo.
		expect(await result.current.refrescar()).toBeNull()
		// 2 llamadas por intento (retry: 1) × 2 clics.
		expect(fetchSimulado.llamadas).toHaveLength(4)
	})

	it('devuelve null si la respuesta no trae un valor numérico', async () => {
		const { result } = renderHookUf()

		fetchSimulado.restaurar()
		fetchSimulado = simularFetch(() => ({ status: 200, json: { valor: 'x' } }))

		expect(await result.current.refrescar()).toBeNull()
	})

	it('devuelve null ante una respuesta de error del servidor', async () => {
		const { result } = renderHookUf()

		fetchSimulado.restaurar()
		fetchSimulado = simularFetch(() => ({ status: 503, json: {} }))

		expect(await result.current.refrescar()).toBeNull()
	})

	it('corta la petición con el timeout y el campo queda editable a mano', async () => {
		const { result } = renderHookUf({ timeoutMs: 5 })

		fetchSimulado.restaurar()
		fetchSimulado = simularFetch(() => {
			throw new Error('TimeoutError: signal timed out')
		})

		expect(await result.current.refrescar()).toBeNull()
	})
})
