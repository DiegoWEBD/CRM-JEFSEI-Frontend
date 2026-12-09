import { habilitarUsuario } from '@/aplicacion/usuarios/use-cases/habilitar-usuario'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

type HabilitarUsuarioParams = {
	rut: string
	habilitado: boolean
}

export const useHabilitarUsuario = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: ({ rut, habilitado }: HabilitarUsuarioParams) =>
			habilitarUsuario(rut, { habilitado }),
		onSuccess: (_data, variables) => {
			queryClient.invalidateQueries({ queryKey: ['usuarios'] })
			toast.success(
				variables.habilitado
					? 'Usuario habilitado correctamente'
					: 'Usuario deshabilitado correctamente',
			)
		},
		onError: () => {
			toast.error('Error al cambiar el estado del usuario')
		},
	})
}
