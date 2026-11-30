import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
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
 */
export default async function CambiarPasswordPage({
	searchParams,
}: CambiarPasswordPageProps) {
	// Defensa en profundidad: el proxy ya redirige a /login sin sesión.
	const session = await getSession()
	if (!session) redirect('/login')

	const { next } = await searchParams

	return (
		<CambiarPasswordClient
			rut={session.rut}
			next={Array.isArray(next) ? next[0] : next}
		/>
	)
}
