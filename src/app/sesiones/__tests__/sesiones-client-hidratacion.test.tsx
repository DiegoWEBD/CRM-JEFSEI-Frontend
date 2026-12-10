import { ObtenerSesionesResponse } from '@/aplicacion/sesiones/dtos/obtener-sesiones-response'
import Sesion from '@/dominio/sesion/sesion'
import {
	QueryClient,
	QueryClientProvider,
	dehydrate,
	hydrate,
} from '@tanstack/react-query'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({ default: { get: vi.fn() } }))

import {
	filtrosIniciales,
	queryKeySesiones,
	TAMANO_PAGINA,
} from '@/hooks/sesiones/query-key-sesiones'
import { payloadSesion } from '@/test/fixtures/sesion'
import { renderConSesion } from '@/test/helpers/render-con-sesion'
import SesionesClient from '../components/sesiones-client'

const axiosGetMock = vi.mocked(axios.get)

const SESION = new Sesion(
	'00000000-0000-0000-0000-000000000001',
	'11.111.111-1',
	'Ana Pérez',
	'192.168.1.1',
	'Mozilla/5.0',
	'Chrome',
	'2026-12-09T10:00:00Z',
	null,
	30,
	true,
	null,
	null,
)

const RESPUESTA: ObtenerSesionesResponse = {
	data: [SESION],
	total: 1,
	pagina: 1,
	tamano_pagina: TAMANO_PAGINA,
	total_paginas: 1,
}

const PLACEHOLDER_BUSQUEDA = 'Buscar por IP, RUT o nombre...'

/**
 * Llamadas al BFF de sesiones. El filtro de usuario (`FiltroUsuario`) consulta
 * `/api/usuarios` al montar (una sola vez, por diseño) y no forma parte del
 * bug de doble fetching del listado.
 */
function llamadasSesiones(): string[] {
	return axiosGetMock.mock.calls
		.map(call => String(call[0]))
		.filter(url => url.startsWith('/api/sesiones?'))
}

/**
 * Simula el round-trip del prefetch SSR del panel: el servidor guarda la
 * consulta inicial con `queryKeySesiones(filtrosIniciales())`, `dehydrate` la
 * serializa y el cliente la rehidrata antes de montar `SesionesClient`.
 */
async function renderPanel({ hidratado = true }: { hidratado?: boolean } = {}) {
	const servidor = new QueryClient()
	servidor.setQueryData(queryKeySesiones(filtrosIniciales()), RESPUESTA)

	const queryClient = new QueryClient()
	if (hidratado) hydrate(queryClient, dehydrate(servidor))

	return renderConSesion(
		payloadSesion(),
		<QueryClientProvider client={queryClient}>
			<SesionesClient />
		</QueryClientProvider>,
	)
}

beforeEach(() => {
	vi.clearAllMocks()
	axiosGetMock.mockResolvedValue({ data: RESPUESTA })
})

describe('SesionesClient — hidratación del prefetch SSR', () => {
	it('con la caché hidratada no dispara fetch del listado al montar', async () => {
		await renderPanel()

		// Los datos del prefetch se renderizan de inmediato…
		expect(screen.getAllByText('Ana Pérez').length).toBeGreaterThan(0)
		// …y se descarta cualquier refetch tardío del montaje.
		await new Promise(resolve => setTimeout(resolve, 50))
		expect(llamadasSesiones()).toHaveLength(0)
	})

	it('al cambiar de tab consulta el BFF una sola vez con el estado elegido', async () => {
		await renderPanel()

		// Ojo: los TabsTrigger de Radix no cambian de valor con fireEvent.click
		// en jsdom; hay que usar userEvent.
		const usuario = userEvent.setup()
		await usuario.click(screen.getByRole('tab', { name: 'Inactivas' }))

		await waitFor(() => expect(llamadasSesiones()).toHaveLength(1))
		const [url] = llamadasSesiones()
		expect(url).toContain('/api/sesiones?')
		expect(url).toContain('estado=inactivas')
		expect(url).toContain('pagina=1')
		expect(url).toContain(`tamano_pagina=${TAMANO_PAGINA}`)

		// No debe llegar un segundo fetch por el mismo tab.
		await new Promise(resolve => setTimeout(resolve, 400))
		expect(llamadasSesiones()).toHaveLength(1)
	})

	it('al buscar consulta el BFF una sola vez con texto_busqueda', async () => {
		await renderPanel()

		const usuario = userEvent.setup()
		await usuario.type(screen.getByPlaceholderText(PLACEHOLDER_BUSQUEDA), 'ana')

		await waitFor(() => expect(llamadasSesiones()).toHaveLength(1))
		const [url] = llamadasSesiones()
		expect(url).toContain('texto_busqueda=ana')
		expect(url).toContain('estado=activas')
		expect(url).toContain('pagina=1')
		expect(url).toContain(`tamano_pagina=${TAMANO_PAGINA}`)

		// El debounce ya pasó: no debe llegar un segundo fetch por la misma búsqueda.
		await new Promise(resolve => setTimeout(resolve, 400))
		expect(llamadasSesiones()).toHaveLength(1)
	})

	it('sin prefetch SSR consulta el BFF al montar', async () => {
		await renderPanel({ hidratado: false })

		await waitFor(() => expect(llamadasSesiones()).toHaveLength(1))
		const [url] = llamadasSesiones()
		expect(url).toContain('/api/sesiones?')
		expect(url).toContain('estado=activas')
		expect(url).not.toContain('texto_busqueda')
		expect(url).not.toContain('rut_usuario')
		expect(url).toContain('pagina=1')
		expect(url).toContain(`tamano_pagina=${TAMANO_PAGINA}`)
	})
})
