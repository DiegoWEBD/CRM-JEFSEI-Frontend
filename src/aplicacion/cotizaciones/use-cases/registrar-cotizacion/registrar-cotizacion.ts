import axios from 'axios'
import { RegistrarCotizacionRequest } from './dto/registrar-cotizacion-request'

export const registrarCotizacion = async (
  idSolicitud: number,
  request: RegistrarCotizacionRequest,
) => {
  const formData = new FormData()
  formData.append('monto_total_asegurado', String(request.monto_total_asegurado))
  formData.append('id_company', String(request.id_company))
  formData.append('fecha_emision', request.fecha_emision)
  formData.append('fecha_vencimiento', request.fecha_vencimiento)
  formData.append('opciones', JSON.stringify(request.opciones))

  if (request.archivo) {
    formData.append('archivo', request.archivo)
  }

  const response = await axios.post(
    `/api/solicitudes-cotizacion/${idSolicitud}/cotizaciones`,
    formData,
  )
  return response.data
}
