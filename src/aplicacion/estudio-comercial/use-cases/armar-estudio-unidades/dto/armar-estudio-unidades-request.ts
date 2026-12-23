import { TipoSeguro } from '../../../dto/tipo-seguro'

/**
 * Solicitud de generación del estudio PPT de unidades.
 *
 * La configuración de montos genera un PPT por escenario (igual que el desglose):
 * `usar_monto_sugerido` agrega el escenario sugerido, `usar_monto_personalizado`
 * el personalizado (monto efectivo por unidad) y cada valor de `montos_ejemplo`
 * (total en UF) agrega el suyo repartido por el prorrateo del monto sugerido.
 */
export interface ArmarEstudioUnidadesRequest {
	id_proceso_comercial: number
	ids_cotizacion: number[]
	cantidad_cuotas: number
	valor_uf: number
	tipo_seguro: TipoSeguro
	usar_monto_sugerido: boolean
	usar_monto_personalizado: boolean
	montos_ejemplo: number[]
}
