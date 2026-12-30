'use client'

import { Button } from '@/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/dialog'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/select'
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

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open) cerrarDialog()
      }}
    >
      <DialogContent className='max-w-5xl'>
        <DialogTitle>Coberturas y deducibles</DialogTitle>
        <DialogDescription>
          Define las coberturas y deducibles de <span className='font-medium'>{company.nombre}</span> por producto.
          Deja el valor vacío para no configurar una cobertura.
        </DialogDescription>

        <form onSubmit={formik.handleSubmit} className='space-y-4'>
          <div className='max-w-sm space-y-2'>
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

          <div className='max-h-[55vh] overflow-auto rounded-md border border-border'>
            <table className='w-full text-sm'>
              <thead className='sticky top-0 bg-muted/60'>
                <tr className='border-b border-border'>
                  <th className='w-[34%] px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground'>
                    Cobertura
                  </th>
                  <th className='w-[33%] px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground'>
                    Valor / sublímite
                  </th>
                  <th className='w-[33%] px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground'>
                    Deducible
                  </th>
                </tr>
              </thead>
              <tbody>
                {cargando && (
                  <tr>
                    <td colSpan={3} className='px-3 py-6 text-center text-sm text-muted-foreground'>
                      Cargando...
                    </td>
                  </tr>
                )}
                {!cargando && conceptos.length === 0 && (
                  <tr>
                    <td colSpan={3} className='px-3 py-6 text-center text-sm text-muted-foreground'>
                      No hay conceptos de cobertura configurados.
                    </td>
                  </tr>
                )}
                {!cargando && conceptos.map(c => {
                  const fila = formik.values.filas[c.id] ?? { valor: '', deducible: '' }
                  return (
                    <tr key={c.id} className='border-b border-border/50 last:border-b-0 align-top'>
                      <td className='px-3 py-2'>
                        <p className='font-medium text-foreground'>{c.nombre}</p>
                        {c.nota && (
                          <p className='mt-0.5 text-xs text-muted-foreground'>{c.nota}</p>
                        )}
                      </td>
                      <td className='px-3 py-2'>
                        <Input
                          name={`filas.${c.id}.valor`}
                          value={fila.valor}
                          onChange={formik.handleChange}
                          placeholder='Ej: Monto asegurado completo'
                          aria-label={`Valor ${c.nombre}`}
                        />
                      </td>
                      <td className='px-3 py-2'>
                        <Input
                          name={`filas.${c.id}.deducible`}
                          value={fila.deducible}
                          onChange={formik.handleChange}
                          placeholder='Sin deducible / vacío'
                          aria-label={`Deducible ${c.nombre}`}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className='flex justify-end gap-2'>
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
