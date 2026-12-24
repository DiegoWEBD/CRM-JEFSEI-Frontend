import { axiosClient } from '@/infraestructura/axios/axios-client'
import { normalizarErrorServidor } from '@/utils/axios/normalizar-error-servidor'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const { id } = await params
		const cookieStore = await cookies()
		const { searchParams } = new URL(request.url)

		const queryParams = new URLSearchParams()
		const pagina = searchParams.get('pagina')
		const tamanoPagina = searchParams.get('tamano_pagina')
		const textoBusqueda = searchParams.get('texto_busqueda')

		if (pagina) queryParams.set('pagina', pagina)
		if (tamanoPagina) queryParams.set('tamano_pagina', tamanoPagina)
		if (textoBusqueda) queryParams.set('texto_busqueda', textoBusqueda)

		const query = queryParams.toString()
		const url = `/prospectos/${id}/archivos${query ? `?${query}` : ''}`

		const response = await axiosClient.get(url, {
			headers: { Cookie: cookieStore.toString() },
		})

		return NextResponse.json(response.data)
	} catch (error) {
		return normalizarErrorServidor(error, 'Error obteniendo archivos')
	}
}

export async function POST(
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	try {
		const { id } = await params
		const cookieStore = await cookies()
		const formData = await request.formData()

		const response = await axiosClient.post(
			`/prospectos/${id}/archivos`,
			formData,
			{ headers: { Cookie: cookieStore.toString() } },
		)

		return NextResponse.json(response.data, { status: 201 })
	} catch (error) {
		return normalizarErrorServidor(error, 'Error subiendo archivo')
	}
}
