import { ArrowRight, Download, Layers, Monitor } from 'lucide-react'
import { card } from '../ui'

const steps = [
  { Icon: Layers, title: 'Explore a categoria', text: 'Navegue pelas especialidades e escolha a área do seu interesse.' },
  { Icon: Monitor, title: 'Visualize o material', text: 'Acesse manuais, diagramas, guias, imagens e vídeos técnicos.' },
  { Icon: Download, title: 'Faça o download', text: 'Informe seu nome e e-mail para baixar o material.' },
]
export function HowItWorks() {
  return <section id="como-funciona" className="border-y border-line bg-[#f0f4fb] py-9 lg:py-12">
    <div className="shell">
      <h2 className="text-center text-[clamp(1.65rem,3vw,2.25rem)] leading-tight font-bold">Como <span className="text-electric-dark">funciona</span> o portal?</h2>
      <p className="mt-2 text-center text-sm text-muted">Em poucos passos, você encontra e acessa o material técnico que precisa.</p>
      <ol className="mt-7 grid gap-6 md:grid-cols-3">
        {steps.map(({ Icon, title, text }, index) => <li key={title} className={card + ' relative flex items-start gap-4 p-5'}>
          <Icon size={36} className="mt-3 shrink-0 text-electric-dark" />
          <div><span className="inline-grid size-6 place-items-center rounded-full bg-electric text-xs font-bold text-white">{index + 1}</span><h3 className="mt-1 text-lg font-bold">{title}</h3><p className="mt-1 text-sm text-muted">{text}</p></div>
          {index < 2 && <ArrowRight aria-hidden="true" size={17} className="absolute top-1/2 -right-[21px] hidden -translate-y-1/2 text-electric-dark md:block" />}
        </li>)}
      </ol>
    </div>
  </section>
}
