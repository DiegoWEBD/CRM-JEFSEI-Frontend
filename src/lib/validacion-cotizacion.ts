import * as Yup from 'yup'
import { validarTamanoArchivo } from '@/lib/archivos'
import type { TipoCobertura } from '@/dominio/cotizacion/cotizacion'
import type { ModoCotizacion } from '@/aplicacion/cotizaciones/use-cases/registrar-cotizacion/dto/registrar-cotizacion-request'

// Convierte un valor de input numérico vacío (o solo espacios) en 0.
// Se usa al armar el request de la mutación: los campos de primas,
// asistencias y tasas son opcionales en el formulario y se envían en 0 si vienen vacíos.
export function aNumero(valor?: string | number | null): number {
	if (valor === null || valor === undefined || valor === '') return 0
	const limpio = valor.toString().trim()
	return limpio === '' ? 0 : Number(limpio)
}

// Convierte '' en null antes del cast para que Yup.number().nullable() acepte campos vacíos.
function vacioANull(valor: unknown, original: unknown): unknown {
	return original === '' ? null : valor
}

// Campos de tasas, primas y asistencias: opcionales, pero si vienen no pueden ser negativos.
const numeroOpcional = Yup.number()
	.nullable()
	.transform(vacioANull)
	.typeError('Debe ser un número')
	.min(0, 'No puede ser negativo')

const esquemaOpcion = {
	activa: Yup.boolean(),
	modo: Yup.string()
		.oneOf(['tasa', 'prima'], 'Seleccione un tipo de registro')
		.required('Seleccione un tipo de registro'),
	tasa_afecta: numeroOpcional,
	tasa_excenta: numeroOpcional,
	tasa_politica: numeroOpcional,
	prima_afecta: numeroOpcional,
	prima_excenta: numeroOpcional,
	asistencia_afecta: numeroOpcional,
	asistencia_excenta: numeroOpcional,
}

const esquemaBase = Yup.object({
	id_company: Yup.string().required('Seleccione una compañía'),
	monto_total_asegurado: Yup.number()
		.nullable()
		.transform(vacioANull)
		.typeError('Debe ser un número')
		.required('Debe ser mayor a cero')
		.positive('Debe ser mayor a cero'),
	fecha_emision: Yup.string().required('Requerido'),
	fecha_vencimiento: Yup.string().required('Requerido'),
	archivo: Yup.mixed<File>()
		.nullable()
		.test(
			'tamano-archivo',
			'El archivo no puede superar 25 MB',
			value => !value || validarTamanoArchivo(value) === null,
		),
	opciones: Yup.object({
		incendio: Yup.object(esquemaOpcion),
		incendio_sismo: Yup.object(esquemaOpcion),
		general: Yup.object(esquemaOpcion),
	}),
})

/**
 * Esquema de la cotización según el tipo de solicitud.
 *
 * - `unidades` y `espacios_comunes`: al menos una opción de incendio o
 *   incendio + sismo. La opción `general` no aplica.
 * - Cualquier otra solicitud: la opción `general` debe estar activa.
 */
export function crearEsquemaCotizacion(esCondominio: boolean) {
	return esquemaBase.test(
		'al-menos-una-opcion',
		'Debe cotizar al menos una opción de cobertura',
		function (valores) {
			const opciones = valores?.opciones

			if (esCondominio) {
				return Boolean(opciones?.incendio?.activa || opciones?.incendio_sismo?.activa)
			}

			return Boolean(opciones?.general?.activa)
		},
	)
}

export type EsquemaCotizacion = ReturnType<typeof crearEsquemaCotizacion>

/** Datos de una opción de cobertura tal como están en el formulario. */
export interface OpcionFormulario {
	activa: boolean
	modo: ModoCotizacion
	tasa_afecta: string
	tasa_excenta: string
	tasa_politica: string
	prima_afecta: string
	prima_excenta: string
	asistencia_afecta: string
	asistencia_excenta: string
}

export type OpcionesFormulario = Record<TipoCobertura, OpcionFormulario>

export function opcionVacia(): OpcionFormulario {
	return {
		activa: false,
		modo: 'tasa',
		tasa_afecta: '',
		tasa_excenta: '',
		tasa_politica: '',
		prima_afecta: '',
		prima_excenta: '',
		asistencia_afecta: '',
		asistencia_excenta: '',
	}
}
