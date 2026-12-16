import { FileText, Search, Download, Headphones } from 'lucide-react'

const benefits = [
  { Icon: FileText, title: 'Materiais técnicos completos', text: 'Manuais, esquemas, fotos e vídeos.' },
  { Icon: Search, title: 'Busca rápida e filtros', text: 'Encontre o material certo com facilidade.' },
  { Icon: Download, title: 'Download de fácil acesso', text: 'Baixe os materiais gratuitamente.' },
  { Icon: Headphones, title: 'Suporte para instaladores', text: 'Conteúdo pensado para o dia a dia da instalação.' },
]
export function Benefits() {
  return <section aria-label="Benefícios da biblioteca" className="metal text-white">
    <div className="shell grid gap-y-4 py-6 min-[360px]:grid-cols-2 lg:grid-cols-4">
      {benefits.map(({ Icon, title, text }) => <div key={title} className="flex items-center gap-3 px-1 min-[360px]:px-2 lg:border-l lg:border-steel lg:px-4 lg:first:border-l-0 lg:first:pl-0"><Icon aria-hidden="true" size={32} className="shrink-0 text-accent" /><div><h2 className="text-sm leading-tight font-bold">{title}</h2><p className="mt-1 text-xs text-silver">{text}</p></div></div>)}
    </div><div className="signature h-1" />
  </section>
}
