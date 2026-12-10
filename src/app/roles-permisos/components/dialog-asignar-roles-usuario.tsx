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
import DialogConfirmarReautenticacion from '@/components/reautenticacion/dialog-confirmar-reautenticacion'
import { Skeleton } from '@/components/skeleton'
import Usuario from '@/dominio/usuario/usuario'
import { useObtenerRoles } from '@/hooks/roles/use-obtener-roles'
import { useActualizarRolesUsuario } from '@/hooks/usuarios/use-actualizar-roles-usuario'
import { mensajeDeErrorServidor } from '@/lib/errores'
import { useFormik } from 'formik'
import { useState } from 'react'
import * as Yup from 'yup'

type DialogAsignarRolesUsuarioProps = {
	usuario: Usuario | null
	cerrarDialog: () => void
}

/**
 * La contraseña de reautenticación (L-10) se pide en el diálogo de
 * confirmación, no en este formulario.
 */
export default function DialogAsignarRolesUsuario({
	usuario,
	cerrarDialog,
}: DialogAsignarRolesUsuarioProps) {
	const { data: roles, isFetching } = useObtenerRoles()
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
			cerrarDialog()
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
			<Dialog open={usuario !== null} onOpenChange={handleOpenChange}>
				<DialogContent className='max-h-[90vh] overflow-y-auto'>
					<DialogHeader>
						<DialogTitle>Asignar roles</DialogTitle>
						<DialogDescription>
							Selecciona los roles de <strong>{usuario?.nombre}</strong> (
							{usuario?.rut}).
						</DialogDescription>
					</DialogHeader>

					<form onSubmit={formik.handleSubmit} className='space-y-4'>
						<div className='grid gap-1.5 sm:grid-cols-2'>
							{isFetching && !roles ? (
								Array.from({ length: 4 }).map((_, i) => (
									<Skeleton key={i} className='h-10 w-full rounded-md' />
								))
							) : (
								<>
									{roles?.map(rol => (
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
								</>
							)}
						</div>

						{errorRoles && <p className='text-xs text-destructive'>{errorRoles}</p>}

						<DialogFooter>
							<Button
								type='button'
								variant='outline'
								size='sm'
								className='text-xs shadow-none'
								disabled={actualizarRoles.isPending}
								onClick={() => handleOpenChange(false)}
							>
								Cancelar
							</Button>
							<Button
								type='submit'
								size='sm'
								className='text-xs shadow-none'
								disabled={actualizarRoles.isPending}
							>
								Guardar roles
							</Button>
						</DialogFooter>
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
