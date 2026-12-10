import { describe, expect, it } from 'vitest'
import {
	ESTADO_SESION_INICIAL,
	filtrosIniciales,
	queryKeySesiones,
	TAMANO_PAGINA,
} from '../query-key-sesiones'

describe('queryKeySesiones', () => {
	it('con los filtros iniciales arma la consulta inicial del panel de sesiones', () => {
		expect(TAMANO_PAGINA).toBe(15)
		expect(queryKeySesiones(filtrosIniciales())).toEqual([
			'sesiones',
			'',
			null,
			'activas',
			1,
			15,
		])
	})

	it('los filtros iniciales son la primera página de sesiones activas', () => {
		expect(ESTADO_SESION_INICIAL).toBe('activas')
		expect(filtrosIniciales()).toEqual({
			textoBusqueda: '',
			rutUsuario: null,
			estado: ESTADO_SESION_INICIAL,
			pagina: 1,
			tamanoPagina: TAMANO_PAGINA,
		})
	})

	it('incluye los filtros con orden, tipos y valores exactos', () => {
		expect(
			queryKeySesiones({
				textoBusqueda: 'ana',
				rutUsuario: '11.111.111-1',
				estado: 'todas',
				pagina: 2,
				tamanoPagina: 100,
			}),
		).toEqual(['sesiones', 'ana', '11.111.111-1', 'todas', 2, 100])
	})
})
