import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/hooks/usuarios/use-actualizar-usuario', () => ({
	useActualizarUsuario: vi.fn(),
}))
vi.mock('@/hooks/sucursales/use-sucursales', () => ({
	useSucursales: vi.fn(),
}))

import { DialogEditarUsuario } from '@/app/personal/components/personal-client'
import Usuario from '@/dominio/usuario/usuario'
import { useSucursales } from '@/hooks/sucursales/use-sucursales'
import { useActualizarUsuario } from '@/hooks/usuarios/use-actualizar-usuario'
import { payloadSesion } from '@/test/fixtures/sesion'
import { renderConSesion } from '@/test/helpers/render-con-sesion'

const useActualizarUsuarioMock = vi.mocked(useActualizarUsuario)
const useSucursalesMock = vi.mocked(useSucursales)

function usuarioFixture(): Usuario {
	return new Usuario(
		'11.111.111-1',
		'Ana Pérez',
		'ana@test.com',
		'+56912345678',
		'Sucursal Principal',
		[{ codigo: 'EJECUTIVO_COMERCIAL', nombre: 'Ejecutivo Comercial' }] as never,
		10,
		0.05,
		'2026-01-01',
	)
}

let mutate: ReturnType<typeof vi.fn>
let onOpenChange: ReturnType<typeof vi.fn<(open: boolean) => void>>

async function renderDialogo({
	soloLectura = false,
	permisos = ['USUARIO_EDITAR_DATOS'],
}: { soloLectura?: boolean; permisos?: string[] } = {}) {
	return renderConSesion(
		payloadSesion({ codigo_permisos: permisos }),
		<DialogEditarUsuario
			usuario={usuarioFixture()}
			soloLectura={soloLectura}
			onOpenChange={onOpenChange}
		/>,
	)
}

beforeEach(() => {
	vi.clearAllMocks()
	mutate = vi.fn()
	onOpenChange = vi.fn<(open: boolean) => void>()
	useActualizarUsuarioMock.mockReturnValue({ mutate, isPending: false } as never)
	useSucursalesMock.mockReturnValue({
		data: [{ id: 1, nombre: 'Sucursal Principal' }],
	} as never)
})

describe('DialogEditarUsuario — datos básicos', () => {
	it('no muestra contraseña, roles ni el checkbox de habilitado', async () => {
		await renderDialogo()

		expect(screen.getByText('Editar usuario')).toBeInTheDocument()
		expect(document.querySelector('input[name="password"]')).toBeNull()
		expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
		expect(screen.queryByText('Habilitado')).toBeNull()
	})

	it('envía solo datos básicos, sin password/roles/habilitado', async () => {
		await renderDialogo()

		const nombre = document.querySelector('input[name="nombre"]')!
		fireEvent.change(nombre, { target: { value: 'Ana Editada' } })
		fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

		await waitFor(() => expect(mutate).toHaveBeenCalled())
		const payload = mutate.mock.calls[0][0]
		expect(payload.nombre).toBe('Ana Editada')
		expect(payload).not.toHaveProperty('password')
		expect(payload).not.toHaveProperty('codigo_roles')
		expect(payload).not.toHaveProperty('habilitado')
	})

	it('en solo lectura se muestra como detalle y no permite guardar', async () => {
		await renderDialogo({ soloLectura: true })

		expect(screen.getByText('Detalle del usuario')).toBeInTheDocument()
		expect(
			screen.getByRole('button', { name: 'Cerrar' }),
		).toBeInTheDocument()
		expect(
			screen.queryByRole('button', { name: 'Guardar cambios' }),
		).toBeNull()
	})

	it('sin permiso de edición queda en solo lectura', async () => {
		await renderDialogo({ permisos: [] })

		expect(screen.getByText('Detalle del usuario')).toBeInTheDocument()
		expect(
			screen.queryByRole('button', { name: 'Guardar cambios' }),
		).toBeNull()
	})
})
