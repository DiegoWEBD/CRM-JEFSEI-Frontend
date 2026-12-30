'use client'

import { Button } from '@/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/dialog'
import { Label } from '@/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/select'
import { Textarea } from '@/components/textarea'
import CompanySeguro from '@/dominio/company-seguro/company-seguro'
import { useActualizarConceptosCoberturaProductoCompany } from '@/hooks/companies-seguros/use-actualizar-conceptos-cobertura-producto-company'
import { useConceptosCobertura } from '@/hooks/companies-seguros/use-conceptos-cobertura'
import { useConceptosCoberturaProductoCompany } from '@/hooks/companies-seguros/use-conceptos-cobertura-producto-company'
import { useProductosSelector } from '@/hooks/companies-seguros/use-productos-selector'
import { useFormik } from 'formik'
import { useMemo, useState } from 'react'

type Props = {
  company: CompanySeguro
  cerrarDialog: () => void
}

type FilaValor = { valor: string; deducible: string }
type FormValues = { filas: Record<number, FilaValor> }

export default function DialogConceptosCobertura({ company, cerrarDialog }: Props) {
  const { data: productos, isLoading: loadingProductos } = useProductosSelector()
  const { data: conceptosResp, isLoading: loadingConceptos } = useConceptosCobertura()

  const [idProducto, setIdProducto] = useState<number | null>(null)

  // Producto por defecto: 'unidades' si existe, si no el primero.
  const productoDefectoId = useMemo(() => {
    if (!productos || productos.length === 0) return null
    return (productos.find(p => p.codigo === 'unidades') ?? productos[0]).id
  }, [productos])

  const idProductoEfectivo = idProducto ?? productoDefectoId

  const { data: valoresResp, isLoading: loadingValores } = useConceptosCoberturaProductoCompany(
    company.id,
    idProductoEfectivo,
  )

  const conceptos = useMemo(() => {
    const raw = conceptosResp?.data ?? conceptosResp
    const lista = Array.isArray(raw) ? raw : []
    return [...lista].sort((a, b) => a.orden - b.orden || a.id - b.id)
  }, [conceptosResp])

  const mutation = useActualizarConceptosCoberturaProductoCompany()

  const initialValues = useMemo<FormValues>(() => {
    const rawValores = valoresResp?.data ?? valoresResp
    const listaValores: Array<{ id_concepto: number; valor: string | null; deducible: string | null }> =
      Array.isArray(rawValores) ? rawValores : []

    const base: Record<number, FilaValor> = {}
    for (const c of conceptos) {
      base[c.id] = { valor: '', deducible: '' }
    }
    for (const v of listaValores) {
      base[v.id_concepto] = {
        valor: v.valor ?? '',
        deducible: v.deducible ?? '',
      }
    }
    return { filas: base }
  }, [conceptos, valoresResp])

  const formik = useFormik<FormValues>({
    initialValues,
    enableReinitialize: true,
    onSubmit: async values => {
      if (idProductoEfectivo == null) return

      const valores = conceptos
        .map(c => {
          const fila = values.filas[c.id] ?? { valor: '', deducible: '' }
          const valor = fila.valor.trim()
          const deducible = fila.deducible.trim()
          return {
            id_concepto: c.id,
            valor,
            deducible: deducible === '' ? null : deducible,
          }
        })
        .filter(v => v.valor !== '')

      try {
        await mutation.mutateAsync({ idCompany: company.id, idProducto: idProductoEfectivo, valores })
        cerrarDialog()
      } catch {
        // El error se notifica globalmente (MutationCache onError).
      }
    },
  })

  const cargando = loadingProductos || loadingConceptos || loadingValores

  const claseTextarea =
    'min-h-[58px] max-h-24 resize-none overflow-y-auto py-2 text-[13px] leading-5 md:text-[13px]'

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open) cerrarDialog()
      }}
    >
      <DialogContent className='flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-5xl'>
        <DialogTitle>Coberturas y deducibles</DialogTitle>
        <DialogDescription>
          Define las coberturas y deducibles de <span className='font-medium'>{company.nombre}</span> por producto.
          Deja el valor vacío para no configurar una cobertura.
        </DialogDescription>

        <form onSubmit={formik.handleSubmit} className='flex min-h-0 flex-1 flex-col gap-4'>
          <div className='max-w-sm shrink-0 space-y-2'>
            <Label>Producto</Label>
            <Select
              value={idProductoEfectivo != null ? String(idProductoEfectivo) : undefined}
              onValueChange={v => setIdProducto(Number(v))}
              disabled={loadingProductos || !productos?.length}
            >
              <SelectTrigger aria-label='Producto'>
                <SelectValue placeholder='Selecciona un producto' />
              </SelectTrigger>
              <SelectContent>
                {(productos ?? []).map(p => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className='min-h-0 flex-1 overflow-auto rounded-md border border-border'>
            {cargando && (
              <p className='px-3 py-6 text-center text-sm text-muted-foreground'>
                Cargando...
              </p>
            )}

            {!cargando && conceptos.length === 0 && (
              <p className='px-3 py-6 text-center text-sm text-muted-foreground'>
                No hay conceptos de cobertura configurados.
              </p>
            )}

            {!cargando && conceptos.length > 0 && (
              <div>
                <div className='sticky top-0 z-10 hidden grid-cols-[minmax(0,30%)_minmax(0,35%)_minmax(0,35%)] border-b border-border bg-muted/60 px-3 py-2 md:grid'>
                  <div className='text-xs font-medium uppercase tracking-wide text-muted-foreground'>
                    Cobertura
                  </div>
                  <div className='px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground'>
                    Valor / sublímite
                  </div>
                  <div className='px-1 text-xs font-medium uppercase tracking-wide text-muted-foreground'>
                    Deducible
                  </div>
                </div>

                <div className='divide-y divide-border/50'>
                  {conceptos.map(c => {
                    const fila = formik.values.filas[c.id] ?? { valor: '', deducible: '' }
                    return (
                      <div
                        key={c.id}
                        className='grid grid-cols-1 gap-3 px-3 py-3 md:grid-cols-[minmax(0,30%)_minmax(0,35%)_minmax(0,35%)] md:items-start'
                      >
                        <div className='min-w-0'>
                          <p className='font-medium text-foreground'>{c.nombre}</p>
                          {c.nota && (
                            <p className='mt-0.5 text-xs text-muted-foreground'>{c.nota}</p>
                          )}
                        </div>

                        <div className='min-w-0 space-y-1.5 md:px-1'>
                          <p className='text-xs font-medium text-muted-foreground md:hidden'>
                            Valor / sublímite
                          </p>
                          <Textarea
                            name={`filas.${c.id}.valor`}
                            value={fila.valor}
                            onChange={formik.handleChange}
                            placeholder='Ej: Monto asegurado completo'
                            aria-label={`Valor ${c.nombre}`}
                            rows={2}
                            className={claseTextarea}
                          />
                        </div>

                        <div className='min-w-0 space-y-1.5 md:px-1'>
                          <p className='text-xs font-medium text-muted-foreground md:hidden'>
                            Deducible
                          </p>
                          <Textarea
                            name={`filas.${c.id}.deducible`}
                            value={fila.deducible}
                            onChange={formik.handleChange}
                            placeholder='Sin deducible / vacío'
                            aria-label={`Deducible ${c.nombre}`}
                            rows={2}
                            className={claseTextarea}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          <div className='flex shrink-0 justify-end gap-2'>
            <Button type='button' variant='outline' onClick={cerrarDialog}>
              Cancelar
            </Button>
            <Button
              type='submit'
              disabled={mutation.isPending || formik.isSubmitting || idProductoEfectivo == null || cargando}
            >
              {mutation.isPending || formik.isSubmitting ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
