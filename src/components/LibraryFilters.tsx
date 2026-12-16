import { useState } from 'react'
import { Boxes, Building2, FileText, Filter, Search, Tag } from 'lucide-react'
import { filters, types, type Catalog } from '../catalog'
import { dark, primary } from '../ui'

export type FilterOptions = ReturnType<typeof filterOptions>
export function filterOptions(data?: Catalog, manufacturer?: string | null) {
  const parent = data?.manufacturers.find(term => term.slug === manufacturer)
  return [
    { key: filters[0], label: 'Especialidade', all: 'Todas as especialidades', items: data?.categories ?? [], Icon: Boxes },
    { key: filters[1], label: 'Fabricante', all: 'Todos os fabricantes', items: data?.manufacturers ?? [], Icon: Building2 },
    { key: filters[2], label: 'Modelo', all: 'Todos os modelos', items: data?.models.filter(model => !parent || model.manufacturerId === parent.id) ?? [], Icon: Tag },
    { key: filters[3], label: 'Tipo de material', all: 'Todos os tipos', items: Object.entries(types).map(([slug, name]) => ({ slug, name })), Icon: FileText },
  ]
}
export function LibraryFilters({ params, options, change }: { params: URLSearchParams; options: FilterOptions; change: (key: string, value: string) => void }) {
  const [open, setOpen] = useState(false)
  const query = params.get('q') ?? ''
  return <section aria-label="Busca e filtros" className="metal text-white"><div className="shell py-5">
    <form role="search" key={query} className="flex gap-2 rounded-xl border border-steel bg-[#19212c] p-1" onSubmit={event => {
      event.preventDefault()
      change('q', String(new FormData(event.currentTarget).get('q')).trim())
    }}>
      <label className="flex min-w-0 flex-1 items-center gap-2 px-2"><Search size={19} className="shrink-0 text-silver" /><span className="sr-only">Buscar materiais</span><input className="min-h-11 w-full min-w-0 rounded text-sm placeholder:text-silver" type="search" name="q" defaultValue={query} placeholder="Buscar materiais (ex.: manuais, diagramas, modelos...)" /></label>
      <button className={primary}>Buscar</button>
    </form>
    <button type="button" className={dark + ' mt-3 md:hidden'} aria-expanded={open} aria-controls="library-filters" onClick={() => setOpen(!open)}><Filter size={16} /> Filtros</button>
    <div id="library-filters" className={'mt-3 gap-3 md:grid md:grid-cols-2 xl:grid-cols-4 ' + (open ? 'grid' : 'hidden')}>
      {options.map(({ key, label, all, items, Icon }) => <div key={key} className="grid gap-1 text-sm"><label htmlFor={'filter-' + key} className="flex items-center gap-1.5"><Icon size={16} className="text-[#78afff]" />{label}</label><select id={'filter-' + key} className="min-h-11 w-full min-w-0 rounded-[10px] border border-[#566275] bg-[#1d2734] px-3 text-sm text-white" value={params.get(key) ?? ''} onChange={event => change(key, event.target.value)}><option value="">{all}</option>{items.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select></div>)}
    </div>
  </div></section>
}
