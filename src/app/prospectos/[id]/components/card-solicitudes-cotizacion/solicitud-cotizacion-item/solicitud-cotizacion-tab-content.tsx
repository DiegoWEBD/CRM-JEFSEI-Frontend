'use client'

import type SolicitudCotizacion from '@/dominio/solicitud-cotizacion/solicitud-cotizacion'
import TabCotizaciones from './tabs/tab-cotizaciones'
import TabEstudio from './tabs/tab-estudio'
import TabSolicitud from './tabs/tab-solicitud'

export type TabId = 'solicitud' | 'cotizaciones' | 'estudio'

type SolicitudCotizacionTabContentProps = {
	solicitud: SolicitudCotizacion
	idProspecto: number
	idProcesoComercial: number
	tab: TabId
	nombreCliente: string
	lineaNegocioNombre: string
	ejecutivoEvaluacionRut?: string
}

/**
 * Renderiza condicionalmente el tab activo de la solicitud. Cada tab es un
 * componente propio con sus queries, así que solo el tab montado fetchea:
 * abrir la solicitud no dispara requests de cotizaciones/estudios hasta que el
 * usuario navega a esos tabs.
 */
export default function SolicitudCotizacionTabContent({
	solicitud,
	idProspecto,
	idProcesoComercial,
	tab,
	nombreCliente,
	lineaNegocioNombre,
	ejecutivoEvaluacionRut,
}: SolicitudCotizacionTabContentProps) {
	if (tab === 'cotizaciones') {
		return (
			<TabCotizaciones
				solicitud={solicitud}
				idProspecto={idProspecto}
				idProcesoComercial={idProcesoComercial}
				nombreCliente={nombreCliente}
				lineaNegocioNombre={lineaNegocioNombre}
				ejecutivoEvaluacionRut={ejecutivoEvaluacionRut}
			/>
		)
	}

	if (tab === 'estudio') {
		return (
			<TabEstudio
				solicitud={solicitud}
				idProspecto={idProspecto}
				idProcesoComercial={idProcesoComercial}
				nombreCliente={nombreCliente}
				lineaNegocioNombre={lineaNegocioNombre}
				ejecutivoEvaluacionRut={ejecutivoEvaluacionRut}
			/>
		)
	}

	return <TabSolicitud solicitud={solicitud} />
}
