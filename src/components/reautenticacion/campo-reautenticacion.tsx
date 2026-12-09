'use client'

import { Input } from '@/components/input'
import { Label } from '@/components/label'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { useState } from 'react'

/**
 * Contraseña actual del usuario para confirmar una acción sensible (L-10).
 *
 * Se pide justo antes de cambiar roles o revocar sesiones ajenas: no basta una
 * sesión abierta que pudo ser robada.
 */
export default function CampoReautenticacion({
	value,
	onChange,
	error,
}: {
	value: string
	onChange: (valor: string) => void
	error?: string
}) {
	const [mostrar, setMostrar] = useState(false)

	return (
		<div className='space-y-1.5'>
			<Label htmlFor='contrasena-reautenticacion'>
				<Lock className='mr-1 inline size-3' />
				Contraseña actual (para confirmar)
			</Label>
			<div className='relative'>
				<Input
					id='contrasena-reautenticacion'
					type={mostrar ? 'text' : 'password'}
					value={value}
					onChange={e => onChange(e.target.value)}
					placeholder='Tu contraseña actual'
					className='h-9 pr-9 text-sm shadow-none'
					autoComplete='current-password'
				/>
				<button
					type='button'
					className='absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
					onClick={() => setMostrar(v => !v)}
					tabIndex={-1}
					aria-label={mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña'}
				>
					{mostrar ? <EyeOff className='size-4' /> : <Eye className='size-4' />}
				</button>
			</div>
			{error && <p className='text-xs text-destructive'>{error}</p>}
		</div>
	)
}