'use client'

import FormCambiarPassword from '@/components/cambiar-password/form-cambiar-password'
import { Button } from '@/components/button'
import { Card, CardContent } from '@/components/card'
import { useAuth } from '@/hooks/auth/use-auth'
import { destinoSeguro } from '@/lib/rutas'
import { REQUISITOS_PASSWORD } from '@/lib/validacion-password'
import { ShieldCheck } from 'lucide-react'

type CambiarPasswordClientProps = {
	rut: string
	/** Destino tras el cambio (conservado desde la ruta que se intentaba usar). */
	next?: string
}

export default function CambiarPasswordClient({
	rut,
	next,
}: CambiarPasswordClientProps) {
	const { logout, cargando } = useAuth()

	function handleCambiada() {
		// Navegación completa: la página anterior pudo haber quedado en estado de
		// error por las cargas bloqueadas, y así se renderiza limpia.
		// El destino se ancla con el prefijo literal '/' y sin barras iniciales:
		// la navegación nunca puede salir del sitio aunque el ?next= sea
		// manipulado.
		const ruta = (destinoSeguro(next) ?? '/').replace(/^[/\\]+/u, '')
		window.location.replace('/' + ruta)
	}

	return (
		<div className='w-full max-w-md'>
			<div className='mb-6 text-center'>
				<div className='mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10'>
					<ShieldCheck className='size-6 text-primary' />
				</div>
				<h1 className='text-2xl font-semibold tracking-tight'>
					Cambiar contraseña
				</h1>
				<p className='mt-1 text-sm text-muted-foreground'>
					Debes cambiar tu contraseña para poder continuar usando el sistema.
				</p>
			</div>

			<Card className='border-border bg-card shadow-none'>
				<CardContent className='pt-6'>
					<FormCambiarPassword rut={rut} onCambiada={handleCambiada} />
				</CardContent>
			</Card>

			<p className='mt-3 text-center text-xs text-muted-foreground'>
				{REQUISITOS_PASSWORD}
			</p>

			<div className='mt-4 flex justify-center'>
				<Button
					type='button'
					variant='outline'
					size='sm'
					className='h-9 text-xs'
					disabled={cargando}
					onClick={() => logout()}
				>
					Cerrar sesión
				</Button>
			</div>
		</div>
	)
}
