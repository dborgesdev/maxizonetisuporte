import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

export function Breadcrumb({ children, label = "Caminho" }: { children: ReactNode; label?: string }) {
  return <nav aria-label={label} className="flex flex-wrap items-center gap-2 text-xs"><Link to="/" className="hover:underline">Início</Link><ChevronRight size={13} aria-hidden="true" />{children}</nav>
}
export function InternalHero({ title, description, photo = false, detail = false }: { title: ReactNode; description?: string; photo?: boolean; detail?: boolean }) {
  return <section className={'metal relative flex items-center overflow-hidden text-white ' + (detail ? 'min-h-[160px] md:min-h-[210px]' : 'min-h-[190px] md:min-h-[280px]')}>
    <div className="shell relative z-1 py-8">
      <Breadcrumb label={detail ? "Caminho da biblioteca" : undefined}>{detail ? <Link to="/biblioteca" className="hover:underline">Biblioteca</Link> : <span aria-current="page">{photo ? 'Biblioteca' : title}</span>}</Breadcrumb>
      {detail ? <p className="mt-4 font-display text-3xl leading-tight font-bold md:text-4xl">{title}</p> : <h1 className="mt-4 text-[clamp(2.125rem,4vw,3rem)] leading-tight font-bold tracking-tight">{title}</h1>}
      {description && <p className="mt-2 max-w-md md:max-w-[46%] lg:max-w-md text-sm text-silver md:text-base">{description}</p>}
    </div>
    {photo && <div className="diagonal absolute inset-y-0 right-0 hidden w-[45%] md:block lg:w-[51%]"><img src={'/images/' + (detail ? 'about' : 'hero') + '-workbench.webp'} width="1600" height="1000" alt="" className="h-full w-full object-cover object-[60%_54%]" /></div>}
  </section>
}
