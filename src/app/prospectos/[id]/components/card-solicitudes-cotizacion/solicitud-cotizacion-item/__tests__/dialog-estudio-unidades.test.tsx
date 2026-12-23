import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { armarMutateAsyncMock, desgloseMutateAsyncMock, fetchUfMock } = vi.hoisted(() => ({
	armarMutateAsyncMock: vi.fn(),
	desgloseMutateAsyncMock: vi.fn(),
	fetchUfMock: vi.fn(),
}))

vi.mock('@/hooks/estudio-comercial/use-armar-estudio-unidades', () => ({
	useArmarEstudioUnidades: () => ({
		mutateAsync: armarMutateAsyncMock,
		isPending: false,
		isError: false,
		reset: vi.fn(),
	}),
}))

vi.mock('@/hooks/estudio-comercial/use-generar-desglose-unidades', () => ({
	useGenerarDesgloseUnidades: () => ({
		mutateAsync: desgloseMutateAsyncMock,
		isPending: false,
		isError: false,
		reset: vi.fn(),
	}),
}))

vi.mock('@/hooks/uf/use-uf-value', () => ({
	useUfValue: () => ({
		cargando: false,
		refrescar: fetchUfMock,
	}),
}))

import type Cotizacion from '@/dominio/cotizacion/cotizacion'
import DialogEstudioUnidades from '../dialog-estudio-unidades'

function cotizaciones(): Cotizacion[] {
	return [
		{
			id: 10,
			id_company: 1,
			monto_total_asegurado: 2500,
			company: 'Company Uno',
			fecha_emision: '2026-11-10T10:00:00',
			fecha_vencimiento: '2026-12-01T00:00:00',
			estado: 'VIGENTE',
			opciones: [],
		} as unknown as Cotizacion,
	]
}

function renderDialog(overrides?: Partial<Parameters<typeof DialogEstudioUnidades>[0]>) {
	const onOpenChange = vi.fn()
	render(
		<DialogEstudioUnidades
			open
			onOpenChange={onOpenChange}
			idSolicitud={55}
			idProcesoComercial={201}
			cotizaciones={cotizaciones()}
			nombreCliente='Condominio Doña Javiera'
			lineaNegocioNombre='Unidades'
			nombreEjecutivo='Ana Pérez'
			{...overrides}
		/>,
	)
	return { onOpenChange }
}

describe('DialogEstudioUnidades', () => {
	beforeEach(() => {
		armarMutateAsyncMock.mockReset()
		armarMutateAsyncMock.mockResolvedValue({
			archivo_base64: '',
			nombre_archivo: 'estudio_unidades_201.pptx',
		})
		desgloseMutateAsyncMock.mockReset()
		desgloseMutateAsyncMock.mockResolvedValue(new Blob(['xlsx']))
		fetchUfMock.mockReset()
		fetchUfMock.mockResolvedValue(39000)

		global.URL.createObjectURL = vi.fn(() => 'blob:test')
		global.URL.revokeObjectURL = vi.fn()
		vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
	})

	it('muestra la configuración compartida y ambos botones de acción', () => {
		renderDialog()

		expect(screen.getByText('Cant. cuotas')).toBeInTheDocument()
		expect(screen.getByText('Valor UF (CLP)')).toBeInTheDocument()
		expect(screen.getByText('Tipo de seguro')).toBeInTheDocument()
		expect(screen.getByText('Usar monto sugerido')).toBeInTheDocument()
		expect(screen.getByText('Usar monto personalizado')).toBeInTheDocument()
		expect(screen.getByRole('button', { name: 'Generar estudio' })).toBeInTheDocument()
		expect(screen.getByRole('button', { name: 'Generar desglose' })).toBeInTheDocument()
	})

	it('al abrir obtiene la UF automáticamente y llena el campo si está vacío', async () => {
		renderDialog()

		await waitFor(() => {
			expect(fetchUfMock).toHaveBeenCalledTimes(1)
		})
		expect(screen.getByPlaceholderText('Ej: 39.000')).toHaveValue(39000)
	})

	it('no consulta la UF cuando el diálogo está cerrado', () => {
		renderDialog({ open: false })
		expect(fetchUfMock).not.toHaveBeenCalled()
	})

	it('llama al endpoint de estudio con el body correcto (sin montos)', async () => {
		const user = userEvent.setup()
		renderDialog()

		await waitFor(() => {
			expect(screen.getByPlaceholderText('Ej: 39.000')).toHaveValue(39000)
		})

		await user.click(screen.getByText('Company Uno'))
		await user.click(screen.getByRole('button', { name: 'Generar estudio' }))

		await waitFor(() => {
			expect(armarMutateAsyncMock).toHaveBeenCalledWith({
				id_proceso_comercial: 201,
				ids_cotizacion: [10],
				cantidad_cuotas: 11,
				valor_uf: 39000,
				tipo_seguro: 'colectiva',
				usar_monto_sugerido: true,
				usar_monto_personalizado: false,
				montos_ejemplo: [],
			})
		})
		expect(desgloseMutateAsyncMock).not.toHaveBeenCalled()
	})

	it('llama al endpoint de desglose con el body correcto (con montos)', async () => {
		const user = userEvent.setup()
		renderDialog()

		await waitFor(() => {
			expect(screen.getByPlaceholderText('Ej: 39.000')).toHaveValue(39000)
		})

		await user.click(screen.getByText('Company Uno'))
		await user.click(screen.getByRole('button', { name: 'Generar desglose' }))

		await waitFor(() => {
			expect(desgloseMutateAsyncMock).toHaveBeenCalledWith({
				id_solicitud: 55,
				ids_cotizacion: [10],
				cantidad_cuotas: 11,
				valor_uf: 39000,
				tipo_seguro: 'colectiva',
				usar_monto_sugerido: true,
				usar_monto_personalizado: false,
				montos_ejemplo: [],
			})
		})
		expect(armarMutateAsyncMock).not.toHaveBeenCalled()
	})

	it('deshabilita "Generar desglose" y "Generar estudio" sin monto configurado', async () => {
		const user = userEvent.setup()
		renderDialog()

		await waitFor(() => {
			expect(screen.getByPlaceholderText('Ej: 39.000')).toHaveValue(39000)
		})

		await user.click(screen.getByText('Company Uno'))
		// desmarcar "Usar monto sugerido" y sin montos de ejemplo => desglose no válido
		await user.click(screen.getByLabelText('Usar monto sugerido'))

		expect(screen.getByRole('button', { name: 'Generar desglose' })).toBeDisabled()
		expect(screen.getByRole('button', { name: 'Generar estudio' })).toBeDisabled()
	})

	it('deshabilita ambas acciones cuando no hay cotización seleccionada', async () => {
		renderDialog()

		await waitFor(() => {
			expect(screen.getByPlaceholderText('Ej: 39.000')).toHaveValue(39000)
		})

		expect(screen.getByRole('button', { name: 'Generar estudio' })).toBeDisabled()
		expect(screen.getByRole('button', { name: 'Generar desglose' })).toBeDisabled()
	})
})
