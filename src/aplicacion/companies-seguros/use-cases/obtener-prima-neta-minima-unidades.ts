import axios from 'axios'

export interface ObtenerPrimaNetaMinimaUnidadesResponse {
	prima_neta_minima: number | null
}

export const obtenerPrimaNetaMinimaUnidades = async (
	id: number,
): Promise<ObtenerPrimaNetaMinimaUnidadesResponse> => {
	const response = await axios.get(
		`/api/companies-seguros/${id}/prima-minima-unidades`,
	)
	return response.data
}
