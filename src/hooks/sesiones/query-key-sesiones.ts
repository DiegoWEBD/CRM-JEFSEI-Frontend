/**
 * Fuente única de la queryKey y los filtros del panel de sesiones. La usan
 * el hook del cliente (`use-sesiones.ts`) y el prefetch SSR (`panel-inner.tsx`):
 * sus valores deben calzar exactamente (orden, tipos y valores —`''` no
 * `undefined`, `null` no `'null'`—) o la hidratación no se aprovecharía y se
 * dispararía un segundo fetch.
 */

export const TAMANO_PAGINA = 15

export const ESTADO_SESION_INICIAL = 'activas'

export type FiltrosSesiones = {
	textoBusqueda: string
	rutUsuario: string | null
	estado: string | null
	pagina: number
	tamanoPagina: number
}

/**
 * Estado inicial del panel: sesiones activas, página 1.
 */
export const filtrosIniciales = (): FiltrosSesiones => ({
	textoBusqueda: '',
	rutUsuario: null,
	estado: ESTADO_SESION_INICIAL,
	pagina: 1,
	tamanoPagina: TAMANO_PAGINA,
})

export const queryKeySesiones = (filtros: FiltrosSesiones) =>
	[
		'sesiones',
		filtros.textoBusqueda,
		filtros.rutUsuario,
		filtros.estado,
		filtros.pagina,
		filtros.tamanoPagina,
	] as const
