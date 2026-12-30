import { obtenerConceptosCobertura } from '@/aplicacion/companies-seguros/use-cases/obtener-conceptos-cobertura'
import { useQuery } from '@tanstack/react-query'

export const useConceptosCobertura = () => {
  return useQuery({
    queryKey: ['conceptos-cobertura'],
    queryFn: obtenerConceptosCobertura,
    staleTime: 60_000,
  })
}
