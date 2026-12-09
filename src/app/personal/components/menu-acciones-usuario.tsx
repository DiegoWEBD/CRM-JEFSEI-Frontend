'use client'

import { Button } from '@/components/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/dropdown-menu'
import PermissionGuard from '@/components/layouts/guards/permission-guard'
import Usuario from '@/dominio/usuario/usuario'
import {
	KeyRound,
	MoreHorizontal,
	Pencil,
	ShieldCheck,
	UserCheck,
	UserX,
	Trash2,
} from 'lucide-react'

/**
 * Permisos que pueden abrir el menú de acciones de una fila.
 * El trigger se renderiza si el usuario tiene al menos uno (OR).
 */
const PERMISOS_GESTION = [
	'USUARIO_EDITAR_DATOS',
	'USUARIO_ASIGNAR_ROLES',
	'USUARIO_RESTABLECER_PASSWORD',
	'USUARIO_HABILITAR',
	'USUARIO_ELIMINAR',
	'ADMINISTRAR_POLITICA_PASSWORD',
]

export interface MenuAccionesUsuarioProps {
	usuario: Usuario
	onEditar?: (usuario: Usuario) => void
	onAsignarRoles?: (usuario: Usuario) => void
	onRestablecerPassword?: (usuario: Usuario) => void
	onHabilitar?: (usuario: Usuario, habilitado: boolean) => void
	onEliminar?: (usuario: Usuario) => void
	onForzarCambio?: (usuario: Usuario, obligatorio: boolean) => void
}

/**
 * Menú de acciones de gestión por usuario (decisión D-1a).
 *
 * Cada ítem va envuelto en su propio PermissionGuard, así cada usuario
 * sólo ve lo que le corresponde. El trigger se oculta si no hay ninguna
 * acción disponible, para no dejar un menú vacío.
 */
export default function MenuAccionesUsuario({
	usuario,
	onEditar,
	onAsignarRoles,
	onRestablecerPassword,
	onHabilitar,
	onEliminar,
	onForzarCambio,
}: MenuAccionesUsuarioProps) {
	return (
		<PermissionGuard allowedPermissions={PERMISOS_GESTION}>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button
						variant='ghost'
						size='sm'
						className='h-8 w-8 shrink-0 p-0 shadow-none'
						aria-label={`Acciones de ${usuario.nombre}`}
					>
						<MoreHorizontal className='size-4' />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align='end' className='w-52'>
					{onEditar && (
						<PermissionGuard allowedPermissions={['USUARIO_EDITAR_DATOS']}>
							<DropdownMenuItem onSelect={() => onEditar(usuario)}>
								<Pencil className='size-4' />
								Editar datos
							</DropdownMenuItem>
						</PermissionGuard>
					)}

					{onAsignarRoles && (
						<PermissionGuard allowedPermissions={['USUARIO_ASIGNAR_ROLES']}>
							<DropdownMenuItem onSelect={() => onAsignarRoles(usuario)}>
								<ShieldCheck className='size-4' />
								Asignar roles
							</DropdownMenuItem>
						</PermissionGuard>
					)}

					{onRestablecerPassword && (
						<PermissionGuard
							allowedPermissions={['USUARIO_RESTABLECER_PASSWORD']}
						>
							<DropdownMenuItem onSelect={() => onRestablecerPassword(usuario)}>
								<KeyRound className='size-4' />
								Restablecer contraseña
							</DropdownMenuItem>
						</PermissionGuard>
					)}

					{onHabilitar && (
						<PermissionGuard allowedPermissions={['USUARIO_HABILITAR']}>
							<DropdownMenuItem
								onSelect={() => onHabilitar(usuario, !usuario.habilitado)}
							>
								{usuario.habilitado ? (
									<UserX className='size-4' />
								) : (
									<UserCheck className='size-4' />
								)}
								{usuario.habilitado ? 'Deshabilitar' : 'Habilitar'}
							</DropdownMenuItem>
						</PermissionGuard>
					)}

					{onForzarCambio && (
						<PermissionGuard
							allowedPermissions={['ADMINISTRAR_POLITICA_PASSWORD']}
						>
							<DropdownMenuItem
								onSelect={() =>
									onForzarCambio(usuario, !usuario.cambio_password_obligatorio)
								}
							>
								<KeyRound className='size-4' />
								{usuario.cambio_password_obligatorio
									? 'Quitar obligación de cambio'
									: 'Forzar cambio de contraseña'}
							</DropdownMenuItem>
						</PermissionGuard>
					)}

					{onEliminar && (
						<PermissionGuard allowedPermissions={['USUARIO_ELIMINAR']}>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								variant='destructive'
								onSelect={() => onEliminar(usuario)}
							>
								<Trash2 className='size-4' />
								Eliminar
							</DropdownMenuItem>
						</PermissionGuard>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
		</PermissionGuard>
	)
}
