import type {
	EstadoCotizacionBackend,
	TipoCobertura,
} from '@/dominio/cotizacion/cotizacion'

/** Resumen de una opción de cobertura de una cotización del panel. */
export interface OpcionCotizacionResumen {
	tipo_cobertura: TipoCobertura
	prima_neta: number
	prima_bruta: number
}

/**
 * Resumen de una cotización tal como viene embebido en cada fila del panel
 * (`GET /solicitudes-cotizacion/panel-estudios`). Sin archivo adjunto: el PDF
 * lo trae el diálogo "Ver cotizaciones" con su fetch diferido.
 */
export interface CotizacionResumen {
	id: number
	company: string
	opciones: OpcionCotizacionResumen[]
	fecha_vencimiento: string
	estado: EstadoCotizacionBackend
}
