import { axiosClient } from '@/infraestructura/axios/axios-client'
import { normalizarErrorServidor } from '@/utils/axios/normalizar-error-servidor'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; cotizacionId: string }> },
) {
  try {
    const { id, cotizacionId } = await params
    const cookieStore = await cookies()

    const response = await axiosClient.get(
      `/solicitudes-cotizacion/${id}/cotizaciones/${cotizacionId}/archivo`,
      {
        headers: {
          Cookie: cookieStore.toString(),
        },
        responseType: 'arraybuffer',
      },
    )

    const contentType = String(response.headers['content-type'] || 'application/pdf')
    const contentDisposition = String(response.headers['content-disposition'] || '')
    const fileName = extractFileName(contentDisposition) || `cotizacion_${cotizacionId}.pdf`

    return new NextResponse(response.data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': contentDisposition || `inline; filename="${fileName}"`,
      },
    })
  } catch (error) {
    return normalizarErrorServidor(error, 'Error descargando PDF de cotización')
  }
}

function extractFileName(contentDisposition: string): string | null {
  const match = contentDisposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/)
  return match ? decodeURIComponent(match[1]) : null
}
