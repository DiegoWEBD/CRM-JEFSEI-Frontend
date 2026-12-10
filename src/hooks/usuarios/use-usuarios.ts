import { ObtenerUsuariosResponse } from '@/aplicacion/usuarios/dtos/obtener-usuarios-response'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import {
	queryKeyUsuarios,
	TAMANO_PAGINA,
	type FiltrosUsuarios,
} from './query-key-usuarios'

type UseUsuariosParams = {
	texto_busqueda?: string
	pagina?: number
	tamano_pagina?: number
	enabled?: boolean
}

/**
 * Listado paginado de usuarios.
 *
 * La queryKey se construye con `queryKeyUsuarios` —la misma que usa el prefetch
 * SSR del panel de personal (`panel-inner.tsx`)—: sus valores deben calzar
 * exactamente (orden, tipos y valores) o la hidratación no se aprovecharía y se
 * dispararía un segundo fetch.
 */
export const useUsuarios = (filtros: UseUsuariosParams) => {
	const filtrosUsuarios: FiltrosUsuarios = {
		textoBusqueda: filtros.texto_busqueda ?? '',
		pagina: filtros.pagina ?? 1,
		tamanoPagina: filtros.tamano_pagina ?? TAMANO_PAGINA,
	}
	const { textoBusqueda, pagina, tamanoPagina } = filtrosUsuarios

	return useQuery<ObtenerUsuariosResponse>({
		queryKey: queryKeyUsuarios(filtrosUsuarios),
		queryFn: async () => {
			const params = new URLSearchParams()
			if (textoBusqueda) params.set('texto_busqueda', textoBusqueda)
			params.set('pagina', String(pagina))
			params.set('tamano_pagina', String(tamanoPagina))

			const response = await axios.get(`/api/usuarios?${params.toString()}`)
			return response.data
		},
		enabled: filtros.enabled ?? true,
		// Los datos del prefetch SSR deben sobrevivir el montaje sin un segundo
		// fetch: con staleTime 0 la query hidratada se considera obsoleta al
		// instante y se volvería a consultar. Las invalidaciones por mutaciones
		// siguen forzando el refetch.
		staleTime: 30_000,
	})
}
