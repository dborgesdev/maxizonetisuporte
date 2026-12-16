import { ArrowRight, CirclePlay, FolderOpen, Search } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { libraryHref } from '../catalog'
import { intro } from '../site'
import { dark, primary } from '../ui'

export function Hero() {
  const navigate = useNavigate()
  return <section className="metal relative overflow-hidden text-white md:min-h-[520px] lg:min-h-[540px]">
    <div className="shell relative z-1 flex min-h-[inherit] items-center">
      <div className="hero-entry w-full pt-9 pb-7 md:w-[53%] md:py-14 lg:w-[56%] lg:max-w-[650px]">
        <h1 className="text-[clamp(2.125rem,5vw,4rem)] leading-[1.06] font-bold tracking-[-0.055em]">Conhecimento técnico.<br /><span className="text-[#528fff]">Ao seu alcance.</span></h1>
        <p className="mt-4 max-w-[490px] text-base leading-relaxed text-silver sm:text-lg">{intro}</p>
        <form role="search" className="mt-7 flex max-w-[540px] gap-1 rounded-[10px] border border-steel bg-[#151c25] p-1" onSubmit={event => {
          event.preventDefault()
          const term = String(new FormData(event.currentTarget).get('q')).trim()
          navigate(libraryHref('q', term))
        }}>
          <label className="flex min-w-0 flex-1 items-center gap-2 pl-2"><Search className="shrink-0 text-silver" size={18} /><span className="sr-only">Buscar materiais</span><input name="q" type="search" className="min-h-11 w-full min-w-0 rounded bg-transparent text-sm placeholder:text-silver" placeholder="Busque por manuais, diagramas, modelos..." /></label>
          <button className={primary}>Buscar</button>
        </form>
        <div className="mt-4 flex flex-wrap gap-3"><Link className={primary + ' max-[390px]:w-full'} to="/biblioteca"><FolderOpen size={17} /> Explorar biblioteca <ArrowRight size={16} /></Link><Link className={dark + ' max-[390px]:w-full'} to="/#como-funciona"><CirclePlay size={17} /> Ver como funciona</Link></div>
      </div>
    </div>
    <div className="diagonal h-[220px] w-full md:absolute md:inset-y-0 md:right-0 md:h-full md:w-[46%] lg:w-[53%]">
      <img src="/images/hero-workbench.webp" alt="" fetchPriority="high" width="1600" height="1000" className="h-full w-full object-cover object-[60%_center]" />
    </div>
  </section>
}
