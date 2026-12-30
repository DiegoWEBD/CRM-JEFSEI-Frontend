import { GenerarDocumentosUnidadesRequest } from '@/aplicacion/estudio-comercial/use-cases/generar-documentos-unidades/dto/generar-documentos-unidades-request'
import { axiosClient } from '@/infraestructura/axios/axios-client'
import { normalizarErrorServidor } from '@/utils/axios/normalizar-error-servidor'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
	try {
		const body: GenerarDocumentosUnidadesRequest = await request.json()
		const cookieStore = await cookies()

		const response = await axiosClient.post(
			'/estudio-comercial/unidades/documentos',
			body,
			{
				headers: {
					Cookie: cookieStore.toString(),
				},
				responseType: 'arraybuffer',
			},
		)

		const contentDisposition =
			(response.headers['content-disposition'] as string | undefined) ??
			`attachment; filename="documentos_unidades_solicitud_${body.id_solicitud}.zip"`

		return new NextResponse(response.data, {
			headers: {
				'Content-Type': 'application/zip',
				'Content-Disposition': contentDisposition,
			},
		})
	} catch (error) {
		return normalizarErrorServidor(error, 'Error generando los documentos de unidades')
	}
}
