'use client'

import { Button } from '@/components/button'
import PermissionGuard from '@/components/layouts/guards/permission-guard'
import { Skeleton } from '@/components/skeleton'
import type SolicitudCotizacion from '@/dominio/solicitud-cotizacion/solicitud-cotizacion'
import { useUserSession } from '@/hooks/auth/use-user-session'
import { useCotizaciones } from '@/hooks/cotizaciones/use-cotizaciones'
import { useListarEstudiosComerciales } from '@/hooks/estudio-comercial/use-listar-estudios-comerciales'
import { Download, FileText } from 'lucide-react'
import { useState } from 'react'
import DialogEstudioUnidades from '../dialog-estudio-unidades'
import DialogGenerarEstudioWrapper from '../dialog-generar-estudio-wrapper'
import DialogSubirEstudio from '../dialog-subir-estudio/dialog-subir-estudio'

type TabEstudioProps = {
	solicitud: SolicitudCotizacion
	idProspecto: number
	idProcesoComercial: number
	nombreCliente: string
	lineaNegocioNombre: string
	ejecutivoEvaluacionRut?: string
}

/**
 * Tab "Estudio": dueño de `useListarEstudiosComerciales` y de la lista de
 * cotizaciones (para habilitar "Generar estudio"). Solo fetchea al montarse,
 * es decir, cuando el usuario abre este tab.
 */
export default function TabEstudio({
	solicitud,
	idProspecto,
	idProcesoComercial,
	nombreCliente,
	lineaNegocioNombre,
	ejecutivoEvaluacionRut,
}: TabEstudioProps) {
	const { usuario } = useUserSession()
	const { data: estudios, isLoading: loadingEstudios } =
		useListarEstudiosComerciales(solicitud.id)
	const { data: cotizaciones } = useCotizaciones(solicitud.id)

	const [openSubirEstudio, setOpenSubirEstudio] = useState(false)
	const [openGenerarEstudio, setOpenGenerarEstudio] = useState(false)
	const [openEstudioUnidades, setOpenEstudioUnidades] = useState(false)

	const nombreEjecutivo =
		solicitud.nombre_ejecutivo_comercial || solicitud.ejecutivo_comercial

	return (
		<div className='space-y-3 pt-3'>
			{usuario?.rut === ejecutivoEvaluacionRut ? (
				<div className='flex flex-wrap gap-2'>
					<PermissionGuard allowedPermissions={['SUBIR_ESTUDIO_COMERCIAL']}>
						<Button
							type='button'
							variant='outline'
							size='sm'
							className='h-8 text-xs'
							onClick={() => setOpenSubirEstudio(true)}
						>
							Subir estudio
						</Button>
					</PermissionGuard>

					<PermissionGuard allowedPermissions={['ARMAR_ESTUDIO_COMERCIAL']}>
						<Button
							type='button'
							size='sm'
							className='h-8 text-xs'
							disabled={!cotizaciones || cotizaciones.length === 0}
							onClick={() =>
								solicitud.tipo === 'unidades'
									? setOpenEstudioUnidades(true)
									: setOpenGenerarEstudio(true)
							}
						>
							Generar estudio
						</Button>
					</PermissionGuard>
				</div>
			) : null}

			{loadingEstudios ? (
				<div className='space-y-2'>
					<Skeleton className='h-12 w-full' />
					<Skeleton className='h-12 w-full' />
				</div>
			) : estudios && estudios.length > 0 ? (
				<div className='space-y-2'>
					{estudios.map(e => (
						<div
							key={e.id}
							className='flex items-center justify-between gap-2 rounded-md border border-border/70 bg-card p-2.5'
						>
							<div className='flex min-w-0 items-center gap-2'>
								<FileText className='size-4 shrink-0 text-destructive' />
								<span className='truncate text-xs text-foreground'>
									{e.nombre_archivo}
								</span>
							</div>
							<Button
								type='button'
								variant='outline'
								size='sm'
								className='h-7 shrink-0 text-xs'
								onClick={() => {
									window.open(
										`/api/solicitudes-cotizacion/${solicitud.id}/estudios-comerciales/${e.id}/archivo`,
										'_blank',
									)
								}}
							>
								<Download className='mr-1 size-3' />
								Descargar PDF
							</Button>
						</div>
					))}
				</div>
			) : !cotizaciones || cotizaciones.length === 0 ? (
				<p className='rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground'>
					Debe registrar al menos una cotización para generar el estudio.
				</p>
			) : (
				<p className='rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground'>
					Sin estudios disponibles.
				</p>
			)}

			{solicitud.tipo === 'unidades' ? (
				<DialogEstudioUnidades
					open={openEstudioUnidades}
					onOpenChange={setOpenEstudioUnidades}
					idSolicitud={solicitud.id}
					idProcesoComercial={idProcesoComercial}
					cotizaciones={cotizaciones ?? []}
					nombreCliente={nombreCliente}
					lineaNegocioNombre={lineaNegocioNombre}
					nombreEjecutivo={nombreEjecutivo}
				/>
			) : (
				<DialogGenerarEstudioWrapper
					solicitud={solicitud}
					idProspecto={idProspecto}
					idProcesoComercial={idProcesoComercial}
					nombreCliente={nombreCliente}
					lineaNegocioNombre={lineaNegocioNombre}
					nombreEjecutivo={nombreEjecutivo}
					open={openGenerarEstudio}
					onOpenChange={setOpenGenerarEstudio}
				/>
			)}

			<DialogSubirEstudio
				solicitudId={solicitud.id}
				idProspecto={idProspecto}
				open={openSubirEstudio}
				onOpenChange={setOpenSubirEstudio}
			/>
		</div>
	)
}
