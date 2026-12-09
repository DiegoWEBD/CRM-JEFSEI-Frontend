import { obtenerRegistrosAuditoria } from '@/aplicacion/auditoria/use-cases/obtener-registros-auditoria'
import {
	filtrosIniciales,
	queryKeyAuditoria,
} from '@/hooks/auditoria/query-key-auditoria'
import {
	QueryClient,
	dehydrate,
	HydrationBoundary,
} from '@tanstack/react-query'
import AuditoriaClient from './components/auditoria-client'

/**
 * Prefetch SSR de la consulta inicial del panel: tab "TODAS" (sin categoría),
 * página 1 con tamaño de página 15.
 *
 * La queryKey se construye con el mismo `queryKeyAuditoria` y los mismos
 * `filtrosIniciales` que usa el hook en el cliente, para que la hidratación
 * sea efectiva y no se dispare un segundo fetch.
 *
 * No se leen `searchParams` de la URL a propósito: el panel arranca siempre
 * en la primera página y los filtros viven en el estado cliente.
 */
export async function PanelInner() {
	const queryClient = new QueryClient()
	const filtros = filtrosIniciales()

	const initialData = await queryClient.query({
		queryKey: queryKeyAuditoria(filtros),
		queryFn: () =>
			obtenerRegistrosAuditoria({
				categoria: filtros.categoria,
				evento: filtros.evento,
				textoBusqueda: filtros.textoBusqueda,
				fechaDesde: filtros.fechaDesde,
				fechaHasta: filtros.fechaHasta,
				ipOrigen: filtros.ipOrigen,
				pagina: filtros.pagina,
				tamanoPagina: filtros.tamanoPagina,
			}),
	})

	return (
		<HydrationBoundary state={dehydrate(queryClient)}>
			<AuditoriaClient initialData={initialData} />
		</HydrationBoundary>
	)
}
