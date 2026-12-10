import { ObtenerRegistrosAuditoriaResponse } from '@/aplicacion/auditoria/dtos/obtener-registros-auditoria-response'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import {
	esConsultaInicial,
	queryKeyAuditoria,
	TAMANO_PAGINA,
	type FiltrosAuditoria,
} from './query-key-auditoria'

export type UseRegistrosAuditoriaParams = {
	initialData?: ObtenerRegistrosAuditoriaResponse
} & Omit<FiltrosAuditoria, 'tamanoPagina'> & {
		tamanoPagina?: number
	}

/**
 * Listado paginado de registros de auditoría para el panel.
 *
 * La queryKey se construye con `queryKeyAuditoria` —la misma que usa el
 * prefetch SSR (`panel-inner.tsx`)—: sus valores deben calzar exactamente
 * (orden, tipos y valores) o la hidratación no se aprovecharía y se
 * dispararía un segundo fetch.
 */
export const useRegistrosAuditoria = ({
	initialData,
	categoria,
	evento,
	textoBusqueda,
	fechaDesde,
	fechaHasta,
	ipOrigen,
	pagina,
	tamanoPagina = TAMANO_PAGINA,
}: UseRegistrosAuditoriaParams) => {
	const filtros: FiltrosAuditoria = {
		categoria,
		evento,
		textoBusqueda,
		fechaDesde,
		fechaHasta,
		ipOrigen,
		pagina,
		tamanoPagina,
	}

	return useQuery({
		queryKey: queryKeyAuditoria(filtros),
		queryFn: async () => {
			const params = new URLSearchParams()
			if (categoria) params.set('categoria', categoria)
			if (evento) params.set('evento', evento)
			if (textoBusqueda) params.set('texto_busqueda', textoBusqueda)
			if (fechaDesde) params.set('fecha_desde', fechaDesde)
			if (fechaHasta) params.set('fecha_hasta', fechaHasta)
			if (ipOrigen) params.set('ip_origen', ipOrigen)
			params.set('pagina', String(pagina))
			params.set('tamano_pagina', String(tamanoPagina))

			const response = await axios.get(`/api/auditoria?${params.toString()}`)
			return response.data as ObtenerRegistrosAuditoriaResponse
		},
		initialData: esConsultaInicial(filtros) ? initialData : undefined,
		placeholderData: keepPreviousData,
		// Los datos del prefetch SSR deben sobrevivir el montaje sin un segundo
		// fetch: con staleTime 0 la query hidratada se considera obsoleta al
		// instante y se volvería a consultar. Las invalidaciones por mutaciones
		// siguen forzando el refetch.
		staleTime: 30_000,
	})
}
