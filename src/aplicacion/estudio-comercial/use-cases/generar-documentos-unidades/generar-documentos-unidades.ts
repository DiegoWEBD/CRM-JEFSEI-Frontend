import axios from 'axios'
import { GenerarDocumentosUnidadesRequest } from './dto/generar-documentos-unidades-request'

export type GenerarDocumentosUnidadesResultado = {
	blob: Blob
	nombreArchivo: string
}

const NOMBRE_FALLBACK = (idSolicitud: number) =>
	`documentos_unidades_solicitud_${idSolicitud}.zip`

function nombreArchivoDesdeContentDisposition(
	contentDisposition: string | undefined,
	fallback: string,
): string {
	if (!contentDisposition) return fallback

	const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i)
	if (utf8Match?.[1]) {
		try {
			return decodeURIComponent(utf8Match[1])
		} catch {
			return utf8Match[1]
		}
	}

	const simpleMatch = contentDisposition.match(/filename="?([^";]+)"?/i)
	return simpleMatch?.[1] ?? fallback
}

export const generarDocumentosUnidades = async (
	request: GenerarDocumentosUnidadesRequest,
): Promise<GenerarDocumentosUnidadesResultado> => {
	const response = await axios.post(
		'/api/estudio-comercial/unidades/documentos',
		request,
		{ responseType: 'blob' },
	)

	const contentDisposition = response.headers['content-disposition'] as
		| string
		| undefined

	return {
		blob: response.data as Blob,
		nombreArchivo: nombreArchivoDesdeContentDisposition(
			contentDisposition,
			NOMBRE_FALLBACK(request.id_solicitud),
		),
	}
}
