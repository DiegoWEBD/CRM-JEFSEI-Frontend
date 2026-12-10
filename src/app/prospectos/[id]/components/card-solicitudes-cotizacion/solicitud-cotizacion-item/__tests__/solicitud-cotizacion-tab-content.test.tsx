import SolicitudCotizacion from '@/dominio/solicitud-cotizacion/solicitud-cotizacion'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import axios from 'axios'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/hooks/auth/use-user-session', () => ({
	useUserSession: () => ({ usuario: null }),
}))

import SolicitudCotizacionTabContent, {
	TabId,
} from '../solicitud-cotizacion-tab-content'

const axiosGetMock = vi.mocked(axios.get)

function crearSolicitud(estudioDisponible = false) {
	const solicitud = new SolicitudCotizacion(
		5,
		'Condominio Los Alerces',
		true,
		'Ana Pérez',
		'unidades',
		'Unidades',
		'normal',
		'2026-12-01T10:00:00',
		1,
	)
	solicitud.estudio_disponible = estudioDisponible
	return solicitud
}

const PROPS = {
	solicitud: crearSolicitud(),
	idProspecto: 1,
	idProcesoComercial: 2,
	nombreCliente: 'Cliente',
	lineaNegocioNombre: 'Unidades',
}

function renderTab(tab: TabId, queryClient = new QueryClient()) {
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	)
	return render(<SolicitudCotizacionTabContent {...PROPS} tab={tab} />, {
		wrapper,
	})
}

const llamadasCotizaciones = () =>
	axiosGetMock.mock.calls.filter(([url]) =>
		String(url).includes('/api/solicitudes-cotizacion/5/cotizaciones'),
	)

const llamadasEstudios = () =>
	axiosGetMock.mock.calls.filter(([url]) =>
		String(url).includes('/api/solicitudes-cotizacion/5/estudios-comerciales'),
	)

beforeEach(() => {
	axiosGetMock.mockResolvedValue({ data: [] })
})

describe('SolicitudCotizacionTabContent — fetch on-demand por tab', () => {
	it('en el tab "solicitud" (por defecto) no dispara requests', async () => {
		renderTab('solicitud')

		await screen.findByText('Información general')
		expect(axiosGetMock).not.toHaveBeenCalled()
	})

	it('en el tab "cotizaciones" consulta solo cotizaciones', async () => {
		renderTab('cotizaciones')

		await waitFor(() => expect(llamadasCotizaciones()).toHaveLength(1))
		expect(llamadasEstudios()).toHaveLength(0)
	})

	it('en el tab "estudio" consulta cotizaciones y estudios', async () => {
		renderTab('estudio')

		await waitFor(() => {
			expect(llamadasCotizaciones()).toHaveLength(1)
			expect(llamadasEstudios()).toHaveLength(1)
		})
	})

	it('cambiar de tab dispara el fetch recién al abrir el tab que lo necesita', async () => {
		const { rerender } = renderTab('solicitud')
		await screen.findByText('Información general')
		expect(axiosGetMock).not.toHaveBeenCalled()

		rerender(<SolicitudCotizacionTabContent {...PROPS} tab='cotizaciones' />)

		await waitFor(() => expect(llamadasCotizaciones()).toHaveLength(1))
	})

	it('al volver a un tab ya visitado la caché evita el refetch', async () => {
		const { rerender } = renderTab('cotizaciones')
		await waitFor(() => expect(llamadasCotizaciones()).toHaveLength(1))

		rerender(<SolicitudCotizacionTabContent {...PROPS} tab='solicitud' />)
		await screen.findByText('Información general')

		rerender(<SolicitudCotizacionTabContent {...PROPS} tab='cotizaciones' />)
		await waitFor(() => expect(llamadasCotizaciones()).toHaveLength(1))
	})

	it('el tab "solicitud" muestra el badge de estudio desde los datos de la lista', async () => {
		const queryClient = new QueryClient()
		const wrapper = ({ children }: { children: ReactNode }) => (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		)
		render(
			<SolicitudCotizacionTabContent
				{...PROPS}
				solicitud={crearSolicitud(true)}
				tab='solicitud'
			/>,
			{ wrapper },
		)

		await screen.findByText('Estudio disponible')
		expect(axiosGetMock).not.toHaveBeenCalled()
	})
})
