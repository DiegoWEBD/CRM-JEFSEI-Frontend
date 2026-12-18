import { obtenerPrimaNetaMinimaUnidades } from '@/aplicacion/companies-seguros/use-cases/obtener-prima-neta-minima-unidades'
import { useQuery } from '@tanstack/react-query'

export const usePrimaNetaMinimaUnidades = (id: number, enabled = true) => {
	return useQuery({
		queryKey: ['companies-seguros', id, 'prima-minima-unidades'],
		queryFn: () => obtenerPrimaNetaMinimaUnidades(id),
		enabled,
	})
}
