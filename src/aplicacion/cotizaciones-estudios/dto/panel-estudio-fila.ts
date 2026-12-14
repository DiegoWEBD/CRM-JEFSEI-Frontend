import type { EstadoCotizacionBackend } from '@/dominio/cotizacion/cotizacion'
import type { Prioridad } from '@/types/prioridad/prioridad'
import type { CotizacionResumen } from './cotizacion-resumen'

export interface PanelEstudioFila {
	id: number
	id_prospecto: number
	id_proceso_comercial: number
	cliente: string
	linea_seguro: string
	ejecutivo_comercial: string
	prioridad: Prioridad
	cantidad_cotizaciones: number
	fecha: string
	vencimiento_mas_proximo: string | null
	estado: EstadoCotizacionBackend | null
	tiene_estudio: boolean
	id_estudio: number | null
	/** Resumen de las cotizaciones de la solicitud, ya incluido por el backend. */
	cotizaciones: CotizacionResumen[]
	/** Tipo de solicitud ('unidades', 'espacios_comunes', ...). Solo lo setea el
	 * wrapper del diálogo; el panel no lo trae. */
	tipo?: string
}
