import { ChevronLeft, ChevronRight, Filter, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { sorts, type Material } from '../catalog'
import { card, control, Heading, light, Status } from '../ui'
import type { FilterOptions } from './LibraryFilters'
import { MaterialCard } from './MaterialCard'

type Props = {
  materials?: Material[]; options: FilterOptions; params: URLSearchParams; failed: boolean
  retry: () => void; change: (key: string, value: string) => void; download: (material: Material) => void
}
export function LibraryResults({ materials, options, params, failed, retry, change, download }: Props) {
  const pages = Math.max(1, Math.ceil((materials?.length ?? 0) / 12))
  const requested = Number(params.get('pagina'))
  const page = Number.isSafeInteger(requested) ? Math.min(pages, Math.max(1, requested)) : 1
  const current = materials?.slice((page - 1) * 12, page * 12)
  const active: { key: string; name: string }[] = options.flatMap(({ key, items }) => {
    const value = params.get(key)
    return value ? [{ key, name: items.find(item => item.slug === value)?.name ?? value }] : []
  })
  if (params.get('q')) active.unshift({ key: 'q', name: params.get('q')! })
  return <section className="shell grid min-h-[55vh] gap-5 py-8 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)]">
    <aside className={card + ' hidden self-start p-4 lg:block'} aria-label="Refinar resultados">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Filter size={18} className="text-electric-dark" /> Filtros</h2>
      {options.map(({ key, label, all, items, Icon }) => <details open key={key} className="mt-3 border-t border-line pt-3">
        <summary className="cursor-pointer text-sm font-semibold"><Icon size={16} className="mr-2 inline text-electric-dark" />{label}</summary>
        <fieldset className="mt-1 grid text-sm"><legend className="sr-only">{label}</legend>
          {[{ slug: '', name: all }, ...items].map(item => <label key={item.slug} className="flex min-h-9 items-center gap-2"><input type="radio" name={'sidebar-' + key} checked={(params.get(key) ?? '') === item.slug} onChange={() => change(key, item.slug)} className="accent-electric" />{item.name}</label>)}
        </fieldset>
      </details>)}
    </aside>
    <div className="min-w-0">
      <Heading>Materiais da biblioteca</Heading>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted">{materials ? new Intl.NumberFormat('pt-BR').format(materials.length) + (materials.length === 1 ? ' material' : ' materiais') : ''}</p>
        <label className="flex w-full items-center gap-2 text-sm sm:w-auto"><span className="shrink-0">Ordenar por</span><select className={control} value={params.get('ordem') ?? 'padrao'} onChange={event => change('ordem', event.target.value)}>{Object.entries(sorts).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      </div>
      {active.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2">{active.map(({ key, name }) => <button key={key} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg bg-blue-50 px-3 text-sm break-all text-blue-900" onClick={() => change(key, '')} aria-label={'Remover filtro ' + name}>{name} <X size={14} className="shrink-0" /></button>)}<Link to="/biblioteca" className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-electric-dark">Limpar filtros</Link></div>}
      <div className="mt-4">
        {!current ? <Status failed={failed} retry={retry} /> : current.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{current.map(material => <MaterialCard material={material} key={material.id} onDownload={download} />)}</div> : <p className={card + ' p-6 text-muted'}>Nenhum material encontrado. Tente alterar os filtros.</p>}
      </div>
      {pages > 1 && <nav aria-label="Paginação" className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <button className={light + ' px-3 disabled:opacity-50'} disabled={page === 1} onClick={() => change('pagina', String(page - 1))} aria-label="Página anterior"><ChevronLeft size={19} /></button>
        {Array.from({ length: pages }, (_, index) => index + 1).filter(number => pages <= 7 || number === 1 || number === pages || Math.abs(page - number) <= 2).map(number => <button key={number} aria-current={number === page ? 'page' : undefined} aria-label={'Página ' + number} className={light + ' px-3 aria-[current=page]:border-electric aria-[current=page]:bg-electric aria-[current=page]:text-white'} onClick={() => change('pagina', String(number))}>{number}</button>)}
        <button className={light + ' px-3 disabled:opacity-50'} disabled={page === pages} onClick={() => change('pagina', String(page + 1))} aria-label="Próxima página"><ChevronRight size={19} /></button>
      </nav>}
    </div>
  </section>
}
