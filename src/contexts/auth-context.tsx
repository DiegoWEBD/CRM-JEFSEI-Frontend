'use client'

import { TokenPayload } from '@/dtos/token-payload'
import { obtenerSesion } from '@/aplicacion/auth/use-cases/obtener-sesion'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

type AuthContextValue = {
	usuario: TokenPayload | null
	cargando: boolean
	tieneRol: (rol: string) => boolean
	tieneAlgunRol: (roles: string[]) => boolean
	tienePermiso: (permiso: string) => boolean
	tieneAlgunPermiso: (permisos: string[]) => boolean
	tieneTodosLosPermisos: (permisos: string[]) => boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

type AuthProviderProps = {
	children: ReactNode
	initialPayload: TokenPayload | null
}

export function AuthProvider({ children, initialPayload }: AuthProviderProps) {
	const [usuario, setUsuario] = useState<TokenPayload | null>(initialPayload)
	const [cargando, setCargando] = useState(false)

	useEffect(() => {
		obtenerSesion()
			.then(payload => setUsuario(payload))
			.catch(() => {
				setUsuario(null)
				window.dispatchEvent(new Event('session-expired'))
			})
			.finally(() => setCargando(false))
	}, [])

	useEffect(() => {
		function onSessionExpired() {
			setUsuario(null)
		}
		function onSessionRefreshed() {
			// Los permisos ya no viajan en el JWT (el detail del evento solo
			// trae identidad), así que se reconsulta la sesión completa:
			// /get-session mezcla los permisos frescos desde /auth/me.
			obtenerSesion().then(payload => setUsuario(payload))
		}
		window.addEventListener('session-expired', onSessionExpired)
		window.addEventListener('session-refreshed', onSessionRefreshed)
		return () => {
			window.removeEventListener('session-expired', onSessionExpired)
			window.removeEventListener('session-refreshed', onSessionRefreshed)
		}
	}, [])

	const tieneRol = useCallback(
		(rol: string) => usuario?.codigo_roles.includes(rol) ?? false,
		[usuario],
	)

	const tieneAlgunRol = useCallback(
		(roles: string[]) => roles.some(r => usuario?.codigo_roles.includes(r) ?? false),
		[usuario],
	)

	const tienePermiso = useCallback(
		(permiso: string) => usuario?.codigo_permisos.includes(permiso) ?? false,
		[usuario],
	)

	const tieneAlgunPermiso = useCallback(
		(permisos: string[]) => permisos.some(p => usuario?.codigo_permisos.includes(p) ?? false),
		[usuario],
	)

	const tieneTodosLosPermisos = useCallback(
		(permisos: string[]) => permisos.every(p => usuario?.codigo_permisos.includes(p) ?? false),
		[usuario],
	)

	return (
		<AuthContext.Provider value={{ usuario, cargando, tieneRol, tieneAlgunRol, tienePermiso, tieneAlgunPermiso, tieneTodosLosPermisos }}>
			{children}
		</AuthContext.Provider>
	)
}

export function useAuthContext() {
	const ctx = useContext(AuthContext)
	if (!ctx) throw new Error('useAuthContext debe usarse dentro de un AuthProvider')
	return ctx
}
