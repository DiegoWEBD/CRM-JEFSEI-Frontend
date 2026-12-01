import {
	forzarCambioPassword,
	ForzarCambioPasswordRequest,
} from '@/aplicacion/usuarios/use-cases/forzar-cambio-password'
import { useMutation, useQueryClient } from '@tanstack/react-query'

export const useForzarCambioPassword = () => {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: ({ rut, request }: { rut: string; request: ForzarCambioPasswordRequest }) =>
			forzarCambioPassword(rut, request),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['usuarios'] })
		},
	})
}
