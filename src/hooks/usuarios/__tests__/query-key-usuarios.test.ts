import { describe, expect, it } from 'vitest'
import {
	filtrosIniciales,
	queryKeyUsuarios,
	TAMANO_PAGINA,
} from '../query-key-usuarios'

describe('queryKeyUsuarios', () => {
	it('con los filtros iniciales arma la consulta inicial del panel de personal', () => {
		expect(TAMANO_PAGINA).toBe(7)
		expect(queryKeyUsuarios(filtrosIniciales())).toEqual(['usuarios', '', 1, 7])
	})

	it('los filtros iniciales son la primera página sin búsqueda', () => {
		expect(filtrosIniciales()).toEqual({
			textoBusqueda: '',
			pagina: 1,
			tamanoPagina: TAMANO_PAGINA,
		})
	})

	it('incluye los filtros con orden, tipos y valores exactos', () => {
		expect(
			queryKeyUsuarios({ textoBusqueda: 'ana', pagina: 2, tamanoPagina: 100 }),
		).toEqual(['usuarios', 'ana', 2, 100])
	})
})
