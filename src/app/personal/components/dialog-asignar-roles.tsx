'use client'

import { Button } from '@/components/button'
import { Checkbox } from '@/components/checkbox'
import CampoReautenticacion from '@/components/reautenticacion/campo-reautenticacion'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from '@/components/dialog'
import { Label } from '@/components/label'
import Usuario from '@/dominio/usuario/usuario'
import { RolJson } from '@/hooks/roles/use-obtener-roles'
import { useActualizarRolesUsuario } from '@/hooks/usuarios/use-actualizar-roles-usuario'
import { useFormik } from 'formik'
import * as Yup from 'yup'

type DialogAsignarRolesProps = {
	usuario: Usuario | null
	rolesList: RolJson[]
	onOpenChange: (open: boolean) => void
}

/**
 * Asignación de roles de un usuario (decisión D-1a, permiso
 * `USUARIO_ASIGNAR_ROLES`). Persiste vía `PUT /usuarios/{rut}/roles`.
 */
export default function DialogAsignarRoles({
	usuario,
	rolesList,
	onOpenChange,
}: DialogAsignarRolesProps) {
	const actualizarRoles = useActualizarRolesUsuario()

	const formik = useFormik({
		enableReinitialize: true,
		initialValues: {
			codigo_roles: usuario ? usuario.roles.map(rol => rol.codigo) : [],
			contrasenaReautenticacion: '',
		},
		validationSchema: Yup.object({
			codigo_roles: Yup.array()
				.of(Yup.string())
				.min(1, 'Debe asignar al menos un rol'),
			contrasenaReautenticacion: Yup.string().required(
				'Ingresa tu contraseña para confirmar',
			),
		}),
		onSubmit: values => {
			if (!usuario) return
			actualizarRoles.mutate(
				{
					rut: usuario.rut,
					codigoRoles: values.codigo_roles,
					contrasenaReautenticacion: values.contrasenaReautenticacion,
				},
				{ onSuccess: () => onOpenChange(false) },
			)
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
			onOpenChange(false)
		}
	}

	const errorRoles =
		formik.submitCount > 0 && typeof formik.errors.codigo_roles === 'string'
			? formik.errors.codigo_roles
			: null

	return (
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

						<CampoReautenticacion
							value={formik.values.contrasenaReautenticacion}
							onChange={v =>
								formik.setFieldValue('contrasenaReautenticacion', v)
							}
							error={
								formik.touched.contrasenaReautenticacion
									? (formik.errors.contrasenaReautenticacion as string)
									: undefined
							}
						/>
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
							{actualizarRoles.isPending ? 'Guardando...' : 'Guardar roles'}
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	)
}
