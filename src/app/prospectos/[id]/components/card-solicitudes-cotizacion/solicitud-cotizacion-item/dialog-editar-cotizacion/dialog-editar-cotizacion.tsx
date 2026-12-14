'use client'

import { useFormik } from 'formik'
import { Loader2, FileText, Upload, X } from 'lucide-react'
import { Button } from '@/components/button'
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/dialog'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { useEffect, useRef } from 'react'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/select'
import { RadioGroup, RadioGroupItem } from '@/components/radio-group'
import { Switch } from '@/components/switch'
import { useCompaniesSeguros } from '@/hooks/companies-seguros/use-companies-seguros'
import { useActualizarCotizacion } from '@/hooks/cotizaciones/use-actualizar-cotizacion'
import { validarTamanoArchivo } from '@/lib/archivos'
import {
	aNumero,
	crearEsquemaCotizacion,
	opcionVacia,
	type OpcionFormulario,
	type OpcionesFormulario,
} from '@/lib/validacion-cotizacion'
import type { ActualizarCotizacionRequest } from '@/aplicacion/cotizaciones/use-cases/actualizar-cotizacion/dto/actualizar-cotizacion-request'
import type { OpcionCotizacionRequest } from '@/aplicacion/cotizaciones/use-cases/registrar-cotizacion/dto/registrar-cotizacion-request'
import type Cotizacion from '@/dominio/cotizacion/cotizacion'
import type { TipoCobertura } from '@/dominio/cotizacion/cotizacion'
import * as Yup from 'yup'

type DialogEditarCotizacionProps = {
	solicitudId: number
	idProspecto: number
	tipoSolicitud: string
	cotizacion: Cotizacion
	open: boolean
	onOpenChange: (open: boolean) => void
}

type FormValues = {
	id_company: string
	monto_total_asegurado: string
	fecha_emision: string
	fecha_vencimiento: string
	archivo: File | null
	eliminar_archivo: boolean
	opciones: OpcionesFormulario
}

function inferirModo(opcion: {
	tasa_afecta: number
	tasa_excenta: number
	tasa_politica: number
	prima_afecta: number
	prima_excenta: number
}): 'tasa' | 'prima' {
	const tieneTasa =
		opcion.tasa_afecta > 0 || opcion.tasa_excenta > 0 || opcion.tasa_politica > 0
	const tienePrima = opcion.prima_afecta > 0 || opcion.prima_excenta > 0
	if (!tieneTasa && tienePrima) return 'prima'
	return 'tasa'
}

function construirInitialValues(cotizacion: Cotizacion): FormValues {
	const opciones: OpcionesFormulario = {
		incendio: opcionVacia(),
		incendio_sismo: opcionVacia(),
		general: opcionVacia(),
	}

	for (const opcion of cotizacion.opciones ?? []) {
		const tipo = opcion.tipo_cobertura
		if (!(tipo in opciones)) continue
		opciones[tipo] = {
			activa: true,
			modo: inferirModo(opcion),
			tasa_afecta: String(opcion.tasa_afecta ?? ''),
			tasa_excenta: String(opcion.tasa_excenta ?? ''),
			tasa_politica: String(opcion.tasa_politica ?? ''),
			prima_afecta: String(opcion.prima_afecta ?? ''),
			prima_excenta: String(opcion.prima_excenta ?? ''),
			asistencia_afecta: String(opcion.asistencia_afecta ?? ''),
			asistencia_excenta: String(opcion.asistencia_excenta ?? ''),
		}
	}

	return {
		id_company: String(cotizacion.id_company),
		monto_total_asegurado: String(cotizacion.monto_total_asegurado),
		fecha_emision: cotizacion.fecha_emision.split('T')[0],
		fecha_vencimiento: cotizacion.fecha_vencimiento.split('T')[0],
		archivo: null,
		eliminar_archivo: false,
		opciones,
	}
}

function construirOpcion(
	tipo: TipoCobertura,
	opcion: OpcionFormulario,
	esFID: boolean,
): OpcionCotizacionRequest {
	const esIncendio = tipo === 'incendio'
	const asistenciaExenta = esIncendio || !esFID ? 0 : aNumero(opcion.asistencia_excenta)

	const base: OpcionCotizacionRequest = {
		tipo_cobertura: tipo,
		modo: opcion.modo,
		asistencia_afecta: aNumero(opcion.asistencia_afecta),
		asistencia_excenta: asistenciaExenta,
	}

	if (opcion.modo === 'tasa') {
		return {
			...base,
			tasa_afecta: aNumero(opcion.tasa_afecta),
			tasa_excenta: esIncendio ? 0 : aNumero(opcion.tasa_excenta),
			tasa_politica: aNumero(opcion.tasa_politica),
		}
	}

	return {
		...base,
		prima_afecta: aNumero(opcion.prima_afecta),
		prima_excenta: esIncendio ? 0 : aNumero(opcion.prima_excenta),
	}
}

