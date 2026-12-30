import {
  actualizarConceptosCoberturaProductoCompany,
  ActualizarConceptosCoberturaProductoCompanyRequest,
} from '@/aplicacion/companies-seguros/use-cases/actualizar-conceptos-cobertura-producto-company'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export const useActualizarConceptosCoberturaProductoCompany = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: ActualizarConceptosCoberturaProductoCompanyRequest) =>
      actualizarConceptosCoberturaProductoCompany(request),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['companies-seguros', variables.idCompany, 'productos', variables.idProducto, 'conceptos-cobertura'],
      })
    },
  })
}
