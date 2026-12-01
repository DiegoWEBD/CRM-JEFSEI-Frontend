import axios from 'axios'
import { headers } from 'next/headers'
import {
	esErrorCambioPasswordRequerido,
	marcarErrorCambioPasswordRequerido,
	marcarErrorSesionExpirada,
	marcarErrorSinPermisos,
} from '@/lib/errores'

export const axiosClient = axios.create({
	baseURL: process.env.API_URL,
})

// Reenvía al backend la IP real, el user-agent y el id de trazabilidad de la
// petición original del navegador. Sin esto, el backend solo ve la IP del
// servidor Next y la auditoría perdería el origen real de cada acción.
axiosClient.interceptors.request.use(async config => {
	try {
		const requestHeaders = await headers()
		const forwardedFor = requestHeaders.get('x-forwarded-for')
		const ipReal =
			forwardedFor?.split(',')[0]?.trim() ||
			requestHeaders.get('x-real-ip')?.trim()
		const userAgent = requestHeaders.get('user-agent')
		const requestId = requestHeaders.get('x-request-id')

		if (ipReal) config.headers['x-real-ip'] = ipReal
		if (userAgent) config.headers['user-agent'] = userAgent
		config.headers['x-request-id'] = requestId || crypto.randomUUID()
	} catch {
		// Fuera del scope de una petición (p. ej. render estático): se envía
		// sin headers de trazabilidad.
	}
	return config
})

/**
 * Los errores de sesión (401) y de cambio de contraseña pendiente (403
 * `CAMBIO_PASSWORD_REQUERIDO`) NO se resuelven con `redirect()` aquí: en una
 * navegación suave (clic en el sidebar) Next resolvería la redirección sin
 * re-renderizar el layout y la app se mostraría con el sidebar encima de la
 * pantalla de destino. Se estampa el digest y `error.tsx` redirige con
 * `window.location.replace`, una recarga completa en la que el layout vuelve a
 * renderizarse con la decisión correcta (ver `error-fallback.tsx`).
 */
axiosClient.interceptors.response.use(
	response => response,
	async error => {
		// Un 403 es una denegación definitiva (no se resuelve refrescando el
		// token). Se estampa el digest correspondiente sin reemplazar el
		// AxiosError —que el BFF reenvía con `normalizarErrorServidor` y que
		// error.tsx reconoce incluso tras la serialización Server → Client.
		if (esErrorCambioPasswordRequerido(error)) {
			return Promise.reject(marcarErrorCambioPasswordRequerido(error))
		}

		if (axios.isAxiosError(error) && error.response?.status === 403) {
			return Promise.reject(marcarErrorSinPermisos(error))
		}

		if (axios.isAxiosError(error) && error.response?.status === 401) {
			return Promise.reject(marcarErrorSesionExpirada(error))
		}

		return Promise.reject(error)
	},
)
