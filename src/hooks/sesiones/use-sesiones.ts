import { ObtenerSesionesResponse } from '@/aplicacion/sesiones/dtos/obtener-sesiones-response'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import {
	queryKeySesiones,
	TAMANO_PAGINA,
	type FiltrosSesiones,
} from './query-key-sesiones'

type UseSesionesParams = Omit<FiltrosSesiones, 'tamanoPagina'> & {
	tamanoPagina?: number
}

/**
 * Listado paginado de sesiones para el panel de administración.
 *
 * La queryKey se construye con `queryKeySesiones` —la misma que usa el prefetch
 * SSR (`panel-inner.tsx`)—: sus valores deben calzar exactamente (orden, tipos
 * y valores) o la hidratación no se aprovecharía y se dispararía un segundo
 * fetch.
 */
export const useSesiones = ({
	textoBusqueda,
	rutUsuario,
	estado,
	pagina,
	tamanoPagina = TAMANO_PAGINA,
}: UseSesionesParams) => {
	const filtros: FiltrosSesiones = {
		textoBusqueda,
		rutUsuario,
		estado,
		pagina,
		tamanoPagina,
	}

	return useQuery<ObtenerSesionesResponse>({
		queryKey: queryKeySesiones(filtros),
		queryFn: async () => {
			const params = new URLSearchParams()
			if (textoBusqueda) params.set('texto_busqueda', textoBusqueda)
			if (rutUsuario) params.set('rut_usuario', rutUsuario)
			if (estado) params.set('estado', estado)
			params.set('pagina', String(pagina))
			params.set('tamano_pagina', String(tamanoPagina))

			const response = await axios.get<ObtenerSesionesResponse>(
				`/api/sesiones?${params.toString()}`,
			)
			return response.data
		},
		placeholderData: keepPreviousData,
		// Los datos del prefetch SSR deben sobrevivir el montaje sin un segundo
		// fetch: con staleTime 0 la query hidratada se considera obsoleta al
		// instante y se volvería a consultar. Las invalidaciones por mutaciones
		// siguen forzando el refetch.
		staleTime: 30_000,
	})
}
