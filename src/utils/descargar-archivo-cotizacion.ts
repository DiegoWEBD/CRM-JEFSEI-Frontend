/**
 * Descarga el PDF de una cotización bajo demanda. El listado de cotizaciones
 * no embebe los archivos (solo metadatos); este endpoint sirve el PDF cuando
 * el usuario lo pide, igual que el de estudios comerciales.
 */
export function descargarArchivoCotizacion(
	idSolicitud: number,
	idCotizacion: number,
): void {
	window.open(
		`/api/solicitudes-cotizacion/${idSolicitud}/cotizaciones/${idCotizacion}/archivo`,
		'_blank',
	)
}
