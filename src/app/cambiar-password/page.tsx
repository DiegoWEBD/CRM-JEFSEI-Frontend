import { redirect } from 'next/navigation'
import { obtenerSesionCompleta } from '@/lib/auth'
import { destinoSinCambioPendiente } from '@/lib/rutas'
import CambiarPasswordClient from './cambiar-password-client'

type CambiarPasswordPageProps = {
	searchParams: Promise<{ next?: string | string[] }>
}

/**
 * Pantalla dedicada al cambio de contraseña obligatorio (flag forzada por un
 * administrador o contraseña vencida por la política).
 *
 * No carga datos de la aplicación: mientras el cambio está pendiente el
 * backend bloquea todas las acciones, así que aquí solo se muestra el
 * formulario. El layout redirige a esta página cuando hay cambio pendiente.
 * Sin cambio pendiente la pantalla no corresponde: se redirige a `?next=`
 * (si es seguro) o a /perfil.
 */
export default async function CambiarPasswordPage({
	searchParams,
}: CambiarPasswordPageProps) {
	// Defensa en profundidad: el proxy ya redirige a /login sin sesión.
	// Se usa la sesión completa porque el flag del JWT puede estar desfasado
	// (p. ej. la contraseña se venció después de emitir el token).
	const session = await obtenerSesionCompleta()
	if (!session) redirect('/login')

	const { next } = await searchParams
	const nextNormalizado = Array.isArray(next) ? next[0] : next

	// La pantalla es exclusiva del cambio obligatorio.
	if (!session.requiere_cambio_password) {
		redirect(destinoSinCambioPendiente(nextNormalizado))
	}

	return <CambiarPasswordClient rut={session.rut} next={nextNormalizado} />
}