function transformarARequest(
	values: FormValues,
	esCondominio: boolean,
	esFID: boolean,
): ActualizarCotizacionRequest {
	const tipos: TipoCobertura[] = esCondominio
		? ['incendio', 'incendio_sismo']
		: ['general']

	return {
		id_company: Number(values.id_company),
		monto_total_asegurado: Number(values.monto_total_asegurado),
		fecha_emision: values.fecha_emision,
		fecha_vencimiento: values.fecha_vencimiento,
		archivo: values.archivo ?? undefined,
		eliminar_archivo: values.eliminar_archivo,
		opciones: tipos
			.filter(tipo => values.opciones[tipo].activa)
			.map(tipo => construirOpcion(tipo, values.opciones[tipo], esFID)),
	}
}

type OpcionFieldsProps = {
	tipo: TipoCobertura
	titulo: string
	opcion: OpcionFormulario
	esFID: boolean
	esCondominio: boolean
	formik: ReturnType<typeof useFormik<FormValues>>
}

function OpcionFields({
	tipo,
	titulo,
	opcion,
	esFID,
	esCondominio,
	formik,
}: OpcionFieldsProps) {
	const prefijo = `opciones.${tipo}`
	const esIncendio = tipo === 'incendio'
	const mostrarExenta = !esIncendio

	return (
		<div className='space-y-3 rounded-md border border-border/70 p-3'>
			<div className='flex items-center justify-between gap-2'>
				<p className='text-sm font-medium text-foreground'>{titulo}</p>
				{esCondominio && (
					<label className='flex items-center gap-2 text-xs text-muted-foreground'>
						<span>Incluir</span>
						<Switch
							checked={opcion.activa}
							onCheckedChange={v => formik.setFieldValue(`${prefijo}.activa`, v)}
						/>
					</label>
				)}
			</div>

			{opcion.activa && (
				<div className='space-y-3'>
					<div className='space-y-1.5'>
						<Label className='text-xs'>Tipo de registro</Label>
						<RadioGroup
							value={opcion.modo}
							onValueChange={v => formik.setFieldValue(`${prefijo}.modo`, v)}
							className='flex gap-4'
						>
							<div className='flex items-center gap-2'>
								<RadioGroupItem value='tasa' id={`edit-${tipo}-modo-tasa`} />
								<Label htmlFor={`edit-${tipo}-modo-tasa`} className='text-sm font-normal'>
									Indicar tasas
								</Label>
							</div>
							<div className='flex items-center gap-2'>
								<RadioGroupItem value='prima' id={`edit-${tipo}-modo-prima`} />
								<Label htmlFor={`edit-${tipo}-modo-prima`} className='text-sm font-normal'>
									Indicar primas
								</Label>
							</div>
						</RadioGroup>
					</div>

					{opcion.modo === 'tasa' ? (
						<div className={mostrarExenta ? 'grid gap-3 sm:grid-cols-3' : 'grid gap-3 sm:grid-cols-2'}>
							<div className='space-y-1.5'>
								<Label className='text-xs'>Tasa afecta</Label>
								<Input type='number' min={0} step='0.00001' className='h-9 text-sm shadow-none' {...formik.getFieldProps(`${prefijo}.tasa_afecta`)} />
							</div>
							{mostrarExenta && (
								<div className='space-y-1.5'>
									<Label className='text-xs'>Tasa excenta</Label>
									<Input type='number' min={0} step='0.00001' className='h-9 text-sm shadow-none' {...formik.getFieldProps(`${prefijo}.tasa_excenta`)} />
								</div>
							)}
							<div className='space-y-1.5'>
								<Label className='text-xs'>Tasa política</Label>
								<Input type='number' min={0} step='0.00001' className='h-9 text-sm shadow-none' {...formik.getFieldProps(`${prefijo}.tasa_politica`)} />
							</div>
						</div>
					) : (
						<div className={mostrarExenta ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3'}>
							<div className='space-y-1.5'>
								<Label className='text-xs'>Prima afecta (UF)</Label>
								<Input type='number' min={0} step='0.00001' className='h-9 text-sm shadow-none' {...formik.getFieldProps(`${prefijo}.prima_afecta`)} />
							</div>
							{mostrarExenta && (
								<div className='space-y-1.5'>
									<Label className='text-xs'>Prima excenta (UF)</Label>
									<Input type='number' min={0} step='0.00001' className='h-9 text-sm shadow-none' {...formik.getFieldProps(`${prefijo}.prima_excenta`)} />
								</div>
							)}
						</div>
					)}

					{esFID && !esIncendio ? (
						<div className='grid gap-3 sm:grid-cols-2'>
							<div className='space-y-1.5'>
								<Label className='text-xs'>Asistencia afecta (UF)</Label>
								<Input type='number' min={0} step='0.00001' className='h-9 text-sm shadow-none' {...formik.getFieldProps(`${prefijo}.asistencia_afecta`)} />
							</div>
							<div className='space-y-1.5'>
								<Label className='text-xs'>Asistencia exenta (UF)</Label>
								<Input type='number' min={0} step='0.00001' className='h-9 text-sm shadow-none' {...formik.getFieldProps(`${prefijo}.asistencia_excenta`)} />
							</div>
						</div>
					) : (
						<div className='space-y-1.5'>
							<Label className='text-xs'>Adicional asistencia (UF)</Label>
							<Input type='number' min={0} step='0.00001' className='h-9 text-sm shadow-none' placeholder='0' {...formik.getFieldProps(`${prefijo}.asistencia_afecta`)} />
						</div>
					)}
				</div>
			)}
		</div>
	)
}

export default function DialogEditarCotizacion({
	solicitudId,
	idProspecto,
	tipoSolicitud,
	cotizacion,
	open,
	onOpenChange,
}: DialogEditarCotizacionProps) {
	const archivoInputRef = useRef<HTMLInputElement>(null)
	const { data: companies, isLoading: loadingCompanies } = useCompaniesSeguros({
		enabled: open,
	})
	const mutation = useActualizarCotizacion(solicitudId, idProspecto)
	const esCondominio = tipoSolicitud === 'unidades' || tipoSolicitud === 'espacios_comunes'

	const formik = useFormik<FormValues>({
		initialValues: construirInitialValues(cotizacion),
		enableReinitialize: true,
		validationSchema: crearEsquemaCotizacion(esCondominio).shape({
			eliminar_archivo: Yup.boolean(),
		}),
		onSubmit: async values => {
			const companySubmit = companies?.find(c => String(c.id) === values.id_company)
			const esFIDSubmit = companySubmit?.nombre === 'FID Seguros'
			const request = transformarARequest(values, esCondominio, esFIDSubmit)
			await mutation.mutateAsync({
				...request,
				idCotizacion: cotizacion.id,
			})
			onOpenChange(false)
		},
	})

	useEffect(() => {
		if (open) {
			formik.resetForm({ values: construirInitialValues(cotizacion) })
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open, cotizacion])

	const companySeleccionada = companies?.find(
		c => String(c.id) === formik.values.id_company,
	)
	const esFID = companySeleccionada?.nombre === 'FID Seguros'
	const errorOpciones =
		typeof formik.errors.opciones === 'string' ? formik.errors.opciones : null

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className='max-h-[90vh] max-w-2xl gap-4 overflow-y-auto'>
				<DialogHeader>
					<DialogTitle>Editar cotización</DialogTitle>
				</DialogHeader>

				<form onSubmit={formik.handleSubmit} className='space-y-3'>
					<div className='grid gap-3 sm:grid-cols-2'>
						<div className='space-y-1.5'>
							<Label className='text-xs'>Compañía aseguradora</Label>
							<Select
								value={formik.values.id_company || '__none__'}
								onValueChange={v => formik.setFieldValue('id_company', v === '__none__' ? '' : v)}
								disabled={loadingCompanies}
							>
								<SelectTrigger className='h-9 w-full text-sm'>
									<SelectValue placeholder={loadingCompanies ? 'Cargando…' : 'Seleccionar compañía'} />
								</SelectTrigger>
								<SelectContent>
									{companies?.map(c => (
										<SelectItem key={c.id} value={String(c.id)} className='text-sm'>
											{c.nombre}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							{formik.errors.id_company && formik.touched.id_company && (
								<p className='text-xs text-destructive'>{formik.errors.id_company}</p>
							)}
						</div>

						<div className='space-y-1.5'>
							<Label className='text-xs'>Monto total asegurado (UF)</Label>
							<Input type='number' min={0} step='0.00001' className='h-9 text-sm shadow-none' placeholder='0' {...formik.getFieldProps('monto_total_asegurado')} />
							{formik.errors.monto_total_asegurado && formik.touched.monto_total_asegurado && (
								<p className='text-xs text-destructive'>{formik.errors.monto_total_asegurado}</p>
							)}
						</div>
					</div>

					<div className='space-y-2'>
						<Label className='text-xs'>Coberturas cotizadas</Label>
						{esCondominio ? (
							<div className='space-y-3'>
								<OpcionFields tipo='incendio' titulo='Incendio' opcion={formik.values.opciones.incendio} esFID={esFID} esCondominio={esCondominio} formik={formik} />
								<OpcionFields tipo='incendio_sismo' titulo='Incendio + Sismo' opcion={formik.values.opciones.incendio_sismo} esFID={esFID} esCondominio={esCondominio} formik={formik} />
							</div>
						) : (
							<OpcionFields tipo='general' titulo='Cobertura general' opcion={formik.values.opciones.general} esFID={esFID} esCondominio={esCondominio} formik={formik} />
						)}
						{errorOpciones && formik.submitCount > 0 && (
							<p className='text-xs text-destructive'>{errorOpciones}</p>
						)}
					</div>

					<div className='grid gap-3 sm:grid-cols-2'>
						<div className='space-y-1.5'>
							<Label className='text-xs'>Fecha de emisión</Label>
							<Input type='date' className='h-9 text-sm shadow-none' {...formik.getFieldProps('fecha_emision')} />
							{formik.errors.fecha_emision && formik.touched.fecha_emision && (
								<p className='text-xs text-destructive'>{formik.errors.fecha_emision}</p>
							)}
						</div>
						<div className='space-y-1.5'>
							<Label className='text-xs'>Fecha de vencimiento</Label>
							<Input type='date' className='h-9 text-sm shadow-none' {...formik.getFieldProps('fecha_vencimiento')} />
							{formik.errors.fecha_vencimiento && formik.touched.fecha_vencimiento && (
								<p className='text-xs text-destructive'>{formik.errors.fecha_vencimiento}</p>
							)}
						</div>
					</div>

					<div className='space-y-1.5'>
						<Label className='text-xs'>Archivo cotización (PDF)</Label>
						<input
							ref={archivoInputRef}
							type='file'
							accept='.pdf,application/pdf'
							className='sr-only'
							onChange={e => {
								const seleccionado = e.target.files?.[0] ?? null
								if (seleccionado && validarTamanoArchivo(seleccionado)) {
									e.target.value = ''
									formik.setFieldValue('archivo', null)
									return
								}
								formik.setFieldValue('archivo', seleccionado)
								formik.setFieldValue('eliminar_archivo', false)
							}}
						/>
						{formik.values.archivo ? (
							<div className='flex items-center gap-2 rounded-md border border-border px-3 py-2'>
								<Upload className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
								<span className='flex-1 truncate text-xs'>{formik.values.archivo.name}</span>
								<button type='button' className='shrink-0 text-muted-foreground hover:text-foreground' onClick={() => { formik.setFieldValue('archivo', null); if (archivoInputRef.current) archivoInputRef.current.value = '' }}>
									<X className='h-3.5 w-3.5' />
								</button>
							</div>
						) : cotizacion.nombre_archivo && !formik.values.eliminar_archivo ? (
							<div className='flex items-center gap-2 rounded-md border border-border px-3 py-2'>
								<FileText className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
								<span className='flex-1 truncate text-xs'>{cotizacion.nombre_archivo}</span>
								<button type='button' className='shrink-0 text-muted-foreground hover:text-foreground' onClick={() => formik.setFieldValue('eliminar_archivo', true)}>
									<X className='h-3.5 w-3.5' />
								</button>
							</div>
						) : (
							<Button type='button' variant='outline' size='sm' onClick={() => archivoInputRef.current?.click()}>
								<Upload className='mr-1.5 h-3.5 w-3.5' />
								Elegir PDF
							</Button>
						)}
						{typeof formik.errors.archivo === 'string' && (
							<p className='text-xs text-destructive' role='alert'>{formik.errors.archivo}</p>
						)}
					</div>

					{mutation.isError && (
						<p className='text-xs text-destructive' role='alert'>
							{mutation.error instanceof Error ? mutation.error.message : 'Error al actualizar cotización'}
						</p>
					)}

					<DialogFooter className='gap-2'>
						<Button type='button' variant='outline' size='sm' onClick={() => onOpenChange(false)} disabled={formik.isSubmitting}>
							Cancelar
						</Button>
						<Button type='submit' size='sm' disabled={formik.isSubmitting || !formik.values.id_company}>
							{formik.isSubmitting ? <Loader2 className='mr-2 h-4 w-4 animate-spin' aria-hidden /> : null}
							Actualizar cotización
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
