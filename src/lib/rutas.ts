/**
 * Utilidades de rutas para los redirects de autenticación.
 *
 * El parámetro `next` de /login viaja en la URL, por lo que su valor lo
 * controla quien navega: solo se aceptan rutas internas para no convertir
 * el login en un open redirect.
 */

/** Rutas accesibles sin sesión activa. */
const RUTAS_PUBLICAS = ['/login']

/** Pantalla dedicada al cambio de contraseña obligatorio. */
export const RUTA_CAMBIO_PASSWORD = '/cambiar-password'

export function esRutaPublica(pathname: string): boolean {
	return RUTAS_PUBLICAS.includes(pathname)
}

/**
 * Con cambio de contraseña pendiente, ¿hay que redirigir a la pantalla
 * dedicada? Se redirige siempre que no se esté ya en ella. Con `pathname`
 * desconocido (null) no se redirige: la guardia del cliente cubre ese caso.
 */
export function debeRedirigirCambioPassword(
	pathname: string | null | undefined,
): boolean {
	if (!pathname) return false
	return pathname !== RUTA_CAMBIO_PASSWORD
}

/**
 * URL de la pantalla de cambio de contraseña, conservando en `?next=` la ruta
 * actual para volver a ella tras el cambio (mismo criterio anti open-redirect
 * que el login).
 */
export function urlCambioPasswordConDestino(
	pathname: string | null | undefined,
	search = '',
): string {
	if (!pathname || pathname === RUTA_CAMBIO_PASSWORD) return RUTA_CAMBIO_PASSWORD

	const destino = `${pathname}${search}`
	if (destino === '/' || !destinoSeguro(destino)) return RUTA_CAMBIO_PASSWORD

	return `${RUTA_CAMBIO_PASSWORD}?next=${encodeURIComponent(destino)}`
}

/**
 * Valida un destino `next` para el redirect tras el login.
 *
 * Acepta solo rutas internas (`/...`) que no sean rutas públicas (para no
 * redirigir en bucle). Devuelve `null` ante cualquier otra cosa: URLs
 * absolutas, `//host`, `/\host` o valores vacíos.
 */
export function destinoSeguro(next: string | null | undefined): string | null {
	if (!next || !next.startsWith('/') || next.startsWith('//')) return null

	const url = new URL(next, 'http://destino.invalid')
	// Un destino como `/\host` resuelve a otro origen: se descarta.
	if (url.origin !== 'http://destino.invalid') return null
	if (esRutaPublica(url.pathname)) return null

	return next
}

/**
 * Destino al visitar /cambiar-password sin cambio pendiente: la pantalla es
 * exclusiva del cambio obligatorio. Respeta `?next=` si es una ruta interna
 * segura; si no existe (o apunta a la propia pantalla, para no dar vueltas)
 * va a /perfil, donde el cambio voluntario está disponible en un diálogo.
 */
export function destinoSinCambioPendiente(
	next: string | null | undefined,
): string {
	const destino = destinoSeguro(next)
	if (!destino) return '/perfil'

	const { pathname } = new URL(destino, 'http://destino.invalid')
	return pathname === RUTA_CAMBIO_PASSWORD ? '/perfil' : destino
}

/**
 * URL de /login para un usuario sin sesión, conservando en `?next=` la ruta
 * que intentaba visitar para volver a ella tras autenticarse.
 */
export function urlLoginConDestino(pathname: string, search = ''): string {
	const destino = `${pathname}${search}`
	if (destino === '/' || !destinoSeguro(destino)) return '/login'
	return `/login?next=${encodeURIComponent(destino)}`
}
