import { ObtenerUsuariosResponse } from '@/aplicacion/usuarios/dtos/obtener-usuarios-response'
import Usuario from '@/dominio/usuario/usuario'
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
vi.mock('@/hooks/roles/use-obtener-roles', () => ({
	useObtenerRoles: vi.fn(),
}))
vi.mock('@/hooks/sucursales/use-sucursales', () => ({
	useSucursales: vi.fn(),
}))

import { useObtenerRoles } from '@/hooks/roles/use-obtener-roles'
import { useSucursales } from '@/hooks/sucursales/use-sucursales'
import {
	filtrosIniciales,
	queryKeyUsuarios,
	TAMANO_PAGINA,
} from '@/hooks/usuarios/query-key-usuarios'
import { payloadSesion } from '@/test/fixtures/sesion'
import { renderConSesion } from '@/test/helpers/render-con-sesion'
import PersonalClient from '../components/personal-client'

const axiosGetMock = vi.mocked(axios.get)
const useObtenerRolesMock = vi.mocked(useObtenerRoles)
const useSucursalesMock = vi.mocked(useSucursales)

const USUARIO = new Usuario(
	'11.111.111-1',
	'Ana Pérez',
	'ana@test.com',
	'+56912345678',
	'Sucursal Principal',
	[{ codigo: 'EJECUTIVO_COMERCIAL', nombre: 'Ejecutivo Comercial' }] as never,
)

const RESPUESTA: ObtenerUsuariosResponse = {
	data: [USUARIO],
	total: 1,
	pagina: 1,
	tamano_pagina: TAMANO_PAGINA,
	total_paginas: 1,
}

const PLACEHOLDER_BUSQUEDA =
	'Buscar por nombre, rut, correo, teléfono, sucursal o rol...'

/**
 * Simula el round-trip del prefetch SSR del panel: el servidor guarda la
 * consulta inicial con `queryKeyUsuarios(filtrosIniciales())`, `dehydrate` la
 * serializa y el cliente la rehidrata antes de montar `PersonalClient`.
 */
async function renderPanel({ hidratado = true }: { hidratado?: boolean } = {}) {
	const servidor = new QueryClient()
	servidor.setQueryData(queryKeyUsuarios(filtrosIniciales()), RESPUESTA)

	const queryClient = new QueryClient()
	if (hidratado) hydrate(queryClient, dehydrate(servidor))

	return renderConSesion(
		payloadSesion({ codigo_permisos: ['USUARIO_CREAR', 'USUARIO_EDITAR_DATOS'] }),
		<QueryClientProvider client={queryClient}>
			<PersonalClient />
		</QueryClientProvider>,
	)
}

beforeEach(() => {
	vi.clearAllMocks()
	axiosGetMock.mockResolvedValue({ data: RESPUESTA })
	useObtenerRolesMock.mockReturnValue({ data: [] } as never)
	useSucursalesMock.mockReturnValue({ data: [] } as never)
})

describe('PersonalClient — hidratación del prefetch SSR', () => {
	it('con la caché hidratada no dispara fetch al montar', async () => {
		await renderPanel()

		// Los datos del prefetch se renderizan de inmediato…
		expect(screen.getAllByText('Ana Pérez').length).toBeGreaterThan(0)
		// …y se descarta cualquier refetch tardío del montaje.
		await new Promise(resolve => setTimeout(resolve, 50))
		expect(axiosGetMock).not.toHaveBeenCalled()
	})

	it('al buscar consulta el BFF una sola vez con texto_busqueda', async () => {
		await renderPanel()

		const usuario = userEvent.setup()
		await usuario.type(
			screen.getByPlaceholderText(PLACEHOLDER_BUSQUEDA),
			'ana',
		)

		await waitFor(() => expect(axiosGetMock).toHaveBeenCalledTimes(1))
		const url = String(axiosGetMock.mock.calls[0][0])
		expect(url).toContain('/api/usuarios?')
		expect(url).toContain('texto_busqueda=ana')
		expect(url).toContain('pagina=1')
		expect(url).toContain(`tamano_pagina=${TAMANO_PAGINA}`)

		// El debounce ya pasó: no debe llegar un segundo fetch por la misma búsqueda.
		await new Promise(resolve => setTimeout(resolve, 400))
		expect(axiosGetMock).toHaveBeenCalledTimes(1)
	})

	it('sin prefetch SSR consulta el BFF al montar', async () => {
		await renderPanel({ hidratado: false })

		await waitFor(() => expect(axiosGetMock).toHaveBeenCalledTimes(1))
		const url = String(axiosGetMock.mock.calls[0][0])
		expect(url).toContain('/api/usuarios?')
		expect(url).not.toContain('texto_busqueda')
		expect(url).toContain('pagina=1')
		expect(url).toContain(`tamano_pagina=${TAMANO_PAGINA}`)
	})
})
