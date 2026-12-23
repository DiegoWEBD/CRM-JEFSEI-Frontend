import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { armarEstudioUnidadesMock } = vi.hoisted(() => ({
	armarEstudioUnidadesMock: vi.fn(),
}))

vi.mock(
	'@/aplicacion/estudio-comercial/use-cases/armar-estudio-unidades/armar-estudio-unidades',
	() => ({
		armarEstudioUnidades: armarEstudioUnidadesMock,
	}),
)

import { useArmarEstudioUnidades } from '@/hooks/estudio-comercial/use-armar-estudio-unidades'

function wrapperDe(queryClient: QueryClient) {
	function QueryClientProviderDePruebas({ children }: { children: ReactNode }) {
		return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	}
	QueryClientProviderDePruebas.displayName = 'QueryClientProviderDePruebas'
	return QueryClientProviderDePruebas
}

const REQUEST = {
	id_proceso_comercial: 10,
	ids_cotizacion: [3, 4],
	cantidad_cuotas: 12,
	valor_uf: 39000,
	tipo_seguro: 'colectiva' as const,
	usar_monto_sugerido: true,
	usar_monto_personalizado: false,
	montos_ejemplo: [],
}

describe('useArmarEstudioUnidades', () => {
	beforeEach(() => {
		armarEstudioUnidadesMock.mockReset()
	})

	it('arma el estudio de unidades con el request', async () => {
		const respuesta = { archivo_base64: 'ZG9jeA==', nombre_archivo: 'estudio_unidades_10.pptx' }
		armarEstudioUnidadesMock.mockResolvedValue(respuesta)

		const queryClient = new QueryClient()
		const { result } = renderHook(() => useArmarEstudioUnidades(), {
			wrapper: wrapperDe(queryClient),
		})

		const salida = await result.current.mutateAsync(REQUEST)

		expect(armarEstudioUnidadesMock).toHaveBeenCalledWith(REQUEST)
		expect(salida).toEqual(respuesta)
	})

	it('propaga el error del servidor', async () => {
		armarEstudioUnidadesMock.mockRejectedValue(new Error('La cotización no pertenece'))

		const queryClient = new QueryClient()
		const { result } = renderHook(() => useArmarEstudioUnidades(), {
			wrapper: wrapperDe(queryClient),
		})

		await expect(result.current.mutateAsync(REQUEST)).rejects.toThrow(
			'La cotización no pertenece',
		)
	})
})
