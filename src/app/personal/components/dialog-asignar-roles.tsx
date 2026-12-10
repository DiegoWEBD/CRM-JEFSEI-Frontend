'use client'

import { Button } from '@/components/button'
import { Checkbox } from '@/components/checkbox'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from '@/components/dialog'
import { Label } from '@/components/label'
import DialogConfirmarReautenticacion from '@/components/reautenticacion/dialog-confirmar-reautenticacion'
import Usuario from '@/dominio/usuario/usuario'
import { RolJson } from '@/hooks/roles/use-obtener-roles'
import { useActualizarRolesUsuario } from '@/hooks/usuarios/use-actualizar-roles-usuario'
import { mensajeDeErrorServidor } from '@/lib/errores'
import { useFormik } from 'formik'
import { useState } from 'react'
import * as Yup from 'yup'

type DialogAsignarRolesProps = {
	usuario: Usuario | null
	rolesList: RolJson[]
	onOpenChange: (open: boolean) => void
}

/**
 * Asignación de roles de un usuario (decisión D-1a, permiso
 * `USUARIO_ASIGNAR_ROLES`). Persiste vía `PUT /usuarios/{rut}/roles`.
 *
 * La contraseña de reautenticación (L-10) se pide en el diálogo de
 * confirmación, no en este formulario.
 */
export default function DialogAsignarRoles({
	usuario,
	rolesList,
	onOpenChange,
}: DialogAsignarRolesProps) {
	const actualizarRoles = useActualizarRolesUsuario()
	const [confirmacionAbierta, setConfirmacionAbierta] = useState(false)
	const [errorConfirmacion, setErrorConfirmacion] = useState<string | null>(
		null,
	)

	const formik = useFormik({
		enableReinitialize: true,
		initialValues: {
			codigo_roles: usuario ? usuario.roles.map(rol => rol.codigo) : [],
		},
		validationSchema: Yup.object({
			codigo_roles: Yup.array()
				.of(Yup.string())
				.min(1, 'Debe asignar al menos un rol'),
		}),
		onSubmit: () => {
			if (!usuario) return
			setErrorConfirmacion(null)
			setConfirmacionAbierta(true)
		},
	})

	const alternarRol = (codigo: string) => {
		const actuales = formik.values.codigo_roles
		const nuevos = actuales.includes(codigo)
			? actuales.filter(rol => rol !== codigo)
			: [...actuales, codigo]
		formik.setFieldValue('codigo_roles', nuevos)
	}

	const handleOpenChange = (abierto: boolean) => {
		if (!abierto) {
			formik.resetForm()
			setConfirmacionAbierta(false)
			setErrorConfirmacion(null)
			onOpenChange(false)
		}
	}

	const confirmarAsignacion = async (contrasena: string) => {
		if (!usuario) return
		setErrorConfirmacion(null)
		try {
			await actualizarRoles.mutateAsync({
				rut: usuario.rut,
				codigoRoles: formik.values.codigo_roles,
				contrasenaReautenticacion: contrasena,
			})
		} catch (error) {
			setErrorConfirmacion(
				mensajeDeErrorServidor(error) ??
					'No se pudo confirmar la acción. Intenta nuevamente.',
			)
			// Relanza para que la confirmación sepa que falló y conserve el campo.
			throw error
		}
		handleOpenChange(false)
	}

	const errorRoles =
		formik.submitCount > 0 && typeof formik.errors.codigo_roles === 'string'
			? formik.errors.codigo_roles
			: null

	return (
		<>
			<Dialog open={usuario != null} onOpenChange={handleOpenChange}>
				<DialogContent className='max-h-[90vh] overflow-y-auto p-0 sm:max-w-xl'>
					<div className='border-b border-border px-6 py-4'>
						<DialogTitle className='text-lg font-semibold'>
							Asignar roles
						</DialogTitle>
						<DialogDescription className='text-sm text-muted-foreground'>
							Selecciona los roles de <strong>{usuario?.nombre}</strong> (
							{usuario?.rut}).
						</DialogDescription>
					</div>

					<form onSubmit={formik.handleSubmit}>
						<div className='space-y-4 px-6 py-4'>
							<Label className='text-xs'>Roles</Label>
							<div className='grid gap-1.5 sm:grid-cols-2'>
								{rolesList.map(rol => (
									<label
										key={rol.codigo}
										className='flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-xs hover:bg-muted/40'
									>
										<Checkbox
											checked={formik.values.codigo_roles.includes(rol.codigo)}
											onCheckedChange={() => alternarRol(rol.codigo)}
										/>
										{rol.nombre}
									</label>
								))}
							</div>
							{errorRoles && (
								<p className='text-xs text-destructive'>{errorRoles}</p>
							)}
						</div>

						<div className='flex items-center justify-end gap-2 border-t border-border px-6 py-4'>
							<Button
								type='button'
								variant='outline'
								size='sm'
								className='h-9 text-xs'
								disabled={actualizarRoles.isPending}
								onClick={() => handleOpenChange(false)}
							>
								Cancelar
							</Button>
							<Button
								type='submit'
								size='sm'
								className='h-9 text-xs'
								disabled={actualizarRoles.isPending}
							>
								Guardar roles
							</Button>
						</div>
					</form>
				</DialogContent>
			</Dialog>

			<DialogConfirmarReautenticacion
				open={confirmacionAbierta}
				onOpenChange={setConfirmacionAbierta}
				titulo='Confirmar asignación de roles'
				descripcion={
					<>
						Se actualizarán los roles de <strong>{usuario?.nombre}</strong> (
						{usuario?.rut}). Confirma con tu contraseña para continuar.
					</>
				}
				textoConfirmar='Guardar roles'
				isPending={actualizarRoles.isPending}
				error={errorConfirmacion}
				onConfirmar={confirmarAsignacion}
				onCambioContrasena={() => setErrorConfirmacion(null)}
			/>
		</>
	)
}
