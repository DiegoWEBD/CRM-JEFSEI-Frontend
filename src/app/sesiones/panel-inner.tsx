import { obtenerSesiones } from '@/aplicacion/sesiones/use-cases/obtener-sesiones'
import {
	filtrosIniciales,
	queryKeySesiones,
} from '@/hooks/sesiones/query-key-sesiones'
import {
	QueryClient,
	dehydrate,
	HydrationBoundary,
} from '@tanstack/react-query'
import SesionesClient from './components/sesiones-client'

/**
 * Prefetch SSR de la consulta inicial: sesiones activas, página 1.
 *
 * La queryKey se construye con el mismo `queryKeySesiones` y los mismos
 * `filtrosIniciales` que usa el hook en el cliente, para que la hidratación
 * sea efectiva y no se dispare un segundo fetch.
 */
export async function PanelInner() {
	const queryClient = new QueryClient()
	const filtros = filtrosIniciales()

	await queryClient.query({
		queryKey: queryKeySesiones(filtros),
		queryFn: () =>
			obtenerSesiones({
				textoBusqueda: filtros.textoBusqueda,
				rutUsuario: filtros.rutUsuario,
				estado: filtros.estado,
				pagina: filtros.pagina,
				tamanoPagina: filtros.tamanoPagina,
			}),
	})

	return (
		<HydrationBoundary state={dehydrate(queryClient)}>
			<SesionesClient />
		</HydrationBoundary>
	)
}
