/**
 * Fuente única de la queryKey y los filtros del panel de auditoría. La usan
 * el hook del cliente y el prefetch SSR (`panel-inner.tsx`): sus valores deben
 * calzar exactamente (orden, tipos y valores) o la hidratación no se
 * aprovecharía y se dispararía un segundo fetch.
 */

export const TAMANO_PAGINA = 15

export type FiltrosAuditoria = {
	categoria: string | null
	evento: string | null
	textoBusqueda: string
	fechaDesde: string | null
	fechaHasta: string | null
	ipOrigen: string
	pagina: number
	tamanoPagina: number
}

/**
 * Estado inicial del panel: tab "TODAS" (sin categoría), página 1.
 */
export const filtrosIniciales = (): FiltrosAuditoria => ({
	categoria: null,
	evento: null,
	textoBusqueda: '',
	fechaDesde: null,
	fechaHasta: null,
	ipOrigen: '',
	pagina: 1,
	tamanoPagina: TAMANO_PAGINA,
})

export const queryKeyAuditoria = (filtros: FiltrosAuditoria) =>
	[
		'auditoria',
		filtros.categoria,
		filtros.evento,
		filtros.textoBusqueda,
		filtros.fechaDesde,
		filtros.fechaHasta,
		filtros.ipOrigen,
		filtros.pagina,
		filtros.tamanoPagina,
	] as const

export const esConsultaInicial = (filtros: FiltrosAuditoria) =>
	filtros.categoria === null &&
	filtros.evento === null &&
	filtros.textoBusqueda === '' &&
	filtros.fechaDesde === null &&
	filtros.fechaHasta === null &&
	filtros.ipOrigen === '' &&
	filtros.pagina === 1 &&
	filtros.tamanoPagina === TAMANO_PAGINA
