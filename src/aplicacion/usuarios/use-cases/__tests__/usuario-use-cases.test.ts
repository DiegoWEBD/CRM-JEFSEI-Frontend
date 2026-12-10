import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('axios', () => ({
	default: { post: vi.fn(), put: vi.fn(), patch: vi.fn() },
}))

import axios from 'axios'
import { actualizarUsuario } from '../actualizar-usuario'
import { habilitarUsuario } from '../habilitar-usuario'
import { registrarUsuario } from '../registrar-usuario'
import { restablecerPasswordTemporal } from '../restablecer-password-temporal'

const axiosMock = axios as unknown as {
	post: ReturnType<typeof vi.fn>
	put: ReturnType<typeof vi.fn>
	patch: ReturnType<typeof vi.fn>
}

const DATOS_BASICOS = {
	rut: '11.111.111-1',
	nombre: 'Ana Pérez',
	correo: null,
	telefono: null,
	id_sucursal: 1,
	meta_mensual_uf: null,
	porcentaje_comision: null,
}

beforeEach(() => {
	vi.clearAllMocks()
	axiosMock.post.mockResolvedValue({ data: {} })
	axiosMock.put.mockResolvedValue({ data: {} })
	axiosMock.patch.mockResolvedValue({ data: {} })
})

describe('use cases de usuarios', () => {
	it('registrarUsuario envía solo datos básicos al alta', async () => {
		await registrarUsuario(DATOS_BASICOS)

		expect(axiosMock.post).toHaveBeenCalledWith('/api/usuarios', DATOS_BASICOS)
	})

	it('actualizarUsuario hace PUT sin password, roles ni habilitado', async () => {
		await actualizarUsuario(DATOS_BASICOS)

		expect(axiosMock.put).toHaveBeenCalledWith(
			'/api/usuarios/11.111.111-1',
			DATOS_BASICOS,
		)
		const body = axiosMock.put.mock.calls[0][1]
		expect(body).not.toHaveProperty('password')
		expect(body).not.toHaveProperty('codigo_roles')
		expect(body).not.toHaveProperty('habilitado')
	})

	it('habilitarUsuario llama a PATCH /habilitado', async () => {
		await habilitarUsuario('11.111.111-1', { habilitado: false })

		expect(axiosMock.patch).toHaveBeenCalledWith(
			'/api/usuarios/11.111.111-1/habilitado',
			{ habilitado: false },
		)
	})

	it('restablecerPasswordTemporal llama a POST /password-temporal', async () => {
		axiosMock.post.mockResolvedValue({
			data: { message: 'ok', contrasena_temporal: 'Temp-1234' },
		})

		const respuesta = await restablecerPasswordTemporal('11.111.111-1')

		expect(axiosMock.post).toHaveBeenCalledWith(
			'/api/usuarios/11.111.111-1/password-temporal',
		)
		expect(respuesta.contrasena_temporal).toBe('Temp-1234')
	})
})
