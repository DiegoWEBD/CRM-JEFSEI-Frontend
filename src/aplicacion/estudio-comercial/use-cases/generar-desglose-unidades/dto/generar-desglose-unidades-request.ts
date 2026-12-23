import { TipoSeguro } from '../../../dto/tipo-seguro'

/**
 * Solicitud del Excel de desglose por unidad.
 *
 * `tipo_seguro` distingue el colectivo del individual: en el individual se
 * aplica la prima neta mínima por compañía sobre cada unidad.
 *
 * La configuración de montos genera una hoja por opción. `usar_monto_sugerido`
 * agrega la hoja «Monto sugerido», `usar_monto_personalizado` agrega «Monto
 * personalizado» (monto personalizado por unidad o, si no existe, el sugerido)
 * y cada valor de `montos_ejemplo` (total en UF) agrega la suya, repartido por
 * el prorrateo del monto sugerido. Pueden convivir.
 */
export interface GenerarDesgloseUnidadesRequest {
	id_solicitud: number
	ids_cotizacion: number[]
	cantidad_cuotas: number
	valor_uf: number
	tipo_seguro: TipoSeguro
	usar_monto_sugerido: boolean
	usar_monto_personalizado: boolean
	montos_ejemplo: number[]
}
