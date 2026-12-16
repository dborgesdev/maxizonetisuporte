import { useSearchParams } from 'react-router-dom'
import { matches, type Catalog, type Material } from '../catalog'
import { Categories } from '../components/Categories'
import { InternalHero } from '../components/InternalHero'
import { filterOptions, LibraryFilters } from '../components/LibraryFilters'
import { LibraryResults } from '../components/LibraryResults'
import { libraryIntro } from '../site'

export function Library({ data, failed, retry, download }: { data?: Catalog; failed: boolean; retry: () => void; download: (material: Material) => void }) {
  const [params, setParams] = useSearchParams()
  const options = filterOptions(data, params.get('fabricante'))
  function updated(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value && !(key === 'ordem' && value === 'padrao')) next.set(key, value)
    else next.delete(key)
    if (key !== 'pagina') next.delete('pagina')
    if (key === 'fabricante' && value && next.has('modelo')) {
      const model = data?.models.find(item => item.slug === next.get('modelo'))
      const maker = data?.manufacturers.find(item => item.slug === value)
      if (model?.manufacturerId !== maker?.id) next.delete('modelo')
    }
    return next
  }
  const change = (key: string, value: string) => setParams(updated(key, value))
  return <>
    <InternalHero title={<>Biblioteca <span className="text-[#78afff]">técnica</span></>} description={libraryIntro} photo />
    <Categories categories={data?.categories ?? []} compact loading={!data && !failed} selected={params.get('especialidade')} href={slug => '/biblioteca?' + updated('especialidade', slug)} />
    <LibraryFilters params={params} options={options} change={change} />
    <LibraryResults materials={data && matches(data.materials, params)} options={options} params={params} failed={failed} retry={retry} change={change} download={download} />
  </>
}
