import { useRef, useState } from 'react'
import { ExternalLink, Menu, X } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { institutional, navigation } from '../site'
import { dark } from '../ui'

export function Brand() {
  return <Link to="/" className="flex min-w-0 items-center gap-3 text-white">
    <img src="/brand/logo-maxizoneti.webp" alt="Maxizoneti" className="w-[110px] sm:w-38" />
    <span className="border-l border-steel pl-3 font-display text-xs leading-tight font-bold sm:text-base">
      Suporte Técnico<span className="block text-[10px] font-normal text-silver sm:text-xs">Biblioteca Técnica</span>
    </span>
  </Link>
}
export function Header() {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  return <header className="metal sticky top-0 z-20 border-b border-steel text-white">
    <div className="shell flex h-16 items-center justify-between gap-2 lg:h-20">
      <Brand />
      <nav aria-label="Navegação principal" className="hidden h-full items-center gap-5 lg:flex xl:gap-8">
        {navigation.map(item => <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => 'flex h-full items-center border-b-2 px-1 text-sm font-semibold transition-colors hover:text-[#78afff] ' + ((item.to.includes('#') ? location.hash === item.to.slice(1) : isActive && (item.to !== '/' || !location.hash)) ? 'border-electric text-[#78afff]' : 'border-transparent')}>{item.label}</NavLink>)}
      </nav>
      <div className="hidden lg:block"><a href={institutional} className={dark}><ExternalLink size={16} /> Site institucional</a></div>
      <button ref={toggle} type="button" aria-label={open ? 'Fechar menu' : 'Abrir menu'} aria-expanded={open} aria-controls="menu-mobile" onClick={() => setOpen(!open)} className={dark + ' px-2.5 lg:hidden'}>{open ? <X size={22} /> : <Menu size={22} />}</button>
    </div>
    <nav id="menu-mobile" aria-label="Navegação móvel" hidden={!open} className="menu-entry shell border-t border-steel py-3 lg:hidden" onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus() } }}>
      {navigation.map(item => <Link onClick={() => setOpen(false)} className="flex min-h-11 items-center text-sm" key={item.to} to={item.to}>{item.label}</Link>)}
      <a href={institutional} className={dark}><ExternalLink size={16} /> Site institucional</a>
    </nav>
  </header>
}
