import { guardarConfiguracionSeguridad } from '@/aplicacion/seguridad/use-cases/guardar-configuracion-seguridad'
import { GuardarConfiguracionSeguridadRequest } from '@/aplicacion/seguridad/dto/configuracion-seguridad'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export const useGuardarConfiguracionSeguridad = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (request: GuardarConfiguracionSeguridadRequest) =>
			guardarConfiguracionSeguridad(request),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['configuracion-seguridad'] })
			// La vigencia se evalúa dinámicamente: cambia quiénes tienen la
			// contraseña vencida en la lista de usuarios.
			queryClient.invalidateQueries({ queryKey: ['usuarios'] })
		},
	})
}
