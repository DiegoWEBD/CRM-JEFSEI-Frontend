'use client'

import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/alert-dialog'
import { Button } from '@/components/button'
import CampoReautenticacion from '@/components/reautenticacion/campo-reautenticacion'
import { ReactNode, useState } from 'react'

type DialogConfirmarReautenticacionProps = {
	open: boolean
	onOpenChange: (open: boolean) => void
	titulo: string
	descripcion?: ReactNode
	textoConfirmar?: string
	textoCancelar?: string
	variant?: 'default' | 'destructive'
	isPending?: boolean
	/** Mensaje del backend (p. ej. contraseña incorrecta) a mostrar inline. */
	error?: string | null
	/**
	 * Confirma la acción con la contraseña. Debe **rechazar** si la
	 * confirmación falla: con respuesta positiva el campo se limpia para la
	 * próxima confirmación; si falla, conserva lo escrito para reintentar.
	 */
	onConfirmar: (contrasena: string) => Promise<void>
	/** Se avisa al cambiar la contraseña (para que el padre limpie su error). */
	onCambioContrasena?: () => void
}

/**
 * Confirmación de una acción sensible (L-10) que pide la contraseña actual
 * dentro del diálogo de confirmación: la acción se prepara en su propio
 * diálogo y recién aquí se confirma con la contraseña.
 */
export default function DialogConfirmarReautenticacion({
	open,
	onOpenChange,
	titulo,
	descripcion,
	textoConfirmar = 'Confirmar',
	textoCancelar = 'Cancelar',
	variant = 'default',
	isPending = false,
	error = null,
	onConfirmar,
	onCambioContrasena,
}: DialogConfirmarReautenticacionProps) {
	const [contrasena, setContrasena] = useState('')
	const [errorCampo, setErrorCampo] = useState<string | null>(null)

	const cambiarContrasena = (valor: string) => {
		setContrasena(valor)
		setErrorCampo(null)
		onCambioContrasena?.()
	}

	const handleOpenChange = (abierto: boolean) => {
		if (!abierto) {
			setContrasena('')
			setErrorCampo(null)
			onOpenChange(false)
		}
	}

	const confirmar = () => {
		if (!contrasena.trim()) {
			setErrorCampo('Ingresa tu contraseña para confirmar')
			return
		}
		onConfirmar(contrasena)
			.then(() => {
				// Respuesta positiva: el campo queda limpio para la próxima
				// confirmación (si falla se conserva lo escrito para reintentar).
				setContrasena('')
				setErrorCampo(null)
			})
			.catch(() => {
				// El padre muestra el error del backend vía la prop `error`.
			})
	}

	return (
		<AlertDialog open={open} onOpenChange={handleOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{titulo}</AlertDialogTitle>
					{descripcion && (
						<AlertDialogDescription>{descripcion}</AlertDialogDescription>
					)}
				</AlertDialogHeader>

				<div className='px-1'>
					<CampoReautenticacion
						value={contrasena}
						onChange={cambiarContrasena}
						error={errorCampo ?? error ?? undefined}
					/>
				</div>

				<AlertDialogFooter>
					<AlertDialogCancel disabled={isPending}>
						{textoCancelar}
					</AlertDialogCancel>
					<Button
						type='button'
						variant={variant}
						size='sm'
						className='text-xs shadow-none'
						disabled={isPending}
						onClick={confirmar}
					>
						{isPending ? 'Confirmando…' : textoConfirmar}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)
}
