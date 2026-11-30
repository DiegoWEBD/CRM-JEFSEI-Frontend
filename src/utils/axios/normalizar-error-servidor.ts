import axios from 'axios'
import { NextResponse } from 'next/server'

export const normalizarErrorServidor = (
	error: unknown,
	mensaje: string,
): NextResponse => {
	if (axios.isAxiosError(error)) {
		// `codigo` (p. ej. CAMBIO_PASSWORD_REQUERIDO) se reenvía tal cual para
		// que el cliente pueda distinguir este tipo de respuestas 403.
		const codigo = error.response?.data?.codigo

		return NextResponse.json(
			{
				error:
					error.response?.data?.message ||
					error.response?.data?.error ||
					error.response?.data?.detail ||
					error.message,
				...(codigo ? { codigo } : {}),
			},
			{
				status: error.response?.status ?? 500,
			},
		)
	}

	return NextResponse.json({ error: mensaje }, { status: 500 })
}
