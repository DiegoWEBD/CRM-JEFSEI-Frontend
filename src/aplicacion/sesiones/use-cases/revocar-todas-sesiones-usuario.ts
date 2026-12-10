import { axiosClient } from '@/infraestructura/axios/axios-client'
import { cookies } from 'next/headers'

export const revocarTodasSesionesUsuario = async (
	rutUsuario: string,
	contrasenaReautenticacion: string,
): Promise<void> => {
	const cookieStore = await cookies()

	await axiosClient.patch(
		`/sesiones/usuario/${rutUsuario}/revocar-todas`,
		// L-10: revocar sesiones ajenas exige reautenticarse con la contraseña.
		{ contrasena_reautenticacion: contrasenaReautenticacion },
		{ headers: { Cookie: cookieStore.toString() } },
	)
}