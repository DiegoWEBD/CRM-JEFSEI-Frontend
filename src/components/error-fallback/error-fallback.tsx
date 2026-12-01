'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/button'
import { Skeleton } from '@/components/skeleton'
import { ShieldAlert } from 'lucide-react'
import {
	esErrorCambioPasswordRequerido,
	esErrorSesionExpirada,
	esErrorSinPermisos,
} from '@/lib/errores'
import { urlCambioPasswordConDestino } from '@/lib/rutas'

type ErrorFallbackProps = {
	error: Error & { digest?: string }
	reset: () => void
}

/**
 * Mientras corre el redirect: sin acciones, para que nadie reintente sobre un
 * error que ya está siendo resuelto navegando a otra pantalla.
 */
function Redirigiendo() {
	return (
		<div className='flex h-full flex-col items-center justify-center gap-4'>
			<Skeleton className='h-12 w-12 rounded-full' />
			<Skeleton className='h-4 w-48' />
			<p className='text-sm text-muted-foreground'>Redirigiendo…</p>
		</div>
	)
}

/**
 * Vista de error de la aplicación.
 *
 * Dos errores no son "algo falló" sino una señal de sesión y se resuelven
 * redirigiendo en vez de mostrando un error:
 * - cambio de contraseña pendiente → pantalla dedicada /cambiar-password;
 * - sesión inválida (401) → /api/auth/logout (borra las cookies, que pueden
 *   seguir vigentes) y de ahí a /login.
 */
export default function ErrorFallback({ error, reset }: ErrorFallbackProps) {
	const cambioPassword = esErrorCambioPasswordRequerido(error)
	const sesionInvalida = !cambioPassword && esErrorSesionExpirada(error)

	useEffect(() => {
		const { pathname, search } = window.location
		if (cambioPassword) {
			window.location.replace(urlCambioPasswordConDestino(pathname, search))
			return
		}
		if (sesionInvalida) {
			window.location.replace('/api/auth/logout?redirect=/login')
		}
	}, [cambioPassword, sesionInvalida])

	if (cambioPassword || sesionInvalida) {
		return <Redirigiendo />
	}

	if (esErrorSinPermisos(error)) {
		return (
			<div className='flex h-full flex-col items-center justify-center gap-4'>
				<div className='flex h-12 w-12 items-center justify-center rounded-full bg-muted'>
					<ShieldAlert className='h-6 w-6 text-muted-foreground' aria-hidden />
				</div>
				<h1 className='text-lg font-semibold text-foreground'>Sin permisos</h1>
				<p className='text-sm text-muted-foreground'>
					No tienes permiso para acceder a este recurso. Contacta al
					administrador si crees que es un error.
				</p>
				<Button variant='outline' size='sm' asChild>
					<Link href='/'>Volver al inicio</Link>
				</Button>
			</div>
		)
	}

	return (
		<div className='flex h-full flex-col items-center justify-center gap-4'>
			<h1 className='text-6xl font-bold text-muted-foreground'>Error</h1>
			<p className='text-lg text-muted-foreground'>
				Ocurrió un error al cargar este recurso.
			</p>
			<div className='flex gap-2'>
				<Button variant='outline' size='sm' onClick={reset}>
					Reintentar
				</Button>
				<Button variant='outline' size='sm' asChild>
					<Link href='/'>Volver al inicio</Link>
				</Button>
			</div>
		</div>
	)
}
