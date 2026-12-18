import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mutateAsyncMock, fetchUfMock } = vi.hoisted(() => ({
	mutateAsyncMock: vi.fn(),
	fetchUfMock: vi.fn(),
}))

vi.mock('@/hooks/cotizaciones/use-cotizaciones', () => ({
	useCotizaciones: () => ({
		data: [
			{
				id: 10,
				id_company: 1,
				monto_total_asegurado: 2500,
				company: 'Company Uno',
				fecha_emision: '2026-11-10T10:00:00',
				fecha_vencimiento: '2026-12-01T00:00:00',
				estado: 'VIGENTE',
				opciones: [],
			},
		],
	}),
}))

vi.mock('@/hooks/estudio-comercial/use-armar-estudio-unidades', () => ({
	useArmarEstudioUnidades: () => ({
		mutateAsync: mutateAsyncMock,
		isPending: false,
	}),
}))

vi.mock('@/hooks/uf/use-uf-value', () => ({
	useUfValue: () => ({
		cargando: false,
		refrescar: fetchUfMock,
	}),
}))

import type { PanelEstudioFila } from '@/aplicacion/cotizaciones-estudios/dto/panel-estudio-fila'
import DialogGenerarEstudioUnidades from '../dialog-generar-estudio-unidades'

function fila(): PanelEstudioFila {
	return {
		id: 1,
		id_prospecto: 101,
		id_proceso_comercial: 201,
		cliente: 'Condominio Doña Javiera',
		linea_seguro: 'Unidades',
		ejecutivo_comercial: 'Ana Pérez',
		prioridad: 'alta',
		cantidad_cotizaciones: 1,
		fecha: '2026-11-10T10:00:00',
		vencimiento_mas_proximo: null,
		estado: null,
		tiene_estudio: false,
		id_estudio: null,
		cotizaciones: [],
		tipo: 'unidades',
	}
}

function renderDialog() {
	const onOpenChange = vi.fn()
	render(
		<DialogGenerarEstudioUnidades
			fila={fila()}
			open
			onOpenChange={onOpenChange}
		/>,
	)
	return onOpenChange
}

describe('DialogGenerarEstudioUnidades', () => {
	beforeEach(() => {
		mutateAsyncMock.mockReset()
		mutateAsyncMock.mockResolvedValue({
			archivo_base64: '',
			nombre_archivo: 'estudio_unidades_201.pptx',
		})
		fetchUfMock.mockReset()
		fetchUfMock.mockResolvedValue(39000)
	})

	it('muestra solo cuotas y valor UF en la configuración', () => {
		renderDialog()

		expect(screen.getByText('Cant. cuotas')).toBeInTheDocument()
		expect(screen.getByText('Valor UF (CLP)')).toBeInTheDocument()

		expect(screen.queryByText('Infraseguro ej. 1 (opcional)')).toBeNull()
		expect(screen.queryByText('Infraseguro ej. 2 (opcional)')).toBeNull()
		expect(screen.queryByText('Monto asegurado actual (UF)')).toBeNull()
		expect(screen.queryByText('Usar monto sugerido')).toBeNull()
		expect(screen.queryByText('Secciones')).toBeNull()
		expect(screen.queryByText('Corredora')).toBeNull()
	})

	it('no menciona la corredora en ningún lado', () => {
		renderDialog()

		expect(screen.queryByText(/corredora/i)).toBeNull()
	})

	it('pide seleccionar al menos una cotización', () => {
		renderDialog()

		expect(
			screen.getByText('Seleccione una o más cotizaciones para incluir en el estudio.'),
		).toBeInTheDocument()
		expect(
			screen.getByRole('button', { name: 'Guardar estudio' }),
		).toBeDisabled()
	})

	it('al abrir obtiene la UF automáticamente y llena el campo si está vacío', async () => {
		renderDialog()

		await waitFor(() => {
			expect(fetchUfMock).toHaveBeenCalledTimes(1)
		})
		expect(screen.getByPlaceholderText('Ej: 39.000')).toHaveValue(39000)
	})

	it('no consulta la UF cuando el diálogo está cerrado', () => {
		render(
			<DialogGenerarEstudioUnidades
				fila={fila()}
				open={false}
				onOpenChange={vi.fn()}
			/>,
		)
		expect(fetchUfMock).not.toHaveBeenCalled()
	})

	it('llama al endpoint de unidades con el body correcto', async () => {
		const user = userEvent.setup()
		renderDialog()

		// La UF se obtiene automáticamente al abrir.
		await waitFor(() => {
			expect(screen.getByPlaceholderText('Ej: 39.000')).toHaveValue(39000)
		})

		await user.click(screen.getByText('Company Uno'))
		await user.click(screen.getByRole('button', { name: 'Guardar estudio' }))

		await waitFor(() => {
			expect(mutateAsyncMock).toHaveBeenCalledWith({
				id_proceso_comercial: 201,
				ids_cotizacion: [10],
				cantidad_cuotas: 12,
				valor_uf: 39000,
				tipo_seguro: 'colectiva',
			})
		})
	})

	it('refresca el valor de la UF desde el botón', async () => {
		const user = userEvent.setup()
		renderDialog()

		await waitFor(() => {
			expect(fetchUfMock).toHaveBeenCalledTimes(1)
		})

		const botones = screen.getAllByRole('button')
		await user.click(botones[0])

		await waitFor(() => {
			expect(fetchUfMock).toHaveBeenCalledTimes(2)
		})
	})
})
