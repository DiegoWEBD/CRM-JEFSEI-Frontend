'use client'

import ConfirmDialog from '@/components/confirm-dialog/confirm-dialog'
import { Badge } from '@/components/badge'
import { Button } from '@/components/button'
import PermissionGuard from '@/components/layouts/guards/permission-guard'
import { Skeleton } from '@/components/skeleton'
import type Cotizacion from '@/dominio/cotizacion/cotizacion'
import { ETIQUETAS_COBERTURA } from '@/dominio/cotizacion/cotizacion'
import type SolicitudCotizacion from '@/dominio/solicitud-cotizacion/solicitud-cotizacion'
import { useUserSession } from '@/hooks/auth/use-user-session'
import { useCotizaciones } from '@/hooks/cotizaciones/use-cotizaciones'
import { useEliminarCotizacion } from '@/hooks/cotizaciones/use-eliminar-cotizacion'
import {
	ESTADO_COTIZACION_LABELS,
	ESTADO_COTIZACION_VARIANT,
} from '@/lib/badge-variants'
import { formatUF } from '@/lib/uf'
import { formatearFecha } from '@/utils/formatear-fecha'
import { Download, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import DialogEditarCotizacion from '../dialog-editar-cotizacion/dialog-editar-cotizacion'
import DialogRegistrarCotizacion from '../dialog-registrar-cotizacion/dialog-registrar-cotizacion'
import DialogVerCotizacionesWrapper from '../dialog-ver-cotizaciones-wrapper'
import { descargarArchivoCotizacion } from '@/utils/descargar-archivo-cotizacion'

type TabCotizacionesProps = {
	solicitud: SolicitudCotizacion
	idProspecto: number
	idProcesoComercial: number
	nombreCliente: string
	lineaNegocioNombre: string
	ejecutivoEvaluacionRut?: string
}

/**
 * Tab "Cotizaciones": dueño de la query `useCotizaciones` — solo se monta (y
 * por lo tanto solo fetchea) cuando el usuario abre este tab.
 */
export default function TabCotizaciones({
	solicitud,
	idProspecto,
	idProcesoComercial,
	nombreCliente,
	lineaNegocioNombre,
	ejecutivoEvaluacionRut,
}: TabCotizacionesProps) {
	const { usuario } = useUserSession()
	const { data: cotizaciones, isLoading: loadingCotizaciones } =
		useCotizaciones(solicitud.id)
	const eliminarMutation = useEliminarCotizacion(solicitud.id, idProspecto)

	const [openRegistrarCotizacion, setOpenRegistrarCotizacion] = useState(false)
	const [openVerCotizaciones, setOpenVerCotizaciones] = useState(false)
	const [cotizacionAEditar, setCotizacionAEditar] = useState<Cotizacion | null>(
		null,
	)
	const [cotizacionAEliminar, setCotizacionAEliminar] =
		useState<Cotizacion | null>(null)

	const nombreEjecutivo =
		solicitud.nombre_ejecutivo_comercial || solicitud.ejecutivo_comercial

	return (
		<div className='space-y-3 pt-3'>
			<div className='flex flex-wrap items-center justify-between gap-2'>
				<p className='text-xs text-muted-foreground'>
					{solicitud.cantidad_cotizaciones}{' '}
					{cotizaciones && cotizaciones.length !== 1
						? 'cotizaciones recibidas.'
						: 'cotización recibida.'}
				</p>
				<div className='flex flex-wrap gap-1.5'>
					{solicitud.cantidad_cotizaciones > 0 ? (
						<Button
							type='button'
							variant='outline'
							size='sm'
							className='h-7 text-xs shadow-none'
							onClick={() => setOpenVerCotizaciones(true)}
						>
							Ver cotizaciones detallado
						</Button>
					) : null}
					{usuario?.rut === ejecutivoEvaluacionRut ? (
						<Button
							type='button'
							size='sm'
							className='h-7 text-xs shadow-none'
							onClick={() => setOpenRegistrarCotizacion(true)}
						>
							Agregar cotización
						</Button>
					) : null}
				</div>
			</div>

			{loadingCotizaciones ? (
				<div className='space-y-2'>
					{Array.from({ length: 2 }).map((_, i) => (
						<Skeleton key={i} className='h-12 w-full' />
					))}
				</div>
			) : cotizaciones && cotizaciones.length > 0 ? (
				<div className='space-y-2'>
					{cotizaciones.map(cotizacion => {
						return (
							<div
								key={cotizacion.id}
								className='rounded-md border border-border/70 bg-card p-2.5 text-xs'
							>
								<div className='flex items-start justify-between gap-2'>
									<span className='font-medium text-foreground'>
										{cotizacion.company}
									</span>
									<div className='flex items-center gap-1'>
										{cotizacion.estado && (
											<Badge
												variant={ESTADO_COTIZACION_VARIANT[cotizacion.estado]}
												className='text-xs font-medium'
											>
												{ESTADO_COTIZACION_LABELS[cotizacion.estado]}
											</Badge>
										)}
										{usuario?.rut === ejecutivoEvaluacionRut && (
											<>
												<PermissionGuard
													allowedPermissions={['ACTUALIZAR_COTIZACION']}
												>
													<Button
														type='button'
														variant='ghost'
														size='icon-sm'
														onClick={() => setCotizacionAEditar(cotizacion)}
														aria-label='Editar cotización'
													>
														<Pencil className='h-3.5 w-3.5' />
													</Button>
												</PermissionGuard>

												<PermissionGuard
													allowedPermissions={['ELIMINAR_COTIZACION']}
												>
													<Button
														type='button'
														variant='ghost'
														size='icon-sm'
														onClick={() => setCotizacionAEliminar(cotizacion)}
														aria-label='Eliminar cotización'
														className='text-destructive hover:text-destructive'
													>
														<Trash2 className='h-3.5 w-3.5' />
													</Button>
												</PermissionGuard>
											</>
										)}
									</div>
								</div>
								<div className='mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-muted-foreground sm:grid-cols-4'>
									<span>
										Monto: {formatUF(cotizacion.monto_total_asegurado)}
									</span>
									<span>
										Emisión:{' '}
										{formatearFecha(
											new Date(cotizacion.fecha_emision),
											'dd-MM-yyyy',
										)}
									</span>
									<span>
										Vence:{' '}
										{formatearFecha(
											new Date(cotizacion.fecha_vencimiento),
											'dd-MM-yyyy',
										)}
									</span>
								</div>
								<div className='mt-2 space-y-1.5'>
									{(cotizacion.opciones ?? []).map(opcion => (
										<div
											key={opcion.tipo_cobertura}
											className='rounded border border-border/60 bg-muted/20 px-2 py-1.5'
										>
											<p className='mb-1 font-medium text-foreground'>
												{ETIQUETAS_COBERTURA[opcion.tipo_cobertura] ?? opcion.tipo_cobertura}
											</p>
											<div className='grid grid-cols-2 gap-x-3 gap-y-1 text-muted-foreground sm:grid-cols-5'>
												<span>Prima afecta: {opcion.prima_afecta ? formatUF(opcion.prima_afecta) : '—'}</span>
												<span>Prima excenta: {opcion.prima_excenta ? formatUF(opcion.prima_excenta) : '—'}</span>
												<span>Prima neta: {opcion.prima_neta ? formatUF(opcion.prima_neta) : '—'}</span>
												<span>IVA: {opcion.prima_iva ? formatUF(opcion.prima_iva) : '—'}</span>
												<span>Prima bruta: {opcion.prima_bruta ? formatUF(opcion.prima_bruta) : '—'}</span>
											</div>
										</div>
									))}
								</div>
								{cotizacion.nombre_archivo && (
									<Button
										type='button'
										variant='outline'
										size='sm'
										className='mt-2 h-7 text-xs'
										onClick={() =>
											descargarArchivoCotizacion(solicitud.id, cotizacion.id)
										}
									>
										<Download className='mr-1 h-3 w-3' />
										Descargar PDF
									</Button>
								)}
							</div>
						)
					})}
				</div>
			) : (
				<p className='rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground'>
					Aún no hay cotizaciones registradas.
				</p>
			)}

			<DialogRegistrarCotizacion
				solicitudId={solicitud.id}
				idProspecto={idProspecto}
				tipoSolicitud={solicitud.tipo}
				open={openRegistrarCotizacion}
				onOpenChange={setOpenRegistrarCotizacion}
			/>

			<DialogVerCotizacionesWrapper
				solicitud={solicitud}
				idProcesoComercial={idProcesoComercial}
				nombreCliente={nombreCliente}
				lineaNegocioNombre={lineaNegocioNombre}
				nombreEjecutivo={nombreEjecutivo}
				open={openVerCotizaciones}
				onOpenChange={setOpenVerCotizaciones}
			/>

			{cotizacionAEditar && (
				<DialogEditarCotizacion
					solicitudId={solicitud.id}
					idProspecto={idProspecto}
					tipoSolicitud={solicitud.tipo}
					cotizacion={cotizacionAEditar}
					open={cotizacionAEditar !== null}
					onOpenChange={o => {
						if (!o) setCotizacionAEditar(null)
					}}
				/>
			)}

			<ConfirmDialog
				open={cotizacionAEliminar !== null}
				onOpenChange={() => setCotizacionAEliminar(null)}
				title='Eliminar cotización'
				description={`¿Eliminar la cotización de ${cotizacionAEliminar?.company ?? ''}? Esta acción no se puede deshacer.`}
				confirmText='Eliminar'
				onConfirm={() => {
					if (cotizacionAEliminar) {
						eliminarMutation.mutate(cotizacionAEliminar.id, {
							onSuccess: () => setCotizacionAEliminar(null),
						})
					}
				}}
				isPending={eliminarMutation.isPending}
			/>
		</div>
	)
}
