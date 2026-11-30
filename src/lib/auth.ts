import { cookies } from 'next/headers'
import { TokenJwt, TokenPayload } from '@/dtos/token-payload'
import { obtenerUsuarioActual } from '@/aplicacion/auth/use-cases/obtener-usuario-actual'

/**
 * Obtiene la sesión del usuario decodificando el JWT del access token.
 *
 * Solo lectura: NO refresca tokens (eso lo hace proxy.ts en page loads
 * y /api/auth/refresh en SPA). Si el token expiró devuelve null.
 *
 * Devuelve los claims del JWT (TokenJwt): los permisos no viajan en el
 * token, para la sesión completa ver `obtenerSesionCompleta`.
 */
export async function getSession(): Promise<TokenJwt | null> {
	const cookieStore = await cookies()

	const token = cookieStore.get('token')?.value

	if (!token) return null

	try {
		const payload: TokenJwt = JSON.parse(
			Buffer.from(token.split('.')[1], 'base64').toString(),
		)

		const nowInSeconds = Math.floor(Date.now() / 1000)

		if (payload.exp > nowInSeconds) {
			return payload
		}

		// Token expirado: el proxy ya se encargó de refrescar en page loads.
		// Si llegamos aquí, no había refresh_token válido.
		return null
	} catch {
		return null
	}
}

/**
 * Sesión completa para renderizado: identidad/exp del JWT + roles y permisos
 * frescos desde GET /auth/me (los permisos no viajan en el token).
 *
 * - Si el backend rechaza la sesión (revocada/expirada) devuelve null: la
 *   sesión no existe aunque el JWT no haya expirado.
 * - Si /auth/me falla (red/backend caído) degrada con los claims del token
 *   (los tokens antiguos aún traen permisos): los guards del frontend
 *   ocultan contenido y el backend sigue siendo quien autoriza.
 */
export async function obtenerSesionCompleta(): Promise<TokenPayload | null> {
	const payload = await getSession()

	if (!payload) return null

	const remoto = await obtenerUsuarioActual()

	if (remoto.estado === 'no_autenticado') return null

	if (remoto.estado === 'ok') {
		return {
			rut: remoto.datos.rut,
			nombre: remoto.datos.nombre,
			exp: payload.exp,
			sid: payload.sid,
			jti: payload.jti,
			codigo_roles: remoto.datos.roles.map(rol => rol.codigo),
			nombre_roles: remoto.datos.roles.map(rol => rol.nombre),
			codigo_permisos: remoto.datos.permisos,
			requiere_cambio_password:
				remoto.datos.requiere_cambio_password ?? false,
		}
	}

	return {
		...payload,
		codigo_permisos: payload.codigo_permisos ?? [],
		requiere_cambio_password: payload.requiere_cambio_password ?? false,
	}
}

export async function hasRole(role: string) {
	const session = await getSession()

	if (!session) return false

	return session.codigo_roles.includes(role)
}

export async function hasSomeRole(roles: string[]) {
	const session = await getSession()

	if (!session) return false

	return session.codigo_roles.some(role => roles.includes(role))
}