import { MessageCircle, ArrowUpRight } from 'lucide-react'
import { whatsapp } from '../site'
import { light } from '../ui'

export function Contact() {
  return <section id="contato" className="contact-band text-white">
    <div className="shell flex flex-col justify-center gap-4 py-6 sm:flex-row sm:items-center lg:gap-10">
      <div className="flex items-center gap-4"><MessageCircle aria-hidden="true" size={43} className="shrink-0" />
        <div><h2 className="text-xl leading-tight font-bold sm:text-2xl">Precisa de suporte ou mais informações?</h2><p className="text-sm text-blue-50">Fale com a Maxizoneti pelo WhatsApp.</p></div>
      </div>
      <a className={light + ' shrink-0 text-electric-dark'} href={whatsapp}>Chamar no WhatsApp <ArrowUpRight size={16} /></a>
    </div>
  </section>
}
