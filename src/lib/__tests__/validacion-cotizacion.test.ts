import { describe, expect, it, vi } from 'vitest'

import { TAMANO_MAXIMO_ARCHIVO, validarTamanoArchivo } from '@/lib/archivos'
import { aNumero, crearEsquemaCotizacion, opcionVacia } from '../validacion-cotizacion'
import { archivoSintetico } from '@/test/fixtures/sesion'

const OPCION_INCENDIO_ACTIVA = {
	...opcionVacia(),
	activa: true,
	modo: 'tasa' as const,
	tasa_afecta: '1.5',
}

const OPCION_INCENDIO_SISMO_ACTIVA = {
	...opcionVacia(),
	activa: true,
	modo: 'tasa' as const,
	tasa_afecta: '2.0',
}

const OPCION_GENERAL_ACTIVA = {
	...opcionVacia(),
	activa: true,
	modo: 'tasa' as const,
	tasa_afecta: '1.0',
}

const BASE = {
	id_company: 'comp-01',
	monto_total_asegurado: 1500,
	fecha_emision: '2026-01-15',
	fecha_vencimiento: '2026-02-15',
	archivo: null,
}

const COTIZACION_CONDOMINIO_VALIDA = {
	...BASE,
	opciones: {
		incendio: opcionVacia(),
		incendio_sismo: OPCION_INCENDIO_SISMO_ACTIVA,
		general: opcionVacia(),
	},
}

const COTIZACION_GENERAL_VALIDA = {
	...BASE,
	opciones: {
		incendio: opcionVacia(),
		incendio_sismo: opcionVacia(),
		general: OPCION_GENERAL_ACTIVA,
	},
}

async function erroresDe(
	esquema: ReturnType<typeof crearEsquemaCotizacion>,
	valores: Record<string, unknown>,
): Promise<Record<string, string[]>> {
	try {
		await esquema.validate(valores, { abortEarly: false })
		return {}
	} catch (err) {
		const acumulados = (err as { inner?: { path?: string; message: string }[] }).inner ?? []
		const porCampo: Record<string, string[]> = {}
		for (const e of acumulados) {
			const campo = e.path ?? '(objeto)'
			;(porCampo[campo] ??= []).push(e.message)
		}
		return porCampo
	}
}

describe('crearEsquemaCotizacion — condominio', () => {
	const esquema = crearEsquemaCotizacion(true)

	it('acepta una cotización con incendio + sismo activa', async () => {
		expect(await erroresDe(esquema, COTIZACION_CONDOMINIO_VALIDA)).toEqual({})
	})

	it('acepta incendio y incendio+sismo activas a la vez', async () => {
		const errores = await erroresDe(esquema, {
			...COTIZACION_CONDOMINIO_VALIDA,
			opciones: {
				incendio: OPCION_INCENDIO_ACTIVA,
				incendio_sismo: OPCION_INCENDIO_SISMO_ACTIVA,
				general: opcionVacia(),
			},
		})
		expect(errores).toEqual({})
	})

	it('rechaza cuando no hay ninguna opción de condominio activa', async () => {
		const errores = await erroresDe(esquema, {
			...COTIZACION_CONDOMINIO_VALIDA,
			opciones: {
				incendio: opcionVacia(),
				incendio_sismo: opcionVacia(),
				general: opcionVacia(),
			},
		})
		expect(errores[''] ?? errores['opciones']).toContain(
			'Debe cotizar al menos una opción de cobertura',
		)
	})

	it('exige compañía, monto y fechas', async () => {
		const errores = await erroresDe(esquema, {
			...COTIZACION_CONDOMINIO_VALIDA,
			id_company: undefined,
			monto_total_asegurado: undefined,
			fecha_emision: undefined,
			fecha_vencimiento: undefined,
		})
		expect(errores.id_company).toContain('Seleccione una compañía')
		expect(errores.monto_total_asegurado).toContain('Debe ser mayor a cero')
		expect(errores.fecha_emision).toContain('Requerido')
		expect(errores.fecha_vencimiento).toContain('Requerido')
	})

	it('rechaza montos negativos dentro de una opción', async () => {
		const errores = await erroresDe(esquema, {
			...COTIZACION_CONDOMINIO_VALIDA,
			opciones: {
				incendio: opcionVacia(),
				incendio_sismo: { ...OPCION_INCENDIO_SISMO_ACTIVA, prima_afecta: '-1' },
				general: opcionVacia(),
			},
		})
		expect(errores['opciones.incendio_sismo.prima_afecta']).toContain('No puede ser negativo')
	})
})

describe('crearEsquemaCotizacion — no condominio', () => {
	const esquema = crearEsquemaCotizacion(false)

	it('acepta una cotización general activa', async () => {
		expect(await erroresDe(esquema, COTIZACION_GENERAL_VALIDA)).toEqual({})
	})

	it('rechaza cuando general no está activa', async () => {
		const errores = await erroresDe(esquema, {
			...COTIZACION_GENERAL_VALIDA,
			opciones: {
				incendio: opcionVacia(),
				incendio_sismo: opcionVacia(),
				general: opcionVacia(),
			},
		})
		expect(errores[''] ?? errores['opciones']).toContain(
			'Debe cotizar al menos una opción de cobertura',
		)
	})
})

describe('validación de archivo', () => {
	const esquema = crearEsquemaCotizacion(true)

	it('rechaza un archivo que supera los 25 MB', async () => {
		const errores = await erroresDe(esquema, {
			...COTIZACION_CONDOMINIO_VALIDA,
			archivo: archivoSintetico(TAMANO_MAXIMO_ARCHIVO + 1),
		})
		expect(errores.archivo).toContain('El archivo no puede superar 25 MB')
	})

	it('acepta un archivo justo en el límite de 25 MB', async () => {
		const errores = await erroresDe(esquema, {
			...COTIZACION_CONDOMINIO_VALIDA,
			archivo: archivoSintetico(TAMANO_MAXIMO_ARCHIVO),
		})
		expect(errores.archivo).toBeUndefined()
	})
})

describe('validarTamanoArchivo — límite de carga', () => {
	it('devuelve null cuando el archivo es válido', () => {
		expect(validarTamanoArchivo(archivoSintetico(1024))).toBeNull()
	})

	it('informa el límite cuando se supera', () => {
		expect(validarTamanoArchivo(archivoSintetico(TAMANO_MAXIMO_ARCHIVO + 1))).toBe(
			'El archivo no puede superar 25 MB',
		)
	})
})

describe('aNumero — conversión de campos numéricos opcionales', () => {
	it('convierte valores vacíos en 0 para no enviar undefined', () => {
		expect(aNumero('')).toBe(0)
		expect(aNumero('   ')).toBe(0)
		expect(aNumero(undefined)).toBe(0)
	})

	it('convierte el texto numérico a número, ignorando espacios', () => {
		expect(aNumero('1234.5')).toBe(1234.5)
		expect(aNumero('  75  ')).toBe(75)
		expect(aNumero('0')).toBe(0)
	})

	it('no registra el valor del formulario en la consola', () => {
		const log = vi.spyOn(console, 'log').mockImplementation(() => {})
		aNumero('1234567')
		expect(log).not.toHaveBeenCalled()
	})
})
