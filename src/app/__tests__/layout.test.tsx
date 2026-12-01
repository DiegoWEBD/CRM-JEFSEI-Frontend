import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { payloadSesion } from '@/test/fixtures/sesion'
import { fijarCabeceras, limpiarNextHeaders } from '@/test/helpers/next-headers'

const obtenerSesionCompleta = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
	redirect: (destino: string) => {
		throw new Error(`REDIRECCION_A:${destino}`)
	},
}))

vi.mock('next/headers', async () => {
	const { mockNextHeadersImpl } = await import('@/test/helpers/next-headers')
	return mockNextHeadersImpl
})

vi.mock('next/font/google', () => ({
	Geist: () => ({ variable: '--font-geist-sans' }),
	Geist_Mono: () => ({ variable: '--font-geist-mono' }),
}))

vi.mock('@/lib/auth', () => ({ obtenerSesionCompleta }))

vi.mock('@/components/layouts/app-layout', () => ({
	default: ({ children }: { children: ReactNode }) => children,
}))

vi.mock('@/components/providers/providers', () => ({
	default: ({ children }: { children: ReactNode }) => children,
}))

import RootLayout from '../layout'

function renderizar() {
	return RootLayout({ children: null })
}

describe('RootLayout — redirecciones de sesión en page loads', () => {
	beforeEach(() => {
		limpiarNextHeaders()
		obtenerSesionCompleta.mockReset()
	})

	it('con cambio de contraseña pendiente redirige a /cambiar-password', async () => {
		fijarCabeceras({ 'x-pathname': '/personal' })
		obtenerSesionCompleta.mockResolvedValue(
			payloadSesion({ requiere_cambio_password: true }),
		)

		await expect(renderizar()).rejects.toThrow(
			'REDIRECCION_A:/cambiar-password?next=%2Fpersonal',
		)
	})

	it('sin sesión en una ruta protegida redirige al logout, que limpia las cookies', async () => {
		fijarCabeceras({ 'x-pathname': '/personal' })
		obtenerSesionCompleta.mockResolvedValue(null)

		await expect(renderizar()).rejects.toThrow(
			'REDIRECCION_A:/api/auth/logout?redirect=/login',
		)
	})

	it('sin sesión en /login no redirige: la ruta es pública', async () => {
		fijarCabeceras({ 'x-pathname': '/login' })
		obtenerSesionCompleta.mockResolvedValue(null)

		await expect(renderizar()).resolves.toBeDefined()
	})

	it('con sesión válida renderiza sin redirigir', async () => {
		fijarCabeceras({ 'x-pathname': '/personal' })
		obtenerSesionCompleta.mockResolvedValue(payloadSesion())

		await expect(renderizar()).resolves.toBeDefined()
	})
})
