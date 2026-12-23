'use client'

import { Badge } from '@/components/badge'
import { Button } from '@/components/button'
import { Checkbox } from '@/components/checkbox'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/dialog'
import Campo from '@/components/forms/campo/campo'
import Select from '@/components/forms/select/select'
import SelectContent from '@/components/forms/select/select-content/select-content'
import SelectItem from '@/components/forms/select/select-item/select-item'
import SelectTrigger from '@/components/forms/select/select-trigger/select-trigger'
import SelectValue from '@/components/forms/select/select-value/select-value'
import { Input } from '@/components/input'
import { ScrollArea } from '@/components/scroll-area'
import type Cotizacion from '@/dominio/cotizacion/cotizacion'
import { ETIQUETAS_COBERTURA } from '@/dominio/cotizacion/cotizacion'
import { useArmarEstudioUnidades } from '@/hooks/estudio-comercial/use-armar-estudio-unidades'
import { useGenerarDesgloseUnidades } from '@/hooks/estudio-comercial/use-generar-desglose-unidades'
import { useUfValue } from '@/hooks/uf/use-uf-value'
import {
	ESTADO_COTIZACION_LABELS,
	ESTADO_COTIZACION_VARIANT,
} from '@/lib/badge-variants'
import { formatUF } from '@/lib/uf'
import { cn } from '@/lib/utils'
import { useFormik } from 'formik'
import { Download, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import * as Yup from 'yup'

type DialogEstudioUnidadesProps = {
	open: boolean
	onOpenChange: (open: boolean) => void
	idSolicitud: number
	idProcesoComercial: number
	cotizaciones: Cotizacion[]
	nombreCliente: string
	lineaNegocioNombre: string
	nombreEjecutivo: string
}

interface FormValues {
	idsCotizacion: number[]
	tipoSeguro: string
	cuotas: string
	valorUf: string
	usarMontoSugerido: boolean
	usarMontoPersonalizado: boolean
	montosEjemplo: string[]
}

const CANTIDADES_CUOTAS = [
	'1',
	'2',
	'3',
	'4',
	'5',
	'6',
	'7',
	'8',
	'9',
	'10',
	'11',
	'12',
]

const validationSchema = Yup.object({
	idsCotizacion: Yup.array()
		.of(Yup.number().required())
		.min(1, 'Seleccione al menos una cotización'),
	tipoSeguro: Yup.string()
		.oneOf(['colectiva', 'individual'])
		.required('Requerido'),
	cuotas: Yup.number()
		.typeError('Debe ser un número')
		.min(1, 'Mínimo 1')
		.max(12, 'Máximo 12')
		.integer('Debe ser entero')
		.required('Requerido'),
	valorUf: Yup.number()
		.typeError('Debe ser un número')
		.min(0, 'Mínimo 0')
		.required('Requerido'),
	usarMontoSugerido: Yup.boolean().required(),
	usarMontoPersonalizado: Yup.boolean().required(),
	montosEjemplo: Yup.array().of(Yup.string().defined()).defined(),
})

function formatFecha(iso: string) {
	return new Date(iso).toLocaleDateString('es-CL', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	})
}

