import axios from 'axios'
import { ArmarEstudioUnidadesRequest } from './dto/armar-estudio-unidades-request'

export interface ArmarEstudioUnidadesResponse {
	archivo_base64: string
	nombre_archivo: string
}

export const armarEstudioUnidades = async (
	request: ArmarEstudioUnidadesRequest,
): Promise<ArmarEstudioUnidadesResponse> => {
	const response = await axios.post('/api/estudio-comercial/unidades', request)
	return response.data
}
