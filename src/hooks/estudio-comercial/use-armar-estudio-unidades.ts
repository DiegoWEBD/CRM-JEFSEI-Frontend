import {
	ArmarEstudioUnidadesResponse,
	armarEstudioUnidades,
} from '@/aplicacion/estudio-comercial/use-cases/armar-estudio-unidades/armar-estudio-unidades'
import { ArmarEstudioUnidadesRequest } from '@/aplicacion/estudio-comercial/use-cases/armar-estudio-unidades/dto/armar-estudio-unidades-request'
import { useMutation } from '@tanstack/react-query'

export const useArmarEstudioUnidades = () => {
	return useMutation<
		ArmarEstudioUnidadesResponse,
		Error,
		ArmarEstudioUnidadesRequest
	>({
		mutationFn: (request: ArmarEstudioUnidadesRequest) =>
			armarEstudioUnidades(request),
	})
}
