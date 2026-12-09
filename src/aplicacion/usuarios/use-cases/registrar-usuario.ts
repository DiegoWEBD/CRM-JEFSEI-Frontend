import axios from 'axios'

/**
 * Datos básicos para el alta de usuario (decisiones D-B / D-C).
 *
 * El backend (`POST /usuarios`) ya no recibe `password` ni `codigo_roles`
 * (`extra='forbid'`): la contraseña temporal la genera el sistema y se
 * devuelve una sola vez; los roles se asignan aparte con
 * `USUARIO_ASIGNAR_ROLES`.
 */
export interface RegistrarUsuarioRequest {
	rut: string
	nombre: string
	correo: string | null
	telefono: string | null
	id_sucursal: number
	meta_mensual_uf: number | null
	porcentaje_comision: number | null
}

export interface RegistrarUsuarioResponse {
	message: string
	/** Se muestra una sola vez; el usuario la cambia en su próximo login. */
	contrasena_temporal: string
}

export const registrarUsuario = async (
	request: RegistrarUsuarioRequest,
): Promise<RegistrarUsuarioResponse> => {
	const response = await axios.post('/api/usuarios', request)
	return response.data
}
