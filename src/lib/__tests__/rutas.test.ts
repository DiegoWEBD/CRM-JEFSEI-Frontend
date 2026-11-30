import { describe, expect, it } from 'vitest'

import {
	debeRedirigirCambioPassword,
	destinoSeguro,
	esRutaPublica,
	RUTA_CAMBIO_PASSWORD,
	urlCambioPasswordConDestino,
	urlLoginConDestino,
} from '@/lib/rutas'

describe('destinoSeguro — validación de ?next=', () => {
	it('acepta rutas internas, con query incluida', () => {
		expect(destinoSeguro('/polizas')).toBe('/polizas')
		expect(destinoSeguro('/prospectos?estado=nuevo')).toBe('/prospectos?estado=nuevo')
		expect(destinoSeguro('/polizas/123.456')).toBe('/polizas/123.456')
	})

	it('descarta URLs absolutas y rutas de protocolo relativo (open redirect)', () => {
		expect(destinoSeguro('https://evil.example/robar')).toBeNull()
		expect(destinoSeguro('http://evil.example/robar')).toBeNull()
		expect(destinoSeguro('//evil.example/robar')).toBeNull()
		expect(destinoSeguro('/\\evil.example/robar')).toBeNull()
	})

	it('descarta vacíos y nulos', () => {
		expect(destinoSeguro(null)).toBeNull()
		expect(destinoSeguro(undefined)).toBeNull()
		expect(destinoSeguro('')).toBeNull()
	})

	it('descarta rutas públicas para no redirigir en bucle', () => {
		expect(destinoSeguro('/login')).toBeNull()
		expect(destinoSeguro('/login?next=/polizas')).toBeNull()
	})
})

describe('urlLoginConDestino', () => {
	it('conserva la ruta original en ?next=', () => {
		expect(urlLoginConDestino('/prospectos', '?estado=nuevo')).toBe(
			'/login?next=%2Fprospectos%3Festado%3Dnuevo',
		)
		expect(urlLoginConDestino('/prospectos')).toBe('/login?next=%2Fprospectos')
	})

	it('sin destino útil va a /login sin next', () => {
		expect(urlLoginConDestino('/')).toBe('/login')
		expect(urlLoginConDestino('/login')).toBe('/login')
	})
})

describe('esRutaPublica', () => {
	it('solo /login es pública: el resto de rutas exigen sesión', () => {
		expect(esRutaPublica('/login')).toBe(true)
		expect(esRutaPublica('/')).toBe(false)
		expect(esRutaPublica('/prospectos')).toBe(false)
	})
})

describe('debeRedirigirCambioPassword', () => {
	it('redirige desde cualquier ruta que no sea la pantalla de cambio', () => {
		expect(debeRedirigirCambioPassword('/')).toBe(true)
		expect(debeRedirigirCambioPassword('/personal')).toBe(true)
		expect(debeRedirigirCambioPassword('/login')).toBe(true)
	})

	it('no redirige desde la propia pantalla de cambio ni con ruta desconocida', () => {
		expect(debeRedirigirCambioPassword(RUTA_CAMBIO_PASSWORD)).toBe(false)
		expect(debeRedirigirCambioPassword(null)).toBe(false)
		expect(debeRedirigirCambioPassword(undefined)).toBe(false)
	})
})

describe('urlCambioPasswordConDestino', () => {
	it('conserva la ruta actual en ?next= para volver tras el cambio', () => {
		expect(urlCambioPasswordConDestino('/personal')).toBe(
			'/cambiar-password?next=%2Fpersonal',
		)
		expect(urlCambioPasswordConDestino('/prospectos', '?id=5')).toBe(
			`/cambiar-password?next=${encodeURIComponent('/prospectos?id=5')}`,
		)
	})

	it('sin destino útil va a /cambiar-password sin next', () => {
		expect(urlCambioPasswordConDestino('/')).toBe(RUTA_CAMBIO_PASSWORD)
		expect(urlCambioPasswordConDestino(null)).toBe(RUTA_CAMBIO_PASSWORD)
		expect(urlCambioPasswordConDestino(RUTA_CAMBIO_PASSWORD)).toBe(
			RUTA_CAMBIO_PASSWORD,
		)
		// Un destino externo se descarta (mismo criterio anti open-redirect).
		expect(urlCambioPasswordConDestino('//evil.test')).toBe(RUTA_CAMBIO_PASSWORD)
	})
})
