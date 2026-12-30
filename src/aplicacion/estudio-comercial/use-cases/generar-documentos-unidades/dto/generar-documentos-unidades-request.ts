/**
 * Solicitud para generar el paquete de documentos de unidades (estudio + desglose).
 *
 * Combina los parámetros necesarios para armar el estudio PPT y el desglose Excel
 * en una sola operación. El backend devuelve un ZIP con carpetas `estudio/` y
 * `desglose/`.
 */
export interface GenerarDocumentosUnidadesRequest {
	id_proceso_comercial: number
	id_solicitud: number
	ids_cotizacion: number[]
	cantidad_cuotas: number
	valor_uf: number
	tipo_seguro: 'colectiva' | 'individual'
	usar_monto_sugerido: boolean
	usar_monto_personalizado: boolean
	montos_ejemplo: number[]
}
