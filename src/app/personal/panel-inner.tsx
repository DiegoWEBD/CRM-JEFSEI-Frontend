import { obtenerUsuarios } from '@/aplicacion/usuarios/use-cases/obtener-usuarios'
import {
	filtrosIniciales,
	queryKeyUsuarios,
} from '@/hooks/usuarios/query-key-usuarios'
import {
	QueryClient,
	dehydrate,
	HydrationBoundary,
} from '@tanstack/react-query'
import PersonalClient from './components/personal-client'

/**
 * Prefetch SSR de la consulta inicial del panel de personal: primera página
 * sin búsqueda.
 *
 * La queryKey se construye con el mismo `queryKeyUsuarios` y los mismos
 * `filtrosIniciales` que usa el hook en el cliente, para que la hidratación
 * sea efectiva y no se dispare un segundo fetch.
 */
export async function PanelInner() {
	const queryClient = new QueryClient()
	const filtros = filtrosIniciales()

	await queryClient.query({
		queryKey: queryKeyUsuarios(filtros),
		queryFn: () =>
			obtenerUsuarios({
				textoBusqueda: filtros.textoBusqueda || null,
				pagina: filtros.pagina,
				tamanoPagina: filtros.tamanoPagina,
			}),
	})

	return (
		<HydrationBoundary state={dehydrate(queryClient)}>
			<PersonalClient />
		</HydrationBoundary>
	)
}
