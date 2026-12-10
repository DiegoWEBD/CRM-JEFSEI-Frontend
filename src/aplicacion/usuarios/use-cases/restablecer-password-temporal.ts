import axios from 'axios'

export interface RestablecerPasswordTemporalResponse {
	message: string
	/** Se muestra una sola vez; el usuario la cambia en su próximo login. */
	contrasena_temporal: string
}

export const restablecerPasswordTemporal = async (
	rut: string,
): Promise<RestablecerPasswordTemporalResponse> => {
	const response = await axios.post(`/api/usuarios/${rut}/password-temporal`)
	return response.data
}
