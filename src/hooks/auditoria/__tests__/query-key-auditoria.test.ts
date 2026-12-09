import { describe, expect, it } from 'vitest'

import {
	esConsultaInicial,
	filtrosIniciales,
	queryKeyAuditoria,
} from '../query-key-auditoria'

describe('queryKeyAuditoria', () => {
	it('la consulta inicial calza exactamente con el prefetch SSR', () => {
		expect(queryKeyAuditoria(filtrosIniciales())).toEqual([
			'auditoria',
			null,
			null,
			'',
			null,
			null,
			'',
			1,
			15,
		])
	})

	it('incorpora cada filtro en su posición', () => {
		expect(
			queryKeyAuditoria({
				...filtrosIniciales(),
				categoria: 'ACCION_NEGOCIO',
				evento: 'PROSPECTO_CREADO',
				textoBusqueda: 'torres',
				fechaDesde: '2026-12-01',
				fechaHasta: '2026-12-09',
				ipOrigen: '192.168.1.10',
				pagina: 2,
				tamanoPagina: 15,
			}),
		).toEqual([
			'auditoria',
			'ACCION_NEGOCIO',
			'PROSPECTO_CREADO',
			'torres',
			'2026-12-01',
			'2026-12-09',
			'192.168.1.10',
			2,
			15,
		])
	})
})

describe('esConsultaInicial', () => {
	it('es true solo con los filtros por defecto', () => {
		expect(esConsultaInicial(filtrosIniciales())).toBe(true)
	})

	it('es false ante cualquier filtro o paginación distinta', () => {
		expect(esConsultaInicial({ ...filtrosIniciales(), categoria: 'AUTENTICACION' })).toBe(
			false,
		)
		expect(esConsultaInicial({ ...filtrosIniciales(), categoria: 'TODAS' })).toBe(false)
		expect(esConsultaInicial({ ...filtrosIniciales(), evento: 'LOGIN_EXITOSO' })).toBe(
			false,
		)
		expect(esConsultaInicial({ ...filtrosIniciales(), textoBusqueda: 'x' })).toBe(false)
		expect(esConsultaInicial({ ...filtrosIniciales(), fechaDesde: '2026-12-01' })).toBe(
			false,
		)
		expect(esConsultaInicial({ ...filtrosIniciales(), fechaHasta: '2026-12-09' })).toBe(
			false,
		)
		expect(esConsultaInicial({ ...filtrosIniciales(), ipOrigen: '10.0.0.1' })).toBe(false)
		expect(esConsultaInicial({ ...filtrosIniciales(), pagina: 2 })).toBe(false)
		expect(esConsultaInicial({ ...filtrosIniciales(), tamanoPagina: 25 })).toBe(false)
	})
})
