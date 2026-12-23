'use client'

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
import { Label } from '@/components/label'
import type Cotizacion from '@/dominio/cotizacion/cotizacion'
import { ETIQUETAS_COBERTURA } from '@/dominio/cotizacion/cotizacion'
import { useGenerarDesgloseUnidades } from '@/hooks/estudio-comercial/use-generar-desglose-unidades'
import { useUfValue } from '@/hooks/uf/use-uf-value'
import { formatUF } from '@/lib/uf'
import { Download, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

type DialogDesgloseUnidadesProps = {
	solicitudId: number
	cotizaciones: Cotizacion[]
	open: boolean
	onOpenChange: (open: boolean) => void
}

export default function DialogDesgloseUnidades({
	solicitudId,
	cotizaciones,
	open,
	onOpenChange,
}: DialogDesgloseUnidadesProps) {
	const [idsSeleccionados, setIdsSeleccionados] = useState<number[]>([])
	const [cantidadCuotas, setCantidadCuotas] = useState('11')
	const [valorUf, setValorUf] = useState('')
	const [tipoSeguro, setTipoSeguro] = useState('colectiva')
	const [usarMontoSugerido, setUsarMontoSugerido] = useState(true)
	const [usarMontoPersonalizado, setUsarMontoPersonalizado] = useState(false)
	const [montosEjemplo, setMontosEjemplo] = useState<string[]>([])
	const generarMutation = useGenerarDesgloseUnidades()
	const { cargando: cargandoUf, refrescar: fetchUf } = useUfValue()

	const cuotasValidas = Number(cantidadCuotas) > 0
	const ufValido = Number(valorUf) > 0

	const toggleId = (id: number) => {
		setIdsSeleccionados(prev =>
			prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id],
		)
	}

	const manejarUf = (soloSiVacio = false) => {
		void fetchUf().then(valor => {
			if (valor == null) return
			setValorUf(actual => (soloSiVacio && actual ? actual : String(valor)))
		})
	}

	// Al abrir, obtiene la UF del día solo si el campo está vacío.
	useEffect(() => {
		if (open && !valorUf) manejarUf(true)
		// eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir
	}, [open])

	const handleOpenChange = (next: boolean) => {
		if (!next) {
			setIdsSeleccionados([])
			setTipoSeguro('colectiva')
			setUsarMontoSugerido(true)
			setUsarMontoPersonalizado(false)
			setMontosEjemplo([])
			generarMutation.reset()
		}
		onOpenChange(next)
	}

	const montosNumericos = montosEjemplo
		.map(m => Number(m))
		.filter(m => Number.isFinite(m) && m > 0)

	const hayMontoConfigurado =
		usarMontoSugerido || usarMontoPersonalizado || montosNumericos.length > 0

	const descargar = async () => {
		const blob = await generarMutation.mutateAsync({
			id_solicitud: solicitudId,
			ids_cotizacion: idsSeleccionados,
			cantidad_cuotas: Number(cantidadCuotas),
			valor_uf: Number(valorUf),
			tipo_seguro: tipoSeguro === 'individual' ? 'individual' : 'colectiva',
			usar_monto_sugerido: usarMontoSugerido,
			usar_monto_personalizado: usarMontoPersonalizado,
			montos_ejemplo: montosNumericos,
		})

		const url = URL.createObjectURL(blob)
		const a = document.createElement('a')
		a.href = url
		a.download = `desglose_unidades_solicitud_${solicitudId}.xlsx`
		a.click()
		URL.revokeObjectURL(url)
	}

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className='max-w-md gap-0 p-0'>
				<DialogHeader className='border-b border-border px-4 py-3 pr-12'>
					<DialogTitle className='text-base'>Desglose por unidad</DialogTitle>
					<DialogDescription>
						Seleccione las cotizaciones y configure las cuotas para generar el
						Excel con el desglose por unidad: la prima se reparte según el monto
						asegurado de cada unidad.
					</DialogDescription>
				</DialogHeader>

				<div className='max-h-[60vh] space-y-3 overflow-y-auto px-4 py-3'>
					<div className='space-y-2 rounded-md border border-border/70 bg-muted/10 p-2.5'>
						<div className='space-y-1.5'>
							<Label className='text-xs text-muted-foreground'>Cantidad de cuotas</Label>
							<Input
								type='number'
								min={1}
								className='h-8 text-sm shadow-none'
								value={cantidadCuotas}
								onChange={event => setCantidadCuotas(event.target.value)}
							/>
						</div>

						<div className='space-y-1.5'>
							<Label className='text-xs text-muted-foreground'>Valor UF (CLP)</Label>
							<div className='flex items-center gap-1.5'>
								<Input
									type='number'
									min={0}
									className='h-8 text-sm shadow-none'
									placeholder='Valor de la UF'
									value={valorUf}
									onChange={event => setValorUf(event.target.value)}
								/>
								<Button
									type='button'
									variant='outline'
									size='sm'
									className='h-8 px-2 shadow-none'
									onClick={() => manejarUf()}
									disabled={cargandoUf}
									title='Obtener valor UF del indicador'
								>
									<RefreshCw
										className={`size-3.5 ${cargandoUf ? 'animate-spin' : ''}`}
										aria-hidden
									/>
								</Button>
							</div>
						</div>
					</div>

					<div className='space-y-3 rounded-md border border-border/70 bg-muted/10 p-2.5'>
						<Campo label='Tipo de seguro'>
							<Select value={tipoSeguro} onValueChange={setTipoSeguro}>
								<SelectTrigger className='h-8 text-sm shadow-none'>
									<SelectValue placeholder='Seleccionar' />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value='colectiva'>Colectiva</SelectItem>
									<SelectItem value='individual'>Individual</SelectItem>
								</SelectContent>
							</Select>
						</Campo>

						<label className='flex items-center gap-2 rounded-md border border-border/70 bg-card px-3 py-2 text-xs'>
							<Checkbox
								checked={usarMontoSugerido}
								onCheckedChange={checked => setUsarMontoSugerido(checked === true)}
							/>
							<span>Usar monto sugerido</span>
						</label>

						<label className='flex items-center gap-2 rounded-md border border-border/70 bg-card px-3 py-2 text-xs'>
							<Checkbox
								checked={usarMontoPersonalizado}
								onCheckedChange={checked => setUsarMontoPersonalizado(checked === true)}
							/>
							<span>Usar monto personalizado</span>
						</label>

						<div className='space-y-2'>
							<p className='text-xs font-medium text-foreground'>
								Montos de ejemplo (UF total)
							</p>
							{montosEjemplo.length === 0 ? (
								<p className='text-xs text-muted-foreground'>
									Sin montos de ejemplo.
								</p>
							) : (
								<div className='space-y-2'>
									{montosEjemplo.map((monto, i) => (
										<div key={i} className='flex items-center gap-2'>
											<Input
												type='number'
												step='0.01'
												min='0'
												className='h-8 text-sm shadow-none'
												placeholder='Ej: 400000'
												value={monto}
												onChange={e => {
													const next = [...montosEjemplo]
													next[i] = e.target.value
													setMontosEjemplo(next)
												}}
											/>
											<Button
												type='button'
												variant='ghost'
												size='sm'
												className='h-8 shrink-0 px-2 text-muted-foreground'
												onClick={() =>
													setMontosEjemplo(montosEjemplo.filter((_, j) => j !== i))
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
								onClick={() => setMontosEjemplo([...montosEjemplo, ''])}
							>
								<Plus className='mr-1 size-3.5' />
								Agregar monto
							</Button>
							{!hayMontoConfigurado && (
								<p className='text-xs text-destructive'>
									Active el monto sugerido, el monto personalizado o agregue al menos un monto de ejemplo.
								</p>
							)}
						</div>
					</div>

					{cotizaciones.length === 0 ? (
						<p className='rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground'>
							Debe registrar al menos una cotización.
						</p>
					) : (
						cotizaciones.map(cotizacion => {
							const checked = idsSeleccionados.includes(cotizacion.id)

							return (
								<label
									key={cotizacion.id}
									className={`flex cursor-pointer items-start gap-2 rounded-md border p-2.5 text-xs transition-colors ${
										checked
											? 'border-primary/60 bg-primary/5'
											: 'border-border/70 bg-card hover:border-border'
									}`}
								>
									<Checkbox
										checked={checked}
										onCheckedChange={() => toggleId(cotizacion.id)}
										className='mt-0.5'
									/>
									<div className='min-w-0 flex-1 space-y-1'>
										<p className='font-medium text-foreground'>
											{cotizacion.company}
										</p>
										<p className='text-muted-foreground'>
											Monto asegurado: {formatUF(cotizacion.monto_total_asegurado)}
										</p>
										<div className='space-y-0.5 text-muted-foreground'>
											{(cotizacion.opciones ?? []).map(opcion => (
												<p key={opcion.tipo_cobertura}>
													{ETIQUETAS_COBERTURA[opcion.tipo_cobertura] ?? opcion.tipo_cobertura}:{' '}
													Prima bruta {formatUF(opcion.prima_bruta)}
												</p>
											))}
										</div>
									</div>
								</label>
							)
						})
					)}

					{generarMutation.isError ? (
						<p className='text-xs text-destructive'>
							Ocurrió un error al generar el archivo. Intente nuevamente.
						</p>
					) : null}
				</div>

				<DialogFooter className='border-t border-border px-4 py-3'>
					<Button
						type='button'
						variant='outline'
						size='sm'
						className='h-8 text-xs'
						onClick={() => handleOpenChange(false)}
					>
						Cerrar
					</Button>
					<Button
						type='button'
						size='sm'
						className='h-8 text-xs'
						disabled={
							idsSeleccionados.length === 0 ||
							!cuotasValidas ||
							!ufValido ||
							!hayMontoConfigurado ||
							generarMutation.isPending
						}
						onClick={descargar}
					>
						{generarMutation.isPending ? (
							<Loader2 className='mr-1 size-3 animate-spin' />
						) : (
							<Download className='mr-1 size-3' />
						)}
						Descargar Excel
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
