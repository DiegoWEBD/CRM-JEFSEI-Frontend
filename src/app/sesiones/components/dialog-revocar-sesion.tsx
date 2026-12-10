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
import Sesion from '@/dominio/sesion/sesion'
import { useRevocarSesion } from '@/hooks/sesiones/use-revocar-sesion'
import { useRevocarTodasSesionesUsuario } from '@/hooks/sesiones/use-revocar-todas-sesiones-usuario'
import { useState } from 'react'

type DialogRevocarSesionProps = {
	sesion: Sesion | null
	cerrarDialog: () => void
}

export default function DialogRevocarSesion({
	sesion,
	cerrarDialog,
}: DialogRevocarSesionProps) {
	const revocarMutation = useRevocarSesion()
	const revocarTodasMutation = useRevocarTodasSesionesUsuario()
	const [contrasena, setContrasena] = useState('')

	const isPending = revocarMutation.isPending || revocarTodasMutation.isPending

	// L-10: revocar es una acción sensible → se confirma con la contraseña actual.
	const cerrar = () => {
		setContrasena('')
		cerrarDialog()
	}

	const handleRevocarUna = () => {
		if (!sesion || !contrasena) return
		revocarMutation.mutate(
			{ sesionId: sesion.id, contrasenaReautenticacion: contrasena },
			{ onSuccess: cerrar },
		)
	}

	const handleRevocarTodas = () => {
		if (!sesion || !contrasena) return
		revocarTodasMutation.mutate(
			{ rutUsuario: sesion.rut_usuario, contrasenaReautenticacion: contrasena },
			{ onSuccess: cerrar },
		)
	}

	const nombreMostrado = sesion?.nombre_usuario ?? sesion?.rut_usuario ?? ''
	const dispositivoMostrado = sesion?.dispositivo ?? 'este dispositivo'

	return (
		<AlertDialog open={sesion !== null} onOpenChange={cerrar}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Revocar sesión</AlertDialogTitle>
					<AlertDialogDescription>
						¿Estás seguro de revocar la sesión de{' '}
						<strong>{nombreMostrado}</strong> en{' '}
						<strong>{dispositivoMostrado}</strong>?
					</AlertDialogDescription>
				</AlertDialogHeader>

				<div className='px-1'>
					<CampoReautenticacion value={contrasena} onChange={setContrasena} />
				</div>

				<AlertDialogFooter className='flex-col gap-2 sm:flex-row'>
					<AlertDialogCancel disabled={isPending}>
						Cancelar
					</AlertDialogCancel>
					<Button
						type='button'
						variant='outline'
						size='sm'
						className='text-xs shadow-none'
						disabled={isPending || !contrasena}
						onClick={handleRevocarUna}
					>
						{revocarMutation.isPending
							? 'Revocando...'
							: 'Revocar este dispositivo'}
					</Button>
					<Button
						type='button'
						variant='destructive'
						size='sm'
						className='text-xs shadow-none'
						disabled={isPending || !contrasena}
						onClick={handleRevocarTodas}
					>
						{revocarTodasMutation.isPending
							? 'Revocando...'
							: 'Revocar todos los dispositivos'}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)
}