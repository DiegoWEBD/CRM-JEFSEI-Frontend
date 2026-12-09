import axios from 'axios'

/**
 * Datos básicos de un usuario (decisión D-1a).
 *
 * La contraseña, los roles y el estado `habilitado` se gestionan por
 * endpoints separados (`password-temporal`, `roles`, `habilitado`). El
 * backend rechaza esos campos aquí (`extra='forbid'`).
 */
export interface ActualizarUsuarioRequest {
	rut: string
	nombre: string
	correo: string | null
	telefono: string | null
	id_sucursal: number
	meta_mensual_uf: number | null
	porcentaje_comision: number | null
}

export const actualizarUsuario = async (
	request: ActualizarUsuarioRequest,
): Promise<{ message: string }> => {
	const response = await axios.put(`/api/usuarios/${request.rut}`, request)
	return response.data
}
