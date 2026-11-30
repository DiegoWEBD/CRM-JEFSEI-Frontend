import axios from 'axios'
import {
	ConfiguracionSeguridad,
	GuardarConfiguracionSeguridadRequest,
} from '../dto/configuracion-seguridad'

export const guardarConfiguracionSeguridad = async (
	request: GuardarConfiguracionSeguridadRequest,
): Promise<ConfiguracionSeguridad | null> => {
	const response = await axios.put('/api/configuracion-seguridad', request)
	return response.data?.data ?? null
}
