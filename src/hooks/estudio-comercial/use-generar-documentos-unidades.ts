import {
	generarDocumentosUnidades,
	GenerarDocumentosUnidadesResultado,
} from '@/aplicacion/estudio-comercial/use-cases/generar-documentos-unidades/generar-documentos-unidades'
import { GenerarDocumentosUnidadesRequest } from '@/aplicacion/estudio-comercial/use-cases/generar-documentos-unidades/dto/generar-documentos-unidades-request'
import { useMutation } from '@tanstack/react-query'

export const useGenerarDocumentosUnidades = () => {
	return useMutation<GenerarDocumentosUnidadesResultado, Error, GenerarDocumentosUnidadesRequest>({
		mutationFn: (request: GenerarDocumentosUnidadesRequest) =>
			generarDocumentosUnidades(request),
	})
}
