'use client'

import { Badge } from '@/components/badge'
import type SolicitudCotizacion from '@/dominio/solicitud-cotizacion/solicitud-cotizacion'
import {
	ESTADO_COTIZACION_PERFIL_BADGE,
	ESTADO_COTIZACION_PERFIL_LABELS,
	ESTADO_ESTUDIO_PERFIL_BADGE,
	ESTADO_ESTUDIO_PERFIL_LABELS,
} from '@/lib/estados-cotizaciones'
import { TIPO_LINEA_LABELS } from '@/lib/solicitud-cotizacion-catalogo'
import { formatearFecha } from '@/utils/formatear-fecha'

type TabSolicitudProps = {
	solicitud: SolicitudCotizacion
}

/**
 * Tab "Solicitud": resumen de la solicitud. 100% presentacional — todos los
 * datos vienen de la lista de solicitudes, sin queries propias.
 */
export default function TabSolicitud({ solicitud }: TabSolicitudProps) {
	const nombreEjecutivo =
		solicitud.nombre_ejecutivo_comercial || solicitud.ejecutivo_comercial

	const tieneCotizaciones = solicitud.cantidad_cotizaciones > 0
	const tieneEstudio = solicitud.estudio_disponible === true

	const hasDetalles =
		(solicitud.tipo === 'vida_guardia' && solicitud.numero_guardias != null) ||
		solicitud.monto_asegurado != null ||
		(solicitud.tipo === 'accidentes_personales' &&
			solicitud.actividades &&
			solicitud.actividades.length > 0) ||
		(solicitud.tipo === 'rc_condominio' &&
			(solicitud.actividad_del_condominio || solicitud.limite != null))

	return (
		<dl className='space-y-2.5 pt-3 text-sm'>
			<div>
				<dt className='text-xs font-medium uppercase tracking-wide text-muted-foreground'>
					Información general
				</dt>
			</div>

			<div>
				<dt className='text-xs text-muted-foreground'>Producto</dt>
				<dd className='font-medium text-foreground'>
					{solicitud.producto ||
						TIPO_LINEA_LABELS[
							solicitud.tipo as keyof typeof TIPO_LINEA_LABELS
						] ||
						solicitud.tipo}
				</dd>
			</div>

			{solicitud.rut_ejecutivo_comercial || nombreEjecutivo ? (
				<div>
					<dt className='text-xs text-muted-foreground'>Gestión comercial</dt>
					<dd className='font-medium text-foreground'>{nombreEjecutivo}</dd>
				</div>
			) : null}

			<div>
				<dt className='text-xs text-muted-foreground'>Fecha de solicitud</dt>
				<dd className='font-medium text-foreground'>
					{formatearFecha(new Date(solicitud.fecha), 'dd-MM-yyyy HH:mm')}
				</dd>
			</div>

			{hasDetalles ? (
				<>
					<div className='pt-1'>
						<dt className='text-xs font-medium uppercase tracking-wide text-muted-foreground'>
							Detalles del seguro
						</dt>
					</div>

					{solicitud.tipo === 'vida_guardia' &&
					solicitud.numero_guardias != null ? (
						<div>
							<dt className='text-xs text-muted-foreground'>
								Número de guardias
							</dt>
							<dd className='font-medium text-foreground'>
								{solicitud.numero_guardias}
							</dd>
						</div>
					) : null}

					{solicitud.monto_asegurado != null ? (
						<div>
							<dt className='text-xs text-muted-foreground'>Monto asegurado</dt>
							<dd className='font-medium text-foreground'>
								{solicitud.monto_asegurado.toLocaleString('es-CL')}
							</dd>
						</div>
					) : null}

					{solicitud.tipo === 'accidentes_personales' &&
					solicitud.actividades &&
					solicitud.actividades.length > 0 ? (
						<div>
							<dt className='mb-1 text-xs text-muted-foreground'>
								Actividades aseguradas
							</dt>
							<dd className='space-y-1'>
								{solicitud.actividades.map((act, i) => (
									<div
										key={i}
										className='flex items-center justify-between gap-2 rounded-md border border-border/80 bg-muted/20 px-2 py-1.5'
									>
										<span className='text-sm text-foreground'>
											{act.actividad}
										</span>
										<Badge variant='outline' className='shrink-0 text-xs'>
											{act.numero_asegurados} asegurado
											{act.numero_asegurados !== 1 ? 's' : ''}
										</Badge>
									</div>
								))}
							</dd>
						</div>
					) : null}

					{solicitud.tipo === 'rc_condominio' ? (
						<>
							{solicitud.actividad_del_condominio ? (
								<div>
									<dt className='text-xs text-muted-foreground'>
										Actividad del condominio
									</dt>
									<dd className='font-medium text-foreground'>
										{solicitud.actividad_del_condominio}
									</dd>
								</div>
							) : null}
							{solicitud.limite != null ? (
								<div>
									<dt className='text-xs text-muted-foreground'>Límite RC</dt>
									<dd className='font-medium text-foreground'>
										{solicitud.limite.toLocaleString('es-CL')}
									</dd>
								</div>
							) : null}
						</>
					) : null}
				</>
			) : null}

			{tieneCotizaciones || tieneEstudio ? (
				<>
					<div className='pt-1'>
						<dt className='text-xs font-medium uppercase tracking-wide text-muted-foreground'>
							Estado
						</dt>
					</div>

					{tieneCotizaciones ? (
						<div>
							<dt className='text-xs text-muted-foreground'>Cotización</dt>
							<dd className='mt-1'>
								<Badge
									variant={ESTADO_COTIZACION_PERFIL_BADGE['cotizacion_generada']}
								>
									{ESTADO_COTIZACION_PERFIL_LABELS['cotizacion_generada']}
								</Badge>
							</dd>
						</div>
					) : null}

					{tieneEstudio ? (
						<div>
							<dt className='text-xs text-muted-foreground'>Estudio</dt>
							<dd className='mt-1'>
								<Badge variant={ESTADO_ESTUDIO_PERFIL_BADGE['estudio_disponible']}>
									{ESTADO_ESTUDIO_PERFIL_LABELS['estudio_disponible']}
								</Badge>
							</dd>
						</div>
					) : null}
				</>
			) : null}
		</dl>
	)
}
