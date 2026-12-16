import { ArrowRight, Boxes } from 'lucide-react'
import { Link } from 'react-router-dom'
import { libraryHref, type Category } from '../catalog'
import { card, Heading, lift } from '../ui'

const illustrations = new Set(['alarmes-perimetral', 'cftv-cameras-ip', 'controle-acesso', 'carregadores-veiculares', 'automatizacao-portas', 'interfonia-telefonia', 'outros'])
export function Categories({ categories, compact = false, selected, href, loading = false }: { categories: Category[]; compact?: boolean; selected?: string | null; href?: (slug: string) => string; loading?: boolean }) {
  if (!categories.length && !loading) return null
  return <section className={'shell ' + (compact ? 'py-7' : 'py-9 lg:py-12')}>
    <Heading>{compact ? 'Explore por especialidade' : 'Especialidades'}</Heading>
    <p className="mt-2 text-sm text-muted">Acesse os materiais técnicos por área de atuação.</p>
    <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
      {loading && Array.from({ length: 7 }, (_, index) => <div key={index} aria-hidden="true" className={card + ' overflow-hidden'}><div className="aspect-[2/1] bg-cloud" /><div className="h-[54px] p-3"><div className="h-3 w-3/4 rounded bg-cloud" /></div></div>)}
      {categories.map(category => {
        const image = category.image || (illustrations.has(category.slug) ? '/images/categories/' + category.slug + '.webp' : undefined)
        return <Link to={href?.(category.slug) ?? libraryHref('especialidade', category.slug)} key={category.id} aria-current={selected === category.slug ? 'true' : undefined}
          className={card + ' ' + lift + ' group flex flex-col overflow-hidden bg-linear-to-br from-white to-cloud ' + (selected === category.slug ? 'border-electric ring-1 ring-electric' : '')}>
          <div className={'grid place-items-center overflow-hidden bg-cloud ' + (compact ? 'aspect-[2/1]' : 'aspect-[4/3]')}>
            {image ? <img src={image} alt="" width="640" height="480" loading="lazy" className={'h-full w-full ' + (compact ? 'object-contain' : 'object-cover')} /> : <Boxes className="text-electric-dark" size={36} />}
          </div>
          <div className={'flex flex-1 items-end justify-between gap-1.5 p-3 ' + (compact ? 'min-h-[54px]' : '')}><h3 className="self-start text-sm leading-tight font-bold">{category.name}</h3><ArrowRight size={17} className="shrink-0 text-electric-dark" /></div>
        </Link>
      })}
    </div>
  </section>
}
