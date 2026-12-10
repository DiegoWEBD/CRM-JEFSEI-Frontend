import Cotizacion from '@/dominio/cotizacion/cotizacion'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'

export const useCotizaciones = (idSolicitud: number) => {
  return useQuery<Cotizacion[]>({
    queryKey: ['cotizaciones', idSolicitud],
    queryFn: async () => {
      const response = await axios.get(
        `/api/solicitudes-cotizacion/${idSolicitud}/cotizaciones`,
      )
      return response.data
    },
    enabled: !!idSolicitud,
    // La data vive poco en pantalla y las mutaciones invalidan explícitamente
    // ['cotizaciones', idSolicitud]; 30s evita el refetch al remontar el tab.
    staleTime: 30_000,
  })
}
