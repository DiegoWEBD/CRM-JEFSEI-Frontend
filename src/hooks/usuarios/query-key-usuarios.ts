/**
 * Fuente única de la queryKey y los filtros del listado de usuarios. La usan
 * el hook del cliente (`use-usuarios.ts`) y el prefetch SSR del panel de
 * personal (`panel-inner.tsx`): sus valores deben calzar exactamente (orden,
 * tipos y valores) o la hidratación no se aprovecharía y se dispararía un
 * segundo fetch.
 */

export const TAMANO_PAGINA = 7

export type FiltrosUsuarios = {
	textoBusqueda: string
	pagina: number
	tamanoPagina: number
}

/**
 * Estado inicial del panel de personal: primera página sin búsqueda.
 */
export const filtrosIniciales = (): FiltrosUsuarios => ({
	textoBusqueda: '',
	pagina: 1,
	tamanoPagina: TAMANO_PAGINA,
})

export const queryKeyUsuarios = (filtros: FiltrosUsuarios) =>
	['usuarios', filtros.textoBusqueda, filtros.pagina, filtros.tamanoPagina] as const
