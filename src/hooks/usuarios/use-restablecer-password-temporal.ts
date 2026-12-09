import { restablecerPasswordTemporal } from '@/aplicacion/usuarios/use-cases/restablecer-password-temporal'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export const useRestablecerPasswordTemporal = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (rut: string) => restablecerPasswordTemporal(rut),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['usuarios'] })
		},
	})
}
