export type EstadoCotizacionBackend =
	| 'REGISTRADA'
	| 'VIGENTE'
	| 'POR_VENCER'
	| 'VENCIDA'

/** Tipo de cobertura de una opción de cotización. */
export type TipoCobertura = 'general' | 'incendio' | 'incendio_sismo'

export const ETIQUETAS_COBERTURA: Record<TipoCobertura, string> = {
	general: 'General',
	incendio: 'Incendio',
	incendio_sismo: 'Incendio + Sismo',
}

/**
 * Una opción de cobertura de una cotización: sus tasas, asistencias y primas.
 *
 * En la opción `incendio` la parte excenta (tasa, asistencia y prima) es
 * siempre 0: la cobertura de incendio está obligatoriamente afecta a IVA.
 */
export class OpcionCobertura {
	constructor(
		public tipo_cobertura: TipoCobertura,
		public tasa_afecta: number,
		public tasa_excenta: number,
		public tasa_politica: number,
		public asistencia_afecta: number,
		public asistencia_excenta: number,
		public prima_afecta: number,
		public prima_excenta: number,
		public prima_neta: number,
		public prima_iva: number,
		public prima_bruta: number,
	) {}
}

/**
 * Una cotización de una compañía sobre un monto asegurado, con una o dos
 * opciones de cobertura (`incendio` y `incendio_sismo`, o solo `general`).
 */
export default class Cotizacion {
	constructor(
		public id: number,
		public id_company: number,
		public monto_total_asegurado: number,
		public company: string,
		public fecha_emision: string,
		public fecha_vencimiento: string,
		public estado: EstadoCotizacionBackend,
		public opciones: OpcionCobertura[],
		public nombre_archivo?: string,
	) {}
}
