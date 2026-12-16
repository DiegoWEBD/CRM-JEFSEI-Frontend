'use client'

import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'

/**
 * Valor de la UF del día, tomado directo de valor-uf.cl desde el navegador
 * (la API acepta peticiones de otros dominios), sin pasar por el BFF.
 *
 * Fuente: https://valor-uf.cl/api/v1/uf/hoy.json (datos oficiales del SII y
 * del Banco Central). Si no responde, el usuario puede ingresar la UF a mano.
 */
export const URL_API_UF = 'https://valor-uf.cl/api/v1/uf/hoy.json'
export const CLAVE_CONSULTA_UF = ['uf', 'diaria'] as const

/** valor-uf.cl permite reutilizar la respuesta por 5 minutos. */
export const STALE_TIME_UF = 5 * 60 * 1000
/** Timeout: la API responde en ~200 ms; esto cubre un caso lento sin colgar al usuario. */
export const TIMEOUT_UF_MS = 10_000

export interface ObtenerValorUfOpciones {
	timeoutMs?: number
}

async function obtenerValorUf(
	timeoutMs: number = TIMEOUT_UF_MS,
): Promise<number | null> {
	// Sin try/catch: los fallos deben quedar en la query como error, para que
	// React Query no cachee un valor vacío como si fuera válido.
	const res = await fetch(URL_API_UF, {
		signal: AbortSignal.timeout(timeoutMs),
	})
	if (!res.ok) throw new Error(`Respuesta ${res.status} de la API de UF`)
	const data = await res.json()
	const valor = data?.valor
	if (typeof valor !== 'number' || !Number.isFinite(valor)) {
		throw new Error('Respuesta de la API de UF sin valor numérico')
	}
	return valor
}

export function useUfValue({ timeoutMs }: ObtenerValorUfOpciones = {}) {
	const queryClient = useQueryClient()
	const { isFetching } = useQuery<number | null>({
		queryKey: CLAVE_CONSULTA_UF,
		queryFn: () => obtenerValorUf(timeoutMs),
		staleTime: STALE_TIME_UF,
		gcTime: STALE_TIME_UF,
		// Un reintento cubre caídas transitorias sin esperar demasiado.
		retry: 1,
		// Solo consulta bajo demanda (botón), nunca al montar.
		enabled: false,
	})

	/**
	 * Devuelve el valor del día. Si la respuesta fresca está en caché la sirve
	 * sin ir a la red; en otro caso consulta la API. Nunca rechaza, para que
	 * los llamadores puedan seguir con la edición manual del campo.
	 */
	const refrescar = useCallback(async (): Promise<number | null> => {
		const estado = queryClient.getQueryState<number | null>(CLAVE_CONSULTA_UF)
		const fresco =
			estado?.data !== undefined &&
			estado.dataUpdatedAt > Date.now() - STALE_TIME_UF
		if (fresco && estado.data !== undefined) {
			return estado.data
		}
		try {
			const data = await queryClient.fetchQuery<number | null>({
				queryKey: CLAVE_CONSULTA_UF,
				queryFn: () => obtenerValorUf(timeoutMs),
				staleTime: STALE_TIME_UF,
				gcTime: STALE_TIME_UF,
				retry: 1,
			})
			return typeof data === 'number' ? data : null
		} catch {
			// silencioso: el usuario puede editar manualmente
			return null
		}
	}, [queryClient, timeoutMs])

	return { cargando: isFetching, refrescar }
}
