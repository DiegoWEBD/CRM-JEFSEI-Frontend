import axios from 'axios'
import type Archivo from '@/dominio/archivo/archivo'

export type ArchivosPaginadosResponse = {
	data: Archivo[]
	total: number
	pagina: number
	tamano_pagina: number
	total_paginas: number
}

export type ObtenerArchivosParams = {
	pagina?: number
	tamano_pagina?: number
	texto_busqueda?: string
}

export const obtenerArchivos = async (
	idProspecto: number,
	params?: ObtenerArchivosParams,
): Promise<ArchivosPaginadosResponse> => {
	const response = await axios.get(`/api/prospectos/${idProspecto}/archivos`, {
		params,
	})
	return response.data
}
