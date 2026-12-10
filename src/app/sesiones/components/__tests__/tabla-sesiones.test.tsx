import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import TablaSesiones from '@/app/sesiones/components/tabla-sesiones'
import Sesion from '@/dominio/sesion/sesion'
import { payloadSesion } from '@/test/fixtures/sesion'
import { renderConSesion } from '@/test/helpers/render-con-sesion'

function sesionActiva(): Sesion {
	return new Sesion(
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
}

async function renderTabla(permisos: string[]) {
	return renderConSesion(
		payloadSesion({ codigo_permisos: permisos }),
		<TablaSesiones
			sesiones={[sesionActiva()]}
			isFetching={false}
			pagina={1}
			totalPaginas={1}
			onPaginaChange={() => {}}
			onRevocar={() => {}}
		/>,
	)
}

describe('TablaSesiones — botón Revocar (Fase 1.3)', () => {
	it('muestra "Revocar" con el permiso REVOCAR_SESIONES', async () => {
		await renderTabla(['REVOCAR_SESIONES'])

		expect(
			screen.getAllByRole('button', { name: /Revocar/ }).length,
		).toBeGreaterThan(0)
	})

	it('oculta "Revocar" con solo VER_SESIONES', async () => {
		await renderTabla(['VER_SESIONES'])

		expect(screen.queryAllByRole('button', { name: /Revocar/ })).toHaveLength(0)
	})
})
