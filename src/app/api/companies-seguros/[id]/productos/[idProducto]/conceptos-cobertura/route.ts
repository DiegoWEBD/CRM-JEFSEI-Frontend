import { axiosClient } from '@/infraestructura/axios/axios-client'
import { normalizarErrorServidor } from '@/utils/axios/normalizar-error-servidor'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

type Params = { params: Promise<{ id: string; idProducto: string }> }

export async function GET(_request: Request, { params }: Params) {
	try {
		const { id, idProducto } = await params
		const cookieStore = await cookies()

		const response = await axiosClient.get(
			`/companies-seguros/${id}/productos/${idProducto}/conceptos-cobertura`,
			{ headers: { Cookie: cookieStore.toString() } },
		)

		return NextResponse.json(response.data)
	} catch (error) {
		return normalizarErrorServidor(
			error,
			'Error obteniendo los conceptos de cobertura de la compañía',
		)
	}
}

export async function PUT(request: Request, { params }: Params) {
	try {
		const { id, idProducto } = await params
		const body = await request.json()
		const cookieStore = await cookies()

		const response = await axiosClient.put(
			`/companies-seguros/${id}/productos/${idProducto}/conceptos-cobertura`,
			body,
			{ headers: { Cookie: cookieStore.toString() } },
		)

		return NextResponse.json(response.data)
	} catch (error) {
		return normalizarErrorServidor(
			error,
			'Error actualizando los conceptos de cobertura de la compañía',
		)
	}
}
