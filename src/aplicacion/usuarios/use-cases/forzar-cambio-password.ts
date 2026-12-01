import axios from 'axios'

export interface ForzarCambioPasswordRequest {
	/** true = obligar el cambio; false = quitar la obligación. */
	obligatorio: boolean
}

export const forzarCambioPassword = async (
	rut: string,
	request: ForzarCambioPasswordRequest,
) => {
	const response = await axios.post(
		`/api/usuarios/${rut}/forzar-cambio-password`,
		request,
	)
	return response.data
}
