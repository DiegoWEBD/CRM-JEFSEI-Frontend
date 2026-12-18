'use client'

import { useFormik } from 'formik'
import { Loader2, Upload, X } from 'lucide-react'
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
import { useRef } from 'react'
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
import { useRegistrarCotizacion } from '@/hooks/cotizaciones/use-registrar-cotizacion'
import { validarTamanoArchivo } from '@/lib/archivos'
import {
	aNumero,
	crearEsquemaCotizacion,
	opcionVacia,
	type OpcionFormulario,
	type OpcionesFormulario,
} from '@/lib/validacion-cotizacion'
import type {
	OpcionCotizacionRequest,
	RegistrarCotizacionRequest,
} from '@/aplicacion/cotizaciones/use-cases/registrar-cotizacion/dto/registrar-cotizacion-request'
import type { TipoCobertura } from '@/dominio/cotizacion/cotizacion'

type DialogRegistrarCotizacionProps = {
	solicitudId: number
	idProspecto: number
	tipoSolicitud: string
	open: boolean
	onOpenChange: (open: boolean) => void
}

type FormValues = {
	id_company: string
	monto_total_asegurado: string
	fecha_emision: string
	fecha_vencimiento: string
	archivo: File | null
	opciones: OpcionesFormulario
}

function crearInitialValues(esCondominio: boolean): FormValues {
	return {
		id_company: '',
		monto_total_asegurado: '',
		fecha_emision: '',
		fecha_vencimiento: '',
		archivo: null,
		opciones: {
			incendio: { ...opcionVacia(), activa: false },
			incendio_sismo: { ...opcionVacia(), activa: esCondominio },
			general: { ...opcionVacia(), activa: !esCondominio },
		},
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
): RegistrarCotizacionRequest {
	const tipos: TipoCobertura[] = esCondominio
		? ['incendio', 'incendio_sismo']
		: ['general']

	return {
		id_company: Number(values.id_company),
		monto_total_asegurado: Number(values.monto_total_asegurado),
		fecha_emision: values.fecha_emision,
		fecha_vencimiento: values.fecha_vencimiento,
		archivo: values.archivo ?? undefined,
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
								<RadioGroupItem value='tasa' id={`${tipo}-modo-tasa`} />
								<Label htmlFor={`${tipo}-modo-tasa`} className='text-sm font-normal'>
									Indicar tasas
								</Label>
							</div>
							<div className='flex items-center gap-2'>
								<RadioGroupItem value='prima' id={`${tipo}-modo-prima`} />
								<Label htmlFor={`${tipo}-modo-prima`} className='text-sm font-normal'>
									Indicar primas
								</Label>
							</div>
						</RadioGroup>
					</div>

					{opcion.modo === 'tasa' ? (
						<div className={mostrarExenta ? 'grid gap-3 sm:grid-cols-3' : 'grid gap-3 sm:grid-cols-2'}>
							<div className='space-y-1.5'>
								<Label className='text-xs'>Tasa afecta</Label>
								<Input
									type='number'
									min={0}
									step='0.00001'
									className='h-9 text-sm shadow-none'
									{...formik.getFieldProps(`${prefijo}.tasa_afecta`)}
								/>
							</div>
							{mostrarExenta && (
								<div className='space-y-1.5'>
									<Label className='text-xs'>Tasa excenta</Label>
									<Input
										type='number'
										min={0}
										step='0.00001'
										className='h-9 text-sm shadow-none'
										{...formik.getFieldProps(`${prefijo}.tasa_excenta`)}
									/>
								</div>
							)}
							<div className='space-y-1.5'>
								<Label className='text-xs'>Tasa política</Label>
								<Input
									type='number'
									min={0}
									step='0.00001'
									className='h-9 text-sm shadow-none'
									{...formik.getFieldProps(`${prefijo}.tasa_politica`)}
								/>
							</div>
						</div>
					) : (
						<div className={mostrarExenta ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3'}>
							<div className='space-y-1.5'>
								<Label className='text-xs'>Prima afecta (UF)</Label>
								<Input
									type='number'
									min={0}
									step='0.00001'
									className='h-9 text-sm shadow-none'
									{...formik.getFieldProps(`${prefijo}.prima_afecta`)}
								/>
							</div>
							{mostrarExenta && (
								<div className='space-y-1.5'>
									<Label className='text-xs'>Prima excenta (UF)</Label>
									<Input
										type='number'
										min={0}
										step='0.00001'
										className='h-9 text-sm shadow-none'
										{...formik.getFieldProps(`${prefijo}.prima_excenta`)}
									/>
								</div>
							)}
						</div>
					)}

					{esFID && !esIncendio ? (
						<div className='grid gap-3 sm:grid-cols-2'>
							<div className='space-y-1.5'>
								<Label className='text-xs'>Asistencia afecta (UF)</Label>
								<Input
									type='number'
									min={0}
									step='0.00001'
									className='h-9 text-sm shadow-none'
									{...formik.getFieldProps(`${prefijo}.asistencia_afecta`)}
								/>
							</div>
							<div className='space-y-1.5'>
								<Label className='text-xs'>Asistencia exenta (UF)</Label>
								<Input
									type='number'
									min={0}
									step='0.00001'
									className='h-9 text-sm shadow-none'
									{...formik.getFieldProps(`${prefijo}.asistencia_excenta`)}
								/>
							</div>
						</div>
					) : (
						<div className='space-y-1.5'>
							<Label className='text-xs'>Adicional asistencia (UF)</Label>
							<Input
								type='number'
								min={0}
								step='0.00001'
								className='h-9 text-sm shadow-none'
								placeholder='0'
								{...formik.getFieldProps(`${prefijo}.asistencia_afecta`)}
							/>
						</div>
					)}
				</div>
			)}
		</div>
	)
}

