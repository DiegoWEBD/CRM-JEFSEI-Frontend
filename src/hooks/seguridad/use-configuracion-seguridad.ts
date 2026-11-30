import {
	ConfiguracionSeguridad,
	CONFIGURACION_SEGURIDAD_DESACTIVADA,
} from '@/aplicacion/seguridad/dto/configuracion-seguridad'
import { obtenerConfiguracionSeguridad } from '@/aplicacion/seguridad/use-cases/obtener-configuracion-seguridad'
import { useQuery } from '@tanstack/react-query'

type UseConfiguracionSeguridadParams = {
	enabled?: boolean
}

export const useConfiguracionSeguridad = (
	params?: UseConfiguracionSeguridadParams,
) => {
	return useQuery<ConfiguracionSeguridad>({
		queryKey: ['configuracion-seguridad'],
		queryFn: obtenerConfiguracionSeguridad,
		initialData: CONFIGURACION_SEGURIDAD_DESACTIVADA,
		enabled: params?.enabled ?? true,
	})
}
