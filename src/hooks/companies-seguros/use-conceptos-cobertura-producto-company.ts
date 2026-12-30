import { obtenerConceptosCoberturaProductoCompany } from '@/aplicacion/companies-seguros/use-cases/obtener-conceptos-cobertura-producto-company'
import { useQuery } from '@tanstack/react-query'

export const useConceptosCoberturaProductoCompany = (
  idCompany: number,
  idProducto: number | null,
) => {
  return useQuery({
    queryKey: ['companies-seguros', idCompany, 'productos', idProducto, 'conceptos-cobertura'],
    queryFn: () => obtenerConceptosCoberturaProductoCompany(idCompany, idProducto as number),
    enabled: idProducto != null,
  })
}
