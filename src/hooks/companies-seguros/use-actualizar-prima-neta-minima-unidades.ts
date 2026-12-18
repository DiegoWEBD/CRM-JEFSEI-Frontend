import {
	actualizarPrimaNetaMinimaUnidades,
	ActualizarPrimaNetaMinimaUnidadesRequest,
} from '@/aplicacion/companies-seguros/use-cases/actualizar-prima-neta-minima-unidades'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export const useActualizarPrimaNetaMinimaUnidades = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (request: ActualizarPrimaNetaMinimaUnidadesRequest) =>
			actualizarPrimaNetaMinimaUnidades(request),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['companies-seguros'] })
		},
	})
}
