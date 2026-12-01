/** Política de contraseñas del sistema (fila única en BD).
 *
 * Con `vigencia_password_valor` y `vigencia_password_unidad` en null la
 * vigencia máxima está desactivada: las contraseñas no vencen.
 */
export interface ConfiguracionSeguridad {
	vigencia_password_valor: number | null
	vigencia_password_unidad: 'DIAS' | 'MESES' | null
	actualizado_por: string | null
	actualizado_en: string | null
}

export interface GuardarConfiguracionSeguridadRequest {
	vigencia_password_valor: number | null
	vigencia_password_unidad: 'DIAS' | 'MESES' | null
}

export const CONFIGURACION_SEGURIDAD_DESACTIVADA: ConfiguracionSeguridad = {
	vigencia_password_valor: null,
	vigencia_password_unidad: null,
	actualizado_por: null,
	actualizado_en: null,
}
