'use client'

import { PanelEstudioFila } from '@/aplicacion/cotizaciones-estudios/dto/panel-estudio-fila'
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
import { useCotizaciones } from '@/hooks/cotizaciones/use-cotizaciones'
import { useArmarEstudioUnidades } from '@/hooks/estudio-comercial/use-armar-estudio-unidades'
import { useUfValue } from '@/hooks/uf/use-uf-value'
import { cn } from '@/lib/utils'
import {
	ESTADO_COTIZACION_VARIANT,
	ESTADO_COTIZACION_LABELS,
} from '@/lib/badge-variants'
import { useFormik } from 'formik'
import { Loader2, RefreshCw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as Yup from 'yup'

function formatFecha(iso: string) {
	return new Date(iso).toLocaleDateString('es-CL', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	})
}

type DialogGenerarEstudioUnidadesProps = {
	fila: PanelEstudioFila
	open: boolean
	onOpenChange: (open: boolean) => void
}

interface FormValues {
	cuotas: string
	valorUf: string
	tipoSeguro: string
}

const CANTIDADES_CUOTAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']

/**
 * Generación del estudio del seguro de unidades: el monto asegurado sale de la
 * alícuota importada, así que el formulario solo pide cuotas y valor de la UF.
 */
export default function DialogGenerarEstudioUnidades({
	fila,
	open,
	onOpenChange,
}: DialogGenerarEstudioUnidadesProps) {
	const { data: cotizaciones } = useCotizaciones(fila.id)
	const armarMutation = useArmarEstudioUnidades()

	const opciones = useMemo(() => cotizaciones ?? [], [cotizaciones])
	const [idsSeleccionados, setIdsSeleccionados] = useState<number[]>([])

	const { cargando: cargandoUf, refrescar: fetchUf } = useUfValue()

	const validationSchema = Yup.object({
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
	})

	const formik = useFormik<FormValues>({
		initialValues: {
			cuotas: '12',
			valorUf: '',
			tipoSeguro: 'colectiva',
		},
		validationSchema,
		onSubmit: async values => {
			if (idsSeleccionados.length === 0) return

			const response = await armarMutation.mutateAsync({
				id_proceso_comercial: fila.id_proceso_comercial,
				ids_cotizacion: idsSeleccionados,
				cantidad_cuotas: Number(values.cuotas),
				valor_uf: Number(values.valorUf),
				tipo_seguro: values.tipoSeguro === 'individual' ? 'individual' : 'colectiva',
			})

			if (response.archivo_base64) {
				const byteChars = atob(response.archivo_base64)
				const byteNums = Array.from(byteChars, c => c.charCodeAt(0))
				const byteArray = new Uint8Array(byteNums)
				const blob = new Blob([byteArray], {
					type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
				})
				const url = URL.createObjectURL(blob)
				const a = document.createElement('a')
				a.href = url
				a.download = response.nombre_archivo
				a.click()
				URL.revokeObjectURL(url)
			}

			onOpenChange(false)
		},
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

	// Al abrir el diálogo, obtiene la UF del día solo si el campo está vacío.
	useEffect(() => {
		if (open && !formik.values.valorUf) {
			manejarUf(true)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir
	}, [open])

	const toggleId = (id: number) => {
		setIdsSeleccionados(prev =>
			prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id],
		)
	}

	const handleLimpiar = () => {
		formik.resetForm({
			values: {
				cuotas: '12',
				valorUf: '',
				tipoSeguro: 'colectiva',
			},
		})
		setIdsSeleccionados([])
	}

	const handleOpenChange = (next: boolean) => {
		if (!next) {
			formik.resetForm()
			setIdsSeleccionados([])
		}
		onOpenChange(next)
	}

	const puedeGuardar = idsSeleccionados.length > 0 && !armarMutation.isPending

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className='flex max-h-[85vh] flex-col sm:max-w-2xl'>
				<DialogHeader>
					<DialogTitle>Generar estudio de unidades</DialogTitle>
					<DialogDescription>
						Revise las cotizaciones recibidas y confirme la generación del
						estudio para el ejecutivo comercial.
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={formik.handleSubmit}
					className='flex min-h-0 flex-1 flex-col'
				>
					<ScrollArea className='min-h-0 flex-1 overflow-y-auto'>
						<div className='space-y-4 px-4 py-3 text-sm'>
							<dl className='grid gap-2 rounded-md border border-border/80 bg-muted/20 p-3 text-xs sm:grid-cols-2'>
								<div>
									<dt className='text-muted-foreground'>Cliente</dt>
									<dd className='font-medium text-foreground'>
										{fila.cliente}
									</dd>
								</div>
								<div>
									<dt className='text-muted-foreground'>Línea de seguro</dt>
									<dd className='font-medium text-foreground'>
										{fila.linea_seguro}
									</dd>
								</div>
								<div className='sm:col-span-2'>
									<dt className='text-muted-foreground'>Ejecutivo comercial</dt>
									<dd className='font-medium text-foreground'>
										{fila.ejecutivo_comercial}
									</dd>
								</div>
							</dl>

							<div className='space-y-2'>
								<p className='text-xs font-medium text-foreground'>
									Cotizaciones recibidas
								</p>
								{opciones.length === 0 ? (
									<p className='rounded-md border border-dashed border-border px-3 py-4 text-xs text-muted-foreground'>
										No hay cotizaciones registradas para esta solicitud.
									</p>
								) : (
									<div className='space-y-2'>
										{opciones.map(op => {
											const checked = idsSeleccionados.includes(op.id)
											return (
												<label
													key={op.id}
													htmlFor={`cot-un-chk-${op.id}`}
													className={cn(
														'flex cursor-pointer gap-3 rounded-md border bg-card px-3 py-2.5 transition-colors',
														checked
															? 'border-primary/40 bg-primary/4'
															: 'border-border/70',
													)}
												>
													<Checkbox
														id={`cot-un-chk-${op.id}`}
														checked={checked}
														onCheckedChange={() => toggleId(op.id)}
														className='mt-0.5'
													/>
													<div className='min-w-0 flex-1 space-y-1 text-xs'>
														<p className='font-medium text-foreground'>
															{op.company}
														</p>
														<p className='text-muted-foreground'>
															Monto asegurado:{' '}
															{op.monto_total_asegurado.toLocaleString('es-CL')}{' '}
															UF
														</p>
														<p className='text-muted-foreground'>
															Recepción: {formatFecha(op.fecha_emision)} ·
															Vence: {formatFecha(op.fecha_vencimiento)}
														</p>
														{op.estado && (
															<Badge
																variant={ESTADO_COTIZACION_VARIANT[op.estado]}
																className='text-xs font-medium'
															>
																{ESTADO_COTIZACION_LABELS[op.estado]}
															</Badge>
														)}
													</div>
												</label>
											)
										})}
									</div>
								)}
								<p className='text-xs text-muted-foreground'>
									Seleccione una o más cotizaciones para incluir en el estudio.
								</p>
							</div>

							<div className='space-y-3 rounded-md border border-border/80 bg-muted/20 p-3'>
								<p className='text-xs font-medium uppercase tracking-wide text-muted-foreground'>
									Configuración del estudio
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
											>
												{cargandoUf ? (
													<Loader2 className='size-3.5 animate-spin' aria-hidden />
												) : (
													<RefreshCw className='size-3.5' aria-hidden />
												)}
											</Button>
										</div>
									</Campo>
								</div>
							</div>
						</div>
					</ScrollArea>

					<DialogFooter className='shrink-0 gap-2 border-t border-border px-4 py-3'>
						<Button
							type='button'
							variant='outline'
							size='sm'
							onClick={() => onOpenChange(false)}
							disabled={armarMutation.isPending}
						>
							Cancelar
						</Button>
						<Button
							type='button'
							variant='outline'
							size='sm'
							onClick={handleLimpiar}
							disabled={armarMutation.isPending}
						>
							Limpiar
						</Button>
						<Button type='submit' size='sm' disabled={!puedeGuardar}>
							{armarMutation.isPending ? (
								<>
									<Loader2
										className='mr-1.5 size-3.5 animate-spin'
										aria-hidden
									/>
									Guardando…
								</>
							) : (
								'Guardar estudio'
							)}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
