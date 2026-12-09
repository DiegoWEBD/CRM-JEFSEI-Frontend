'use client'

import { Button } from '@/components/button'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from '@/components/dialog'
import { Label } from '@/components/label'
import { Check, Copy, KeyRound } from 'lucide-react'
import { useState } from 'react'

export type ContrasenaTemporal = {
	rut: string
	nombre: string
	contrasena: string
}

type DialogRestablecerPasswordProps = {
	contrasenaTemporal: ContrasenaTemporal | null
	onOpenChange: (open: boolean) => void
}

/**
 * Muestra la contraseña temporal generada por
 * `POST /usuarios/{rut}/password-temporal`. Se enseña una sola vez: el
 * usuario debe cambiarla en su próximo inicio de sesión.
 */
export default function DialogRestablecerPassword({
	contrasenaTemporal,
	onOpenChange,
}: DialogRestablecerPasswordProps) {
	const [copiada, setCopiada] = useState(false)

	const handleOpenChange = (abierto: boolean) => {
		if (!abierto) {
			setCopiada(false)
			onOpenChange(false)
		}
	}

	const copiar = async () => {
		if (!contrasenaTemporal) return
		await navigator.clipboard.writeText(contrasenaTemporal.contrasena)
		setCopiada(true)
	}

	return (
		<Dialog open={contrasenaTemporal != null} onOpenChange={handleOpenChange}>
			<DialogContent className='max-h-[90vh] overflow-y-auto p-0 sm:max-w-xl'>
				<div className='border-b border-border px-6 py-4'>
					<DialogTitle className='text-lg font-semibold'>
						Contraseña temporal
					</DialogTitle>
					<DialogDescription className='text-sm text-muted-foreground'>
						La contraseña temporal de{' '}
						<strong>{contrasenaTemporal?.nombre}</strong> se muestra una sola
						vez. Guárdala y entrégala por un canal seguro.
					</DialogDescription>
				</div>

				<div className='space-y-4 px-6 py-4'>
					<div className='rounded-md border border-amber-300 bg-amber-50 p-4'>
						<Label className='text-xs text-muted-foreground'>
							Contraseña temporal
						</Label>
						<p className='mt-1 font-mono text-sm select-all'>
							{contrasenaTemporal?.contrasena}
						</p>
					</div>
					<p className='text-xs text-muted-foreground'>
						El usuario deberá cambiar esta contraseña en su próximo inicio de
						sesión.
					</p>
				</div>

				<div className='flex items-center justify-end gap-2 border-t border-border px-6 py-4'>
					<Button
						type='button'
						variant='outline'
						size='sm'
						className='h-9 gap-1 text-xs'
						onClick={copiar}
					>
						{copiada ? (
							<Check className='size-3' />
						) : (
							<Copy className='size-3' />
						)}
						{copiada ? 'Copiada' : 'Copiar'}
					</Button>
					<Button
						type='button'
						size='sm'
						className='h-9 gap-1 text-xs'
						onClick={() => handleOpenChange(false)}
					>
						<KeyRound className='size-3' />
						Entendido
					</Button>
				</div>
			</DialogContent>
		</Dialog>
	)
}
