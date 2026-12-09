import axios from 'axios'

export interface HabilitarUsuarioRequest {
	/** true = habilitar; false = deshabilitar (revoca las sesiones del usuario). */
	habilitado: boolean
}

export const habilitarUsuario = async (
	rut: string,
	request: HabilitarUsuarioRequest,
): Promise<{ message: string }> => {
	const response = await axios.patch(`/api/usuarios/${rut}/habilitado`, request)
	return response.data
}
