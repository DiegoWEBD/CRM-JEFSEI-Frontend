import axios from 'axios'

export interface ValorConceptoCoberturaJson {
  id_concepto: number
  valor: string
  deducible: string | null
}

export interface ObtenerConceptosCoberturaProductoCompanyResponse {
  data: ValorConceptoCoberturaJson[]
}

export const obtenerConceptosCoberturaProductoCompany = async (
  idCompany: number,
  idProducto: number,
): Promise<ObtenerConceptosCoberturaProductoCompanyResponse> => {
  const response = await axios.get(
    `/api/companies-seguros/${idCompany}/productos/${idProducto}/conceptos-cobertura`,
  )
  return response.data
}
