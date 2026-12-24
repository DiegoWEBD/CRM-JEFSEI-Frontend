import { useQuery } from '@tanstack/react-query'
import axios from 'axios'

export interface ProductoOpcion {
  id: number
  nombre: string
  codigo: string | null
  id_linea_negocio: number
  nombre_linea_negocio: string
}

interface ProductosResponse {
  data: ProductoOpcion[]
}

export const useProductosSelector = () => {
  return useQuery({
    queryKey: ['productos', 'selector-conceptos-cobertura'],
    queryFn: async () => {
      const response = await axios.get('/api/productos?tamano_pagina=100&pagina=1')
      return (response.data as ProductosResponse).data
    },
    staleTime: 60_000,
  })
}
