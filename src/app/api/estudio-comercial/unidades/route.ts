import { ArmarEstudioUnidadesRequest } from '@/aplicacion/estudio-comercial/use-cases/armar-estudio-unidades/dto/armar-estudio-unidades-request'
import { axiosClient } from '@/infraestructura/axios/axios-client'
import { normalizarErrorServidor } from '@/utils/axios/normalizar-error-servidor'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body: ArmarEstudioUnidadesRequest = await request.json()
    const cookieStore = await cookies()

    const response = await axiosClient.post('/estudio-comercial/unidades', body, {
      headers: {
        Cookie: cookieStore.toString(),
      },
    })

    return NextResponse.json(response.data, { status: 201 })
  } catch (error) {
    return normalizarErrorServidor(error, 'Error armando el estudio de unidades')
  }
}
