import axios from 'axios'
import { ConfiguracionSeguridad } from '../dto/configuracion-seguridad'

export const obtenerConfiguracionSeguridad =
	async (): Promise<ConfiguracionSeguridad> => {
		const response = await axios.get('/api/configuracion-seguridad')
		return response.data.data
	}
