'use client'

import { clientAxios } from '@/infraestructura/axios/client-axios'
import { destinoSeguro } from '@/lib/rutas'
import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useUserSession } from './use-user-session'

export const useAuth = () => {
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const router = useRouter()
  const session = useUserSession()
  const queryClient = useQueryClient()

  const login = async (rut: string, password: string) => {
    try {
      setCargando(true)
      setError(null)

      await clientAxios.post('/api/auth/login', {
        rut,
        password,
      })

      // Vuelve a la ruta que se intentaba visitar (?next=) o al home.
      // Navegación completa: con la sesión nueva el layout redirige al cambio
      // de contraseña si está pendiente (una navegación suave dejaría esa
      // pantalla en blanco).
      const next = new URLSearchParams(window.location.search).get('next')
      // nosemgrep: javascript.browser.security.open-redirect
      // Falso positivo: destinoSeguro() valida el destino (solo rutas internas,
      // descarta URLs absolutas, //host, /\host y rutas públicas); si no es
      // seguro, se usa '/'. Ver src/lib/rutas.ts y sus tests.
      window.location.replace(destinoSeguro(next) ?? '/')
    } catch {
      setError('Credenciales inválidas')
    } finally {
      setCargando(false)
    }
  }

  const logout = async () => {
    try {
      setCargando(true)
      setError(null)

      await clientAxios.post('/api/auth/logout')
      queryClient.clear()
      router.replace('/login')
      router.refresh()
    } catch {
      console.error('Error al cerrar sesión')
    } finally {
      setCargando(false)
    }
  }

  return {
    cargando: cargando || session.cargando,
    error,
    login,
    logout,
    usuario: session.usuario,
    tieneRol: session.tieneRol,
    tieneAlgunRol: session.tieneAlgunRol,
  }
}
