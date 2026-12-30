import type {
	ArchivosPaginadosResponse,
	ObtenerArchivosParams,
} from '@/aplicacion/archivos/use-cases/obtener-archivos/obtener-archivos'
import { obtenerArchivos } from '@/aplicacion/archivos/use-cases/obtener-archivos/obtener-archivos'
import { useQuery } from '@tanstack/react-query'

export const useObtenerArchivos = (
	idProspecto: number,
	params?: ObtenerArchivosParams,
) => {
	return useQuery<ArchivosPaginadosResponse>({
		queryKey: [
			'archivos',
			idProspecto,
			params?.pagina ?? 1,
			params?.tamano_pagina ?? 15,
			params?.texto_busqueda ?? '',
		],
		queryFn: () => obtenerArchivos(idProspecto, params),
	})
}
