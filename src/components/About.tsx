import { FileCheck2, Layers, Wrench } from 'lucide-react'
import { Heading } from '../ui'

export function About() {
  const points = [
    { Icon: FileCheck2, text: 'Materiais organizados' },
    { Icon: Layers, text: 'Organização por especialidades' },
    { Icon: Wrench, text: 'Feito para o dia a dia do instalador' },
  ]
  return <section id="sobre" className="metal relative overflow-hidden text-white">
    <div className="shell relative z-1"><div className="py-9 md:w-[59%] md:py-12">
      <Heading>Sobre o Suporte Técnico Maxizoneti</Heading>
      <p className="mt-4 max-w-lg leading-relaxed text-silver">O Suporte Técnico Maxizoneti reúne manuais, diagramas, guias e vídeos para apoiar instaladores de sistemas de segurança.</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-3">{points.map(({ Icon, text }) => <li key={text} className="flex items-center gap-2 text-sm"><Icon size={22} className="shrink-0 text-accent" />{text}</li>)}</ul>
    </div></div>
    <div className="diagonal h-48 md:absolute md:inset-y-0 md:right-0 md:h-full md:w-[42%]"><img src="/images/about-workbench.webp" alt="" width="1200" height="800" loading="lazy" className="h-full w-full object-cover" /></div>
  </section>
}
