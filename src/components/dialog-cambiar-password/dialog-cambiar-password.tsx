'use client'

import { Button } from '@/components/button'
import FormCambiarPassword from '@/components/cambiar-password/form-cambiar-password'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/dialog'
import { REQUISITOS_PASSWORD } from '@/lib/validacion-password'

type DialogCambiarPasswordProps = {
	open: boolean
	onOpenChange: (open: boolean) => void
	rut: string
}

/**
 * Diálogo de cambio de contraseña voluntario (desde /perfil). El formulario
 * vive en `FormCambiarPassword` (compartido con la pantalla dedicada
 * /cambiar-password). Al cerrarse, el formulario se desmonta y queda limpio
 * para la próxima apertura.
 */
export default function DialogCambiarPassword({
	open,
	onOpenChange,
	rut,
}: DialogCambiarPasswordProps) {
	function handleOpenChange(nuevoOpen: boolean) {
		onOpenChange(nuevoOpen)
	}

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className='max-w-md'>
				<DialogHeader>
					<DialogTitle>Cambiar contraseña</DialogTitle>
					<DialogDescription>{REQUISITOS_PASSWORD}</DialogDescription>
				</DialogHeader>
				<FormCambiarPassword
					rut={rut}
					onCambiada={() => onOpenChange(false)}
					acciones={
						<Button
							type='button'
							variant='outline'
							size='sm'
							className='h-9 text-xs'
							onClick={() => handleOpenChange(false)}
						>
							Cancelar
						</Button>
					}
				/>
			</DialogContent>
		</Dialog>
	)
}
