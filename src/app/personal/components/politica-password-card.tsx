'use client'

import { Badge } from '@/components/badge'
import { Button } from '@/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/card'
import Select from '@/components/forms/select/select'
import SelectContent from '@/components/forms/select/select-content/select-content'
import SelectItem from '@/components/forms/select/select-item/select-item'
import SelectTrigger from '@/components/forms/select/select-trigger/select-trigger'
import SelectValue from '@/components/forms/select/select-value/select-value'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { useConfiguracionSeguridad } from '@/hooks/seguridad/use-configuracion-seguridad'
import { useGuardarConfiguracionSeguridad } from '@/hooks/seguridad/use-guardar-configuracion-seguridad'
import { useFormik } from 'formik'
import { ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import * as Yup from 'yup'

type UnidadVigencia = 'DIAS' | 'MESES'

type PoliticaPasswordFormValues = {
	valor: string
	unidad: UnidadVigencia
}

function textoVigencia(
	valor: number | null | undefined,
	unidad: UnidadVigencia | null | undefined,
): string {
	if (valor == null || unidad == null) return 'Sin vigencia'
	const unidadTexto =
		unidad === 'MESES'
			? valor === 1
				? 'mes'
				: 'meses'
			: valor === 1
				? 'día'
				: 'días'
	return `Vigencia actual: ${valor} ${unidadTexto}`
}

/**
 * Configuración de la vigencia máxima de contraseña (rotación de contraseñas).
 *
 * El valor se interpreta en la unidad seleccionada (días o meses); los meses
 * se evalúan como 30 días por mes. Con el valor vacío la vigencia queda
 * desactivada (las contraseñas no vencen).
 */
export default function PoliticaPasswordCard() {
	const { data: configuracion, isFetching } = useConfiguracionSeguridad()
	const guardar = useGuardarConfiguracionSeguridad()

	const validationSchema = Yup.object({
		valor: Yup.string()
			.matches(/^\d*$/, 'Debe ser un número entero')
			.test('maximo', 'El valor es demasiado alto', function (v) {
				if (!v) return true
				const maximo = this.parent.unidad === 'MESES' ? 120 : 3650
				return Number(v) <= maximo
			}),
	})

	const formik = useFormik<PoliticaPasswordFormValues>({
		enableReinitialize: true,
		initialValues: {
			valor:
				configuracion?.vigencia_password_valor != null
					? String(configuracion.vigencia_password_valor)
					: '',
			unidad: configuracion?.vigencia_password_unidad ?? 'DIAS',
		},
		validationSchema,
		onSubmit: async values => {
			// El input es type='number': normalizar a string por si Formik
			// almacena el valor como número.
			const textoValor = String(values.valor ?? '').trim()
			const hayVigencia = textoValor !== ''
			try {
				await guardar.mutateAsync({
					vigencia_password_valor: hayVigencia ? Number(textoValor) : null,
					vigencia_password_unidad: hayVigencia ? values.unidad : null,
				})
				toast.success('Política de contraseñas actualizada')
			} catch {
				toast.error('Error al guardar la política de contraseñas')
			}
		},
	})

	return (
		<Card className='border-border bg-card shadow-none'>
			<CardHeader className='pb-2 pt-4'>
				<div className='flex flex-wrap items-center justify-between gap-2'>
					<CardTitle className='flex items-center gap-2 text-sm font-semibold leading-tight tracking-tight text-foreground'>
						<ShieldCheck className='size-4 text-muted-foreground' />
						Política de contraseñas
					</CardTitle>
					<Badge variant='secondary' className='text-xs font-medium'>
						{textoVigencia(
							configuracion?.vigencia_password_valor,
							configuracion?.vigencia_password_unidad,
						)}
					</Badge>
				</div>
				<p className='text-xs text-muted-foreground'>
					Tiempo máximo de validez de la contraseña. Los usuarios con la
					contraseña vencida deberán cambiarla antes de volver a usar el
					sistema.
				</p>
			</CardHeader>
			<CardContent className='pb-4'>
				<form onSubmit={formik.handleSubmit}>
					<div className='flex gap-3'>
						<div className='w-32 space-y-1.5'>
							<Label htmlFor='vigencia-valor' className='text-xs'>
								Vigencia máxima
							</Label>
							<Input
								id='vigencia-valor'
								name='valor'
								type='number'
								min='1'
								placeholder='Sin vigencia'
								className='h-9 w-full text-sm shadow-none'
								value={formik.values.valor}
								onChange={e =>
									// setFieldValue con string evita la coerción de
									// Formik de los inputs numéricos a number.
									formik.setFieldValue('valor', String(e.target.value))
								}
								onBlur={formik.handleBlur}
								disabled={isFetching || guardar.isPending}
							/>
						</div>
						<div className='w-32 space-y-1.5'>
							<Label htmlFor='vigencia-unidad' className='text-xs'>
								Unidad
							</Label>
							<Select
								value={formik.values.unidad}
								onValueChange={(v: string) =>
									formik.setFieldValue('unidad', v as UnidadVigencia)
								}
								disabled={isFetching || guardar.isPending}
							>
								<SelectTrigger
									id='vigencia-unidad'
									className='h-9 w-full text-sm shadow-none'
								>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value='DIAS'>Días</SelectItem>
									<SelectItem value='MESES'>Meses</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<Button
							type='submit'
							size='sm'
							className='h-9 text-xs'
							disabled={isFetching || guardar.isPending}
						>
							{guardar.isPending ? 'Guardando...' : 'Guardar'}
						</Button>
					</div>
					{formik.touched.valor && formik.errors.valor && (
						<p className='mt-1.5 text-xs text-destructive'>
							{formik.errors.valor}
						</p>
					)}
					<p className='mt-2 text-xs text-muted-foreground'>
						Déjalo vacío para desactivar la vigencia (las contraseñas no
						vencen). Los meses se evalúan como 30 días por mes.
					</p>
				</form>
			</CardContent>
		</Card>
	)
}
