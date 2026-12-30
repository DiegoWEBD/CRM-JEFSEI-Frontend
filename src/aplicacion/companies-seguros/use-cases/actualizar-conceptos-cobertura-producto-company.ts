import axios from 'axios'

export interface ActualizarConceptosCoberturaProductoCompanyRequest {
  idCompany: number
  idProducto: number
  valores: { id_concepto: number; valor: string; deducible: string | null }[]
}

export const actualizarConceptosCoberturaProductoCompany = async (
  request: ActualizarConceptosCoberturaProductoCompanyRequest,
) => {
  const response = await axios.put(
    `/api/companies-seguros/${request.idCompany}/productos/${request.idProducto}/conceptos-cobertura`,
    { valores: request.valores },
  )
  return response.data
}
