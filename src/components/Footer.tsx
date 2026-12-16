import { ExternalLink, Mail, MapPin, Phone, FolderOpen, History, CircleHelp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { institutional, navigation } from '../site'
import { dark } from '../ui'
import { Brand } from './Header'

export function Footer() {
  const shortcuts = [
    { text: 'Explorar biblioteca', url: '/biblioteca', Icon: FolderOpen },
    { text: 'Materiais mais recentes', url: '/biblioteca?ordem=recentes', Icon: History },
    { text: 'Como funciona', url: '/#como-funciona', Icon: CircleHelp },
  ]
  return <footer className="metal text-white">
    <div className="shell grid gap-7 py-9 text-sm sm:grid-cols-2 lg:grid-cols-[1.2fr_.7fr_1fr_1.2fr]">
      <div><Brand /><a href={institutional} className={dark + ' mt-4'}><ExternalLink size={16} /> Site institucional</a></div>
      <div><h2 className="mb-2 text-base font-bold">Navegação</h2>{navigation.map(item => <Link className="block py-1.5 text-silver hover:text-white" to={item.to} key={item.to}>{item.label}</Link>)}</div>
      <div><h2 className="mb-2 text-base font-bold">Acesso rápido</h2>{shortcuts.map(({ text, url, Icon }) => <Link to={url} key={url} className="flex items-center gap-2 py-1.5 text-silver hover:text-white"><Icon size={16} />{text}</Link>)}</div>
      <div><h2 className="mb-2 text-base font-bold">Contato</h2>
        <a href="tel:+5511995793006" className="flex items-center gap-2 py-1.5 text-silver hover:text-white"><Phone size={16} /> (11) 99579-3006</a>
        <a href="mailto:maxizoneti@gmail.com" className="flex items-center gap-2 py-1.5 text-silver hover:text-white"><Mail size={16} /> maxizoneti@gmail.com</a>
        <p className="flex items-start gap-2 py-1.5 text-silver"><MapPin className="shrink-0" size={16} /> Rua Pedro Ladislau de Almeida, 254, São Paulo/SP</p>
      </div>
    </div>
    <div className="border-t border-steel"><div className="shell flex flex-wrap justify-between gap-3 py-4 text-xs text-silver">
      <p>© {new Date().getFullYear()} Maxizoneti. Todos os direitos reservados.</p>
      <Link to="/politica-de-privacidade" className="hover:text-white">Política de Privacidade</Link>
      <a href="https://smartlocal.com.br" target="_blank" rel="noopener noreferrer" className="hover:text-white">Desenvolvido por Douglas Borges - Smart Local</a>
    </div></div>
    <div className="signature h-0.5" />
  </footer>
}
