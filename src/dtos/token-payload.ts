/**
 * Sesión completa del usuario: lo que devuelve `/api/auth/get-session`.
 *
 * `codigo_permisos` no viaja en el JWT: el BFF lo trae fresco desde
 * `GET /auth/me` y lo mezcla aquí (ver `obtenerSesionCompleta` en lib/auth).
 */
export type TokenPayload = {
	rut: string
	nombre: string
	exp: number
	sid?: string
	jti?: string
	codigo_roles: string[]
	nombre_roles: string[]
	codigo_permisos: string[]
	/** Cambio de contraseña pendiente (flag forzada o contraseña vencida). */
	requiere_cambio_password: boolean
}

/**
 * Claims que realmente viajan en el JWT de acceso. La lista de permisos no:
 * es O(100+) y su peso en las cookies de rotación disparaba los 502 de
 * nginx. Puede venir en tokens emitidos antes del cambio (formato viejo).
 */
export type TokenJwt = Omit<TokenPayload, 'codigo_permisos' | 'requiere_cambio_password'> & {
	codigo_permisos?: string[]
	requiere_cambio_password?: boolean
}
