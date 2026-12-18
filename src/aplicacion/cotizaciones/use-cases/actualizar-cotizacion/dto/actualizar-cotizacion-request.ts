import type { OpcionCotizacionRequest } from '@/aplicacion/cotizaciones/use-cases/registrar-cotizacion/dto/registrar-cotizacion-request'

export interface ActualizarCotizacionRequest {
	monto_total_asegurado: number
	id_company: number
	fecha_emision: string
	fecha_vencimiento: string
	/** Opciones de cobertura, enviadas como JSON al backend. */
	opciones: OpcionCotizacionRequest[]
	archivo?: File
	eliminar_archivo?: boolean
}