export default function DialogEstudioUnidades({
	open,
	onOpenChange,
	idSolicitud,
	idProcesoComercial,
	cotizaciones,
	nombreCliente,
	lineaNegocioNombre,
	nombreEjecutivo,
}: DialogEstudioUnidadesProps) {
	const armarMutation = useArmarEstudioUnidades()
	const desgloseMutation = useGenerarDesgloseUnidades()
	const { cargando: cargandoUf, refrescar: fetchUf } = useUfValue()

	const formik = useFormik<FormValues>({
		initialValues: {
			idsCotizacion: [],
			tipoSeguro: 'colectiva',
			cuotas: '11',
			valorUf: '',
			usarMontoSugerido: true,
			usarMontoPersonalizado: false,
			montosEjemplo: [],
		},
		validationSchema,
		onSubmit: () => {},
	})

	const valorUfRef = useRef(formik.values.valorUf)
	useEffect(() => {
		valorUfRef.current = formik.values.valorUf
	}, [formik.values.valorUf])

	const manejarUf = (soloSiVacio = false) => {
		void fetchUf().then(v => {
			if (v == null) return
			if (soloSiVacio && valorUfRef.current) return
			formik.setFieldValue('valorUf', String(v))
		})
	}

	useEffect(() => {
		if (open && !formik.values.valorUf) {
			manejarUf(true)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir
	}, [open])

	const handleOpenChange = (next: boolean) => {
		if (!next) {
			formik.resetForm()
			armarMutation.reset()
			desgloseMutation.reset()
		}
		onOpenChange(next)
	}

	const toggleId = (id: number) => {
		const prev = formik.values.idsCotizacion
		const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
		formik.setFieldValue('idsCotizacion', next)
	}

	const montosNumericos = formik.values.montosEjemplo
		.map(m => Number(m))
		.filter(m => Number.isFinite(m) && m > 0)

	const hayMontoConfigurado =
		formik.values.usarMontoSugerido ||
		formik.values.usarMontoPersonalizado ||
		montosNumericos.length > 0

	const cuotasNum = Number(formik.values.cuotas)
	const ufNum = Number(formik.values.valorUf)
	const baseValido =
		formik.values.idsCotizacion.length > 0 &&
		Number.isInteger(cuotasNum) &&
		cuotasNum >= 1 &&
		cuotasNum <= 12 &&
		Number.isFinite(ufNum) &&
		ufNum >= 0 &&
		formik.values.valorUf !== '' &&
		(formik.values.tipoSeguro === 'colectiva' ||
			formik.values.tipoSeguro === 'individual')

	const puedeGenerarEstudio =
		baseValido &&
		hayMontoConfigurado &&
		!armarMutation.isPending &&
		!desgloseMutation.isPending
	const puedeGenerarDesglose =
		baseValido &&
		hayMontoConfigurado &&
		!armarMutation.isPending &&
		!desgloseMutation.isPending

	const tipoSeguro =
		formik.values.tipoSeguro === 'individual' ? 'individual' : 'colectiva'

	const handleGenerarEstudio = async () => {
		const errors = await formik.validateForm()
		if (Object.keys(errors).length > 0) {
			formik.setTouched({
				idsCotizacion: true,
				cuotas: true,
				valorUf: true,
				tipoSeguro: true,
			})
			return
		}
		if (!hayMontoConfigurado) return

		const response = await armarMutation.mutateAsync({
			id_proceso_comercial: idProcesoComercial,
			ids_cotizacion: formik.values.idsCotizacion,
			cantidad_cuotas: cuotasNum,
			valor_uf: ufNum,
			tipo_seguro: tipoSeguro,
			usar_monto_sugerido: formik.values.usarMontoSugerido,
			usar_monto_personalizado: formik.values.usarMontoPersonalizado,
			montos_ejemplo: montosNumericos,
		})

		if (response.archivo_base64) {
			const byteChars = atob(response.archivo_base64)
			const byteNums = Array.from(byteChars, c => c.charCodeAt(0))
			const byteArray = new Uint8Array(byteNums)
			const esZip = response.nombre_archivo.toLowerCase().endsWith('.zip')
			const blob = new Blob([byteArray], {
				type: esZip
					? 'application/zip'
					: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
			})
			const url = URL.createObjectURL(blob)
			const a = document.createElement('a')
			a.href = url
			a.download = response.nombre_archivo
			a.click()
			URL.revokeObjectURL(url)
		}

		handleOpenChange(false)
	}

	const handleGenerarDesglose = async () => {
		const errors = await formik.validateForm()
		if (Object.keys(errors).length > 0) {
			formik.setTouched({
				idsCotizacion: true,
				cuotas: true,
				valorUf: true,
				tipoSeguro: true,
			})
			return
		}
		if (!hayMontoConfigurado) return

		const blob = await desgloseMutation.mutateAsync({
			id_solicitud: idSolicitud,
			ids_cotizacion: formik.values.idsCotizacion,
			cantidad_cuotas: cuotasNum,
			valor_uf: ufNum,
			tipo_seguro: tipoSeguro,
			usar_monto_sugerido: formik.values.usarMontoSugerido,
			usar_monto_personalizado: formik.values.usarMontoPersonalizado,
			montos_ejemplo: montosNumericos,
		})

		const url = URL.createObjectURL(blob)
		const a = document.createElement('a')
		a.href = url
		a.download = `desglose_unidades_solicitud_${idSolicitud}.xlsx`
		a.click()
		URL.revokeObjectURL(url)
	}

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className='flex max-h-[90vh] max-w-lg flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl'>
				<DialogHeader className='shrink-0 border-b border-border px-4 py-3 pr-12'>
					<DialogTitle className='text-base'>Estudio de unidades</DialogTitle>
					<DialogDescription>
						Seleccione las cotizaciones y configure los parámetros. Puede
						generar el estudio o el desglose por unidad con la misma
						configuración.
					</DialogDescription>
				</DialogHeader>

				<ScrollArea className='min-h-0 flex-1 overflow-y-auto'>
					<div className='space-y-4 px-4 py-3 text-sm'>
						<dl className='grid gap-2 rounded-md border border-border/80 bg-muted/20 p-3 text-xs sm:grid-cols-2'>
							<div>
								<dt className='text-muted-foreground'>Cliente</dt>
								<dd className='font-medium text-foreground'>{nombreCliente}</dd>
							</div>
							<div>
								<dt className='text-muted-foreground'>Línea de seguro</dt>
								<dd className='font-medium text-foreground'>
									{lineaNegocioNombre}
								</dd>
							</div>
							<div className='sm:col-span-2'>
								<dt className='text-muted-foreground'>Ejecutivo comercial</dt>
								<dd className='font-medium text-foreground'>
									{nombreEjecutivo}
								</dd>
							</div>
						</dl>

						<div className='space-y-2'>
							<p className='text-xs font-medium text-foreground'>
								Cotizaciones recibidas
							</p>
							{cotizaciones.length === 0 ? (
								<p className='rounded-md border border-dashed border-border px-3 py-4 text-xs text-muted-foreground'>
									No hay cotizaciones registradas para esta solicitud.
								</p>
							) : (
								<div className='space-y-2'>
									{cotizaciones.map(cotizacion => {
										const checked = formik.values.idsCotizacion.includes(
											cotizacion.id,
										)
										return (
											<label
												key={cotizacion.id}
												htmlFor={`cot-unificada-${cotizacion.id}`}
												className={cn(
													'flex cursor-pointer gap-3 rounded-md border bg-card px-3 py-2.5 transition-colors',
													checked
														? 'border-primary/40 bg-primary/4'
														: 'border-border/70',
												)}
											>
												<Checkbox
													id={`cot-unificada-${cotizacion.id}`}
													checked={checked}
													onCheckedChange={() => toggleId(cotizacion.id)}
													className='mt-0.5'
												/>
												<div className='min-w-0 flex-1 space-y-1 text-xs'>
													<p className='font-medium text-foreground'>
														{cotizacion.company}
													</p>
													<p className='text-muted-foreground'>
														Monto asegurado:{' '}
														{formatUF(cotizacion.monto_total_asegurado)}
													</p>
													<div className='space-y-0.5 text-muted-foreground'>
														{(cotizacion.opciones ?? []).map(opcion => (
															<p key={opcion.tipo_cobertura}>
																{ETIQUETAS_COBERTURA[opcion.tipo_cobertura] ??
																	opcion.tipo_cobertura}
																: Prima bruta {formatUF(opcion.prima_bruta)}
															</p>
														))}
													</div>
													<p className='text-muted-foreground'>
														Recepción: {formatFecha(cotizacion.fecha_emision)} ·
														Vence: {formatFecha(cotizacion.fecha_vencimiento)}
													</p>
													{cotizacion.estado && (
														<Badge
															variant={
																ESTADO_COTIZACION_VARIANT[cotizacion.estado]
															}
															className='text-xs font-medium'
														>
															{ESTADO_COTIZACION_LABELS[cotizacion.estado]}
														</Badge>
													)}
												</div>
											</label>
										)
									})}
								</div>
							)}
							{formik.touched.idsCotizacion && formik.errors.idsCotizacion && (
								<p className='text-xs text-destructive'>
									{String(formik.errors.idsCotizacion)}
								</p>
							)}
							<p className='text-xs text-muted-foreground'>
								Seleccione una o más cotizaciones para incluir.
							</p>
						</div>

						<div className='space-y-3 rounded-md border border-border/80 bg-muted/20 p-3'>
							<p className='text-xs font-medium uppercase tracking-wide text-muted-foreground'>
								Configuración
							</p>

							<Campo label='Tipo de seguro'>
								<Select
									value={formik.values.tipoSeguro}
									onValueChange={v => formik.setFieldValue('tipoSeguro', v)}
								>
									<SelectTrigger className='h-9 text-sm shadow-none'>
										<SelectValue placeholder='Seleccionar' />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value='colectiva'>Colectiva</SelectItem>
										<SelectItem value='individual'>Individual</SelectItem>
									</SelectContent>
								</Select>
							</Campo>

							<div className='grid gap-3 sm:grid-cols-2'>
								<Campo label='Cant. cuotas'>
									<Select
										value={formik.values.cuotas}
										onValueChange={v => formik.setFieldValue('cuotas', v)}
									>
										<SelectTrigger className='h-9 text-sm shadow-none'>
											<SelectValue placeholder='Seleccionar' />
										</SelectTrigger>
										<SelectContent>
											{CANTIDADES_CUOTAS.map(v => (
												<SelectItem key={v} value={v}>
													{v}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</Campo>

								<Campo label='Valor UF (CLP)'>
									<div className='flex items-center gap-2'>
										<Input
											type='number'
											step='0.01'
											min='0'
											className='h-9 w-full text-sm shadow-none'
											name='valorUf'
											value={formik.values.valorUf}
											onChange={formik.handleChange}
											onBlur={formik.handleBlur}
											placeholder='Ej: 39.000'
										/>
										<Button
											type='button'
											variant='outline'
											size='sm'
											className='h-9 shrink-0 px-2'
											onClick={() => manejarUf()}
											disabled={cargandoUf}
											title='Obtener valor UF del indicador'
										>
											{cargandoUf ? (
												<Loader2
													className='size-3.5 animate-spin'
													aria-hidden
												/>
											) : (
												<RefreshCw className='size-3.5' aria-hidden />
											)}
										</Button>
									</div>
									{formik.touched.valorUf && formik.errors.valorUf && (
										<p className='text-xs text-destructive'>
											{formik.errors.valorUf}
										</p>
									)}
								</Campo>
							</div>

							<div className='space-y-3 rounded-md border border-border/70 bg-card p-3'>
								<p className='text-xs font-medium text-foreground'>
									Montos (desglose y estudio)
								</p>
								<label className='flex items-center gap-2 text-xs'>
									<Checkbox
										checked={formik.values.usarMontoSugerido}
										onCheckedChange={checked =>
											formik.setFieldValue(
												'usarMontoSugerido',
												checked === true,
											)
										}
									/>
									<span>Usar monto sugerido</span>
								</label>

								<label className='flex items-center gap-2 text-xs'>
									<Checkbox
										checked={formik.values.usarMontoPersonalizado}
										onCheckedChange={checked =>
											formik.setFieldValue(
												'usarMontoPersonalizado',
												checked === true,
											)
										}
									/>
									<span>Usar monto personalizado</span>
								</label>

								<div className='space-y-2'>
									<p className='text-xs text-muted-foreground'>
										Montos de ejemplo (UF total)
									</p>
									{formik.values.montosEjemplo.length === 0 ? (
										<p className='text-xs text-muted-foreground'>
											Sin montos de ejemplo.
										</p>
									) : (
										<div className='space-y-2'>
											{formik.values.montosEjemplo.map((monto, i) => (
												<div key={i} className='flex items-center gap-2'>
													<Input
														type='number'
														step='0.01'
														min='0'
														className='h-8 text-sm shadow-none'
														placeholder='Ej: 400000'
														value={monto}
														onChange={e => {
															const next = [...formik.values.montosEjemplo]
															next[i] = e.target.value
															formik.setFieldValue('montosEjemplo', next)
														}}
													/>
													<Button
														type='button'
														variant='ghost'
														size='sm'
														className='h-8 shrink-0 px-2 text-muted-foreground'
														onClick={() =>
															formik.setFieldValue(
																'montosEjemplo',
																formik.values.montosEjemplo.filter(
																	(_, j) => j !== i,
																),
															)
														}
													>
														<Trash2 className='size-3.5' />
													</Button>
												</div>
											))}
										</div>
									)}
									<Button
										type='button'
										variant='outline'
										size='sm'
										className='h-8 text-xs'
										onClick={() =>
											formik.setFieldValue('montosEjemplo', [
												...formik.values.montosEjemplo,
												'',
											])
										}
									>
										<Plus className='mr-1 size-3.5' />
										Agregar monto
									</Button>
									{!hayMontoConfigurado && (
										<p className='text-xs text-destructive'>
											Active el monto sugerido, el monto personalizado o agregue al
											menos un monto de ejemplo.
										</p>
									)}
								</div>
							</div>
						</div>

						{(armarMutation.isError || desgloseMutation.isError) && (
							<p className='text-xs text-destructive'>
								Ocurrió un error al generar el archivo. Intente nuevamente.
							</p>
						)}
					</div>
				</ScrollArea>

				<DialogFooter className='shrink-0 gap-2 border-t border-border px-4 py-3 sm:justify-between'>
					<Button
						type='button'
						variant='outline'
						size='sm'
						className='h-8 text-xs'
						onClick={() => handleOpenChange(false)}
						disabled={armarMutation.isPending || desgloseMutation.isPending}
					>
						Cerrar
					</Button>
					<div className='flex flex-wrap items-center gap-2'>
						<Button
							type='button'
							variant='outline'
							size='sm'
							className='h-8 text-xs'
							disabled={!puedeGenerarDesglose}
							onClick={() => void handleGenerarDesglose()}
						>
							{desgloseMutation.isPending ? (
								<Loader2 className='mr-1 size-3 animate-spin' />
							) : (
								<Download className='mr-1 size-3' />
							)}
							Generar desglose
						</Button>
						<Button
							type='button'
							size='sm'
							className='h-8 text-xs'
							disabled={!puedeGenerarEstudio}
							onClick={() => void handleGenerarEstudio()}
						>
							{armarMutation.isPending ? (
								<Loader2 className='mr-1 size-3 animate-spin' />
							) : (
								<Download className='mr-1 size-3' />
							)}
							Generar estudio
						</Button>
					</div>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
