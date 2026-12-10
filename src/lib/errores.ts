import axios from 'axios'

export class UnauthorizedError extends Error {
	constructor(mensaje = 'No tienes permiso para acceder a este recurso.') {
		super(mensaje)
		this.name = 'UnauthorizedError'
	}
}

/**
 * Digest con el que se marcan los errores HTTP 403 (sin permisos).
 *
 * En un render de servidor, Next serializa el error hacia `error.tsx` y en
 * producción solo sobrevive `digest` (el `message` se redacta). Next respeta un
 * digest ya presente en el error, así que marcarlo aquí es lo que permite
 * reconocer el 403 aunque el error cruce la serialización Server → Client.
 */
export const DIGEST_SIN_PERMISOS = 'SIN_PERMISOS'

/** Estampa el digest de "sin permisos" sobre un error 403, sin reemplazarlo. */
export function marcarErrorSinPermisos<TError extends object>(
	error: TError,
): TError & { digest: string } {
	return Object.assign(error, { digest: DIGEST_SIN_PERMISOS })
}

/**
 * Detecta errores de "sin permisos" (HTTP 403):
 * - los marcados con `DIGEST_SIN_PERMISOS` (incluye los serializados en SSR);
 * - errores de axios con status 403 lanzados en el cliente, que llegan completos.
 */
export function esErrorSinPermisos(error: unknown): boolean {
	if (typeof error !== 'object' || error === null) return false
	if ((error as { digest?: unknown }).digest === DIGEST_SIN_PERMISOS) return true
	return axios.isAxiosError(error) && error.response?.status === 403
}

/** Código con el que el backend marca el 403 de cambio de contraseña pendiente. */
export const CODIGO_CAMBIO_PASSWORD_REQUERIDO = 'CAMBIO_PASSWORD_REQUERIDO'

/**
 * Digest del 403 de cambio de contraseña pendiente. Es el mismo código del
 * backend: al estamparlo como digest, el error sobrevive la serialización
 * Server → Client y `error.tsx` puede redirigir a la pantalla de cambio.
 */
export const DIGEST_CAMBIO_PASSWORD_REQUERIDO = CODIGO_CAMBIO_PASSWORD_REQUERIDO

/** Estampa el digest de "cambio de contraseña pendiente" sin reemplazar el error. */
export function marcarErrorCambioPasswordRequerido<TError extends object>(
	error: TError,
): TError & { digest: string } {
	return Object.assign(error, { digest: DIGEST_CAMBIO_PASSWORD_REQUERIDO })
}

/**
 * Detecta el 403 de cambio de contraseña pendiente: el usuario tiene la flag
 * forzada o la contraseña vencida y no puede operar hasta cambiarla. El
 * backend envía el código junto al detalle de la respuesta; los errores
 * serializados en SSR llegan solo con el digest.
 */
export function esErrorCambioPasswordRequerido(error: unknown): boolean {
	if (typeof error !== 'object' || error === null) return false
	if ((error as { digest?: unknown }).digest === DIGEST_CAMBIO_PASSWORD_REQUERIDO) {
		return true
	}
	if (axios.isAxiosError(error)) {
		return (
			error.response?.data?.codigo === CODIGO_CAMBIO_PASSWORD_REQUERIDO
		)
	}
	return (
		(error as { codigo?: unknown }).codigo === CODIGO_CAMBIO_PASSWORD_REQUERIDO
	)
}

/**
 * Digest del 401 de sesión inválida (token malformado, sesión revocada o
 * expirada, usuario deshabilitado): el usuario debe volver a autenticarse.
 */
export const DIGEST_SESION_EXPIRADA = 'SESION_EXPIRADA'

/** Estampa el digest de "sesión expirada" sin reemplazar el error. */
export function marcarErrorSesionExpirada<TError extends object>(
	error: TError,
): TError & { digest: string } {
	return Object.assign(error, { digest: DIGEST_SESION_EXPIRADA })
}

/**
 * Detecta la sesión inválida (HTTP 401):
 * - los marcados con `DIGEST_SESION_EXPIRADA` (incluye los serializados en SSR);
 * - errores de axios con status 401 lanzados en el cliente, que llegan completos;
 * - `UnauthorizedError`.
 */
export function esErrorSesionExpirada(error: unknown): boolean {
	if (typeof error !== 'object' || error === null) return false
	if ((error as { digest?: unknown }).digest === DIGEST_SESION_EXPIRADA) return true
	if ((error as { name?: unknown }).name === 'UnauthorizedError') return true
	return axios.isAxiosError(error) && error.response?.status === 401
}

/**
 * Mensaje que el backend envía en el cuerpo de un error HTTP (`error`, `detail`
 * o `message`), tal cual lo devolvió el servidor — p. ej. "Contraseña de
 * reautenticación incorrecta". Devuelve `null` si la respuesta no trae ninguno.
 */
export function mensajeDeErrorServidor(error: unknown): string | null {
	const data = (
		error as {
			response?: {
				data?: { error?: unknown; detail?: unknown; message?: unknown }
			}
		}
	)?.response?.data
	const mensaje = data?.error ?? data?.detail ?? data?.message
	if (typeof mensaje === 'string' && mensaje.trim() !== '') return mensaje
	return null
}

/**
 * Detecta el error que lanza `redirect()` de Next (`NEXT_REDIRECT`): no es un
 * error de la aplicación sino un redirect en curso. Los `catch` intermedios de
 * los use cases deben relanzarlo; si lo tragan, el redirect se pierde y la
 * pantalla sigue con datos rotos.
 */
export function esErrorRedireccion(error: unknown): boolean {
	if (typeof error !== 'object' || error === null) return false
	const digest = (error as { digest?: unknown }).digest
	return typeof digest === 'string' && digest.startsWith('NEXT_REDIRECT')
}
