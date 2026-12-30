import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { generarMutateAsyncMock, fetchUfMock } = vi.hoisted(() => ({
	generarMutateAsyncMock: vi.fn(),
	fetchUfMock: vi.fn(),
}))

vi.mock('@/hooks/estudio-comercial/use-generar-documentos-unidades', () => ({
	useGenerarDocumentosUnidades: () => ({
		mutateAsync: generarMutateAsyncMock,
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
		generarMutateAsyncMock.mockReset()
		generarMutateAsyncMock.mockResolvedValue({
			blob: new Blob(['zip']),
			nombreArchivo: 'Documentos Unidades Comunidad Doña Javiera - Seguro Colectivo.zip',
		})
		fetchUfMock.mockReset()
		fetchUfMock.mockResolvedValue(39000)

		global.URL.createObjectURL = vi.fn(() => 'blob:test')
		global.URL.revokeObjectURL = vi.fn()
		vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
	})

	it('muestra la configuración compartida y un solo botón de acción', () => {
		renderDialog()

		expect(screen.getByText('Cant. cuotas')).toBeInTheDocument()
		expect(screen.getByText('Valor UF (CLP)')).toBeInTheDocument()
		expect(screen.getByText('Tipo de seguro')).toBeInTheDocument()
		expect(screen.getByText('Usar monto sugerido')).toBeInTheDocument()
		expect(screen.getByText('Usar monto personalizado')).toBeInTheDocument()
		expect(screen.getByRole('button', { name: 'Generar documentos' })).toBeInTheDocument()
		expect(screen.queryByRole('button', { name: 'Generar estudio' })).not.toBeInTheDocument()
		expect(screen.queryByRole('button', { name: 'Generar desglose' })).not.toBeInTheDocument()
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

	it('llama al endpoint combinado con el body correcto y cierra al éxito', async () => {
		const user = userEvent.setup()
		const { onOpenChange } = renderDialog()

		await waitFor(() => {
			expect(screen.getByPlaceholderText('Ej: 39.000')).toHaveValue(39000)
		})

		await user.click(screen.getByText('Company Uno'))
		await user.click(screen.getByRole('button', { name: 'Generar documentos' }))

		await waitFor(() => {
			expect(generarMutateAsyncMock).toHaveBeenCalledWith({
				id_proceso_comercial: 201,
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

		await waitFor(() => {
			expect(onOpenChange).toHaveBeenCalledWith(false)
		})
	})

	it('deshabilita "Generar documentos" sin monto configurado', async () => {
		const user = userEvent.setup()
		renderDialog()

		await waitFor(() => {
			expect(screen.getByPlaceholderText('Ej: 39.000')).toHaveValue(39000)
		})

		await user.click(screen.getByText('Company Uno'))
		// desmarcar "Usar monto sugerido" y sin montos de ejemplo => no válido
		await user.click(screen.getByLabelText('Usar monto sugerido'))

		expect(screen.getByRole('button', { name: 'Generar documentos' })).toBeDisabled()
	})

	it('deshabilita la acción cuando no hay cotización seleccionada', async () => {
		renderDialog()

		await waitFor(() => {
			expect(screen.getByPlaceholderText('Ej: 39.000')).toHaveValue(39000)
		})

		expect(screen.getByRole('button', { name: 'Generar documentos' })).toBeDisabled()
	})
})
