'use client'

import { PanelEstudioFila } from '@/aplicacion/cotizaciones-estudios/dto/panel-estudio-fila'
import DialogGenerarEstudio, {
	type ConfiguracionEstudio,
} from '@/components/paneles/cotizaciones-estudios-emitidos/dialog-generar-estudio'
import DialogGenerarEstudioUnidades from '@/components/paneles/cotizaciones-estudios-emitidos/dialog-generar-estudio-unidades'
import type SolicitudCotizacion from '@/dominio/solicitud-cotizacion/solicitud-cotizacion'

type DialogGenerarEstudioWrapperProps = {
	solicitud: SolicitudCotizacion
	idProcesoComercial: number
	idProspecto: number
	nombreCliente: string
	lineaNegocioNombre: string
	nombreEjecutivo: string
	configuracion?: ConfiguracionEstudio
	open: boolean
	onOpenChange: (open: boolean) => void
}

export default function DialogGenerarEstudioWrapper({
	solicitud,
	idProspecto,
	idProcesoComercial,
	nombreCliente,
	lineaNegocioNombre,
	nombreEjecutivo,
	configuracion,
	open,
	onOpenChange,
}: DialogGenerarEstudioWrapperProps) {
	const fila: PanelEstudioFila = {
		id: solicitud.id,
		id_prospecto: idProspecto,
		id_proceso_comercial: idProcesoComercial,
		cliente: nombreCliente,
		linea_seguro: lineaNegocioNombre,
		ejecutivo_comercial: nombreEjecutivo,
		cantidad_cotizaciones: solicitud.cantidad_cotizaciones,
		prioridad: solicitud.prioridad,
		fecha: solicitud.fecha,
		tiene_estudio: false,
		id_estudio: null,
		vencimiento_mas_proximo: null,
		estado: null,
		cotizaciones: [],
		tipo: solicitud.tipo,
	}

	if (solicitud.tipo === 'unidades') {
		return (
			<DialogGenerarEstudioUnidades
				fila={fila}
				open={open}
				onOpenChange={onOpenChange}
			/>
		)
	}

	return (
		<DialogGenerarEstudio
			fila={fila}
			open={open}
			onOpenChange={onOpenChange}
			configuracionEstudio={configuracion}
		/>
	)
}
