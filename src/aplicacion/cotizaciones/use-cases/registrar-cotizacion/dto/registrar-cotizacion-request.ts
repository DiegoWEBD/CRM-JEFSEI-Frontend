import type { TipoCobertura } from '@/dominio/cotizacion/cotizacion'

/** Modo de registro de una opción: por tasa o por prima. */
export type ModoCotizacion = 'tasa' | 'prima'

/** Una opción de cobertura cotizada en la solicitud. */
export interface OpcionCotizacionRequest {
  tipo_cobertura: TipoCobertura
  modo: ModoCotizacion
  tasa_afecta?: number
  tasa_excenta?: number
  tasa_politica?: number
  prima_afecta?: number
  prima_excenta?: number
  asistencia_afecta: number
  asistencia_excenta: number
}

export interface RegistrarCotizacionRequest {
  monto_total_asegurado: number
  id_company: number
  fecha_emision: string
  fecha_vencimiento: string
  /** Opciones de cobertura, enviadas como JSON al backend. */
  opciones: OpcionCotizacionRequest[]
  archivo?: File
}
