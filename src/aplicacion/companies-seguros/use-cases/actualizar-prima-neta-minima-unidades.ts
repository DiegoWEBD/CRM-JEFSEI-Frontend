import axios from 'axios'

export interface ActualizarPrimaNetaMinimaUnidadesRequest {
	id: number
	/** `null` elimina la configuración (sin piso de prima neta). */
	prima_neta_minima: number | null
}

export const actualizarPrimaNetaMinimaUnidades = async (
	request: ActualizarPrimaNetaMinimaUnidadesRequest,
) => {
	const response = await axios.put(
		`/api/companies-seguros/${request.id}/prima-minima-unidades`,
		{ prima_neta_minima: request.prima_neta_minima },
	)
	return response.data
}
