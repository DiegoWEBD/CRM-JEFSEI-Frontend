import axios from 'axios'

export interface ConceptoCoberturaJson {
  id: number
  nombre: string
  orden: number
  nota: string | null
}

export interface ObtenerConceptosCoberturaResponse {
  data: ConceptoCoberturaJson[]
}

export const obtenerConceptosCobertura = async (): Promise<ObtenerConceptosCoberturaResponse> => {
  const response = await axios.get('/api/conceptos-cobertura')
  return response.data
}
