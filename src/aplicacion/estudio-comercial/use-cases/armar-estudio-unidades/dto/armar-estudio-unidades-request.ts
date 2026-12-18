import { TipoSeguro } from '../../../dto/tipo-seguro'

export interface ArmarEstudioUnidadesRequest {
	id_proceso_comercial: number
	ids_cotizacion: number[]
	cantidad_cuotas: number
	valor_uf: number
	tipo_seguro: TipoSeguro
}