export default function DialogRegistrarCotizacion({
	solicitudId,
	idProspecto,
	tipoSolicitud,
	open,
	onOpenChange,
}: DialogRegistrarCotizacionProps) {
	const archivoInputRef = useRef<HTMLInputElement>(null)
	const { data: companies, isLoading: loadingCompanies } = useCompaniesSeguros({
		enabled: open,
	})
	const mutation = useRegistrarCotizacion(solicitudId, idProspecto)
	const esCondominio = tipoSolicitud === 'unidades' || tipoSolicitud === 'espacios_comunes'

	const formik = useFormik<FormValues>({
		initialValues: crearInitialValues(esCondominio),
		validationSchema: crearEsquemaCotizacion(esCondominio),
		onSubmit: async values => {
			const companySubmit = companies?.find(c => String(c.id) === values.id_company)
			const esFIDSubmit = companySubmit?.nombre === 'FID Seguros'
			const request = transformarARequest(values, esCondominio, esFIDSubmit)
			await mutation.mutateAsync(request)
			formik.resetForm({ values: crearInitialValues(esCondominio) })
			onOpenChange(false)
		},
		enableReinitialize: false,
	})

	const companySeleccionada = companies?.find(
		c => String(c.id) === formik.values.id_company,
	)
	const esFID = companySeleccionada?.nombre === 'FID Seguros'

	const handleOpenChange = (next: boolean) => {
		if (!next) {
			formik.resetForm({ values: crearInitialValues(esCondominio) })
		}
		onOpenChange(next)
	}

	const errorOpciones =
		typeof formik.errors.opciones === 'string' ? formik.errors.opciones : null

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className='max-h-[90vh] max-w-2xl gap-4 overflow-y-auto'>
				<DialogHeader>
					<DialogTitle>Registrar cotización recibida</DialogTitle>
				</DialogHeader>

				<form onSubmit={formik.handleSubmit} className='space-y-3'>
					<div className='grid gap-3 sm:grid-cols-2'>
						<div className='space-y-1.5'>
							<Label className='text-xs'>Compañía aseguradora</Label>
							<Select
								value={formik.values.id_company || '__none__'}
								onValueChange={v =>
									formik.setFieldValue('id_company', v === '__none__' ? '' : v)
								}
								disabled={loadingCompanies}
							>
								<SelectTrigger className='h-9 w-full text-sm'>
									<SelectValue
										placeholder={loadingCompanies ? 'Cargando…' : 'Seleccionar compañía'}
									/>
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
							<Input
								type='number'
								min={0}
								step='0.00001'
								className='h-9 text-sm shadow-none'
								placeholder='0'
								{...formik.getFieldProps('monto_total_asegurado')}
							/>
							{formik.errors.monto_total_asegurado &&
								formik.touched.monto_total_asegurado && (
									<p className='text-xs text-destructive'>
										{formik.errors.monto_total_asegurado}
									</p>
								)}
						</div>
					</div>

					<div className='space-y-2'>
						<Label className='text-xs'>Coberturas cotizadas</Label>
						{esCondominio ? (
							<div className='space-y-3'>
								<OpcionFields
									tipo='incendio'
									titulo='Incendio'
									opcion={formik.values.opciones.incendio}
									esFID={esFID}
									esCondominio={esCondominio}
									formik={formik}
								/>
								<OpcionFields
									tipo='incendio_sismo'
									titulo='Incendio + Sismo'
									opcion={formik.values.opciones.incendio_sismo}
									esFID={esFID}
									esCondominio={esCondominio}
									formik={formik}
								/>
							</div>
						) : (
							<OpcionFields
								tipo='general'
								titulo='Cobertura general'
								opcion={formik.values.opciones.general}
								esFID={esFID}
								esCondominio={esCondominio}
								formik={formik}
							/>
						)}
						{errorOpciones && formik.submitCount > 0 && (
							<p className='text-xs text-destructive'>{errorOpciones}</p>
						)}
					</div>

					<div className='grid gap-3 sm:grid-cols-2'>
						<div className='space-y-1.5'>
							<Label className='text-xs'>Fecha de emisión</Label>
							<Input
								type='date'
								className='h-9 text-sm shadow-none'
								{...formik.getFieldProps('fecha_emision')}
							/>
							{formik.errors.fecha_emision && formik.touched.fecha_emision && (
								<p className='text-xs text-destructive'>{formik.errors.fecha_emision}</p>
							)}
						</div>
						<div className='space-y-1.5'>
							<Label className='text-xs'>Fecha de vencimiento</Label>
							<Input
								type='date'
								className='h-9 text-sm shadow-none'
								{...formik.getFieldProps('fecha_vencimiento')}
							/>
							{formik.errors.fecha_vencimiento && formik.touched.fecha_vencimiento && (
								<p className='text-xs text-destructive'>
									{formik.errors.fecha_vencimiento}
								</p>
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
							}}
						/>
						{formik.values.archivo ? (
							<div className='flex items-center gap-2 rounded-md border border-border px-3 py-2'>
								<Upload className='h-3.5 w-3.5 shrink-0 text-muted-foreground' />
								<span className='flex-1 truncate text-xs'>{formik.values.archivo.name}</span>
								<button
									type='button'
									className='shrink-0 text-muted-foreground hover:text-foreground'
									onClick={() => {
										formik.setFieldValue('archivo', null)
										if (archivoInputRef.current) archivoInputRef.current.value = ''
									}}
								>
									<X className='h-3.5 w-3.5' />
								</button>
							</div>
						) : (
							<Button
								type='button'
								variant='outline'
								size='sm'
								onClick={() => archivoInputRef.current?.click()}
							>
								<Upload className='mr-1.5 h-3.5 w-3.5' />
								Elegir PDF
							</Button>
						)}
						{typeof formik.errors.archivo === 'string' && (
							<p className='text-xs text-destructive' role='alert'>
								{formik.errors.archivo}
							</p>
						)}
					</div>

					{mutation.isError && (
						<p className='text-xs text-destructive' role='alert'>
							{mutation.error instanceof Error
								? mutation.error.message
								: 'Error al guardar cotización'}
						</p>
					)}

					<DialogFooter className='gap-2'>
						<Button
							type='button'
							variant='outline'
							size='sm'
							onClick={() => handleOpenChange(false)}
							disabled={formik.isSubmitting}
						>
							Cancelar
						</Button>
						<Button
							type='submit'
							size='sm'
							disabled={formik.isSubmitting || !formik.values.id_company}
						>
							{formik.isSubmitting ? (
								<Loader2 className='mr-2 h-4 w-4 animate-spin' aria-hidden />
							) : null}
							Guardar cotización
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
