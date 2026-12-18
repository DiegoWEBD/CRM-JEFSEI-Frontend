'use client'

import { Button } from '@/components/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from '@/components/dialog'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import CompanySeguro from '@/dominio/company-seguro/company-seguro'
import { useActualizarPrimaNetaMinimaUnidades } from '@/hooks/companies-seguros/use-actualizar-prima-neta-minima-unidades'
import { usePrimaNetaMinimaUnidades } from '@/hooks/companies-seguros/use-prima-neta-minima-unidades'
import { useState } from 'react'

type DialogPrimaMinimaUnidadesProps = {
	company: CompanySeguro
	cerrarDialog: () => void
}

/**
 * Prima neta mínima (UF) del seguro individual de unidades de una compañía.
 * El valor se carga desde la API al montar (la clave en el padre hace el reset)
 * y un valor vacío significa «sin mínimo».
 */
export default function DialogPrimaMinimaUnidades({
	company,
	cerrarDialog,
}: DialogPrimaMinimaUnidadesProps) {
	const { data, isLoading } = usePrimaNetaMinimaUnidades(company.id)
	const mutation = useActualizarPrimaNetaMinimaUnidades()

	const [valorEditado, setValorEditado] = useState<string | null>(null)
	const [error, setError] = useState<string | null>(null)

	// El valor cargado de la API se muestra hasta que el usuario edita el campo.
	const valor =
		valorEditado ??
		(data && data.prima_neta_minima != null ? String(data.prima_neta_minima) : '')

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault()

		const limpio = valor.trim()
		let prima: number | null = null

		if (limpio !== '') {
			const numero = Number(limpio)
			if (!Number.isFinite(numero) || numero <= 0) {
				setError('La prima neta mínima debe ser mayor a 0')
				return
			}
			prima = numero
		}

		try {
			await mutation.mutateAsync({ id: company.id, prima_neta_minima: prima })
			cerrarDialog()
		} catch {
			// El error ya se notifica globalmente (MutationCache onError).
		}
	}

	return (
		<Dialog
			open
			onOpenChange={open => {
				if (!open) cerrarDialog()
			}}
		>
			<DialogContent>
				<DialogTitle>Prima neta mínima (seguro individual)</DialogTitle>
				<DialogDescription>
					Define la prima neta mínima por unidad para el seguro individual de
					unidades de {company.nombre}. Aplica por igual a las opciones Incendio
					e Incendio + Sismo. Déjala vacía para no aplicar mínimo.
				</DialogDescription>

				<form onSubmit={handleSubmit} className='space-y-4'>
					<div className='space-y-2'>
						<Label>Prima neta mínima (UF)</Label>
						<Input
							type='number'
							min={0}
							step='any'
							value={valor}
							onChange={e => {
								setValorEditado(e.target.value)
								setError(null)
							}}
							placeholder='Ej: 2.5'
							aria-label='Prima neta mínima'
						/>
						<p className='text-xs text-muted-foreground'>
							Vacío = sin mínimo. Se aplica solo cuando el seguro es individual.
						</p>
					</div>

					{error && <p className='text-xs text-destructive'>{error}</p>}

					<div className='flex justify-end gap-2'>
						<Button type='button' variant='outline' onClick={cerrarDialog}>
							Cancelar
						</Button>
						<Button
							type='submit'
							disabled={mutation.isPending || isLoading}
						>
							{mutation.isPending ? 'Guardando...' : 'Guardar'}
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	)
}
