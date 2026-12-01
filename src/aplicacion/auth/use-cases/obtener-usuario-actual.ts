import axios from 'axios'
import { cookies } from 'next/headers'
import { axiosClient } from '@/infraestructura/axios/axios-client'
import { esErrorRedireccion } from '@/lib/errores'

/** Roles y permisos frescos que devuelve el backend en GET /auth/me. */
export type SesionBackend = {
	rut: string
	nombre: string
	roles: { codigo: string; nombre: string }[]
	permisos: string[]
	requiere_cambio_password: boolean
}

/**
 * Resultado de consultar la sesión actual al backend.
 * - 'ok': roles y permisos frescos desde BD.
 * - 'no_autenticado': el backend rechazó la sesión (revocada o expirada).
 * - 'error': fallo de red o del backend; el caller degrada con los claims
 *   del token.
 */
export type ResultadoUsuarioActual =
	| { estado: 'ok'; datos: SesionBackend }
	| { estado: 'no_autenticado' }
	| { estado: 'error' }

/**
 * Consulta GET /auth/me con las cookies del request para obtener los roles
 * y permisos del usuario desde la base de datos. Los permisos no viajan en
 * el JWT (ver token-payload.ts), así que esta es su fuente fresca.
 */
export const obtenerUsuarioActual = async (): Promise<ResultadoUsuarioActual> => {
	const cookieStore = await cookies()

	try {
		const axiosResponse = await axiosClient.get<SesionBackend>('/auth/me', {
			headers: {
				Cookie: cookieStore.toString(),
			},
		})
		return { estado: 'ok', datos: axiosResponse.data }
	} catch (error) {
		// El redirect del interceptor (sesión inválida en un render de página)
		// debe propagarse tal cual: si se degradara a 'error', el layout seguiría
		// renderizando con claims viejos y el redirect se perdería.
		if (esErrorRedireccion(error)) throw error
		if (axios.isAxiosError(error) && error.response?.status === 401) {
			return { estado: 'no_autenticado' }
		}
		return { estado: 'error' }
	}
}
