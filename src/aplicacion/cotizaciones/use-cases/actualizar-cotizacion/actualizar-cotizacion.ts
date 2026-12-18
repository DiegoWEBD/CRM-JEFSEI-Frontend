import axios from 'axios'
import { ActualizarCotizacionRequest } from './dto/actualizar-cotizacion-request'

export const actualizarCotizacion = async (
	idSolicitud: number,
	idCotizacion: number,
	request: ActualizarCotizacionRequest,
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

	formData.append('eliminar_archivo', String(request.eliminar_archivo ?? false))

	const response = await axios.put(
		`/api/solicitudes-cotizacion/${idSolicitud}/cotizaciones/${idCotizacion}`,
		formData,
	)
	return response.data
}
