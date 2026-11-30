import { obtenerSesionCompleta } from '@/lib/auth'
import { normalizarErrorServidor } from '@/utils/axios/normalizar-error-servidor'
import { NextResponse } from 'next/server'

/**
 * Sesión completa del usuario autenticado (identidad/exp del JWT + roles y
 * permisos frescos desde GET /auth/me). Los permisos no viajan en el JWT,
 * así que esta es la fuente que usan los guards del cliente.
 */
export async function GET() {
	try {
		const sesion = await obtenerSesionCompleta()

		if (!sesion)
			return NextResponse.json(
				{ error: 'Usuario no autenticado' },
				{ status: 401 },
			)

		return NextResponse.json(sesion)
	} catch (error) {
		return normalizarErrorServidor(error, 'Error obteniendo sesión')
	}
}
