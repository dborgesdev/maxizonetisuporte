import { Download, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { libraryHref, types, type Material } from '../catalog'
import { card, Heading, primary } from '../ui'
import { Breadcrumb } from './InternalHero'
import { MaterialCard, MaterialIcon } from './MaterialCard'

export function MaterialHeading({ material }: { material: Material }) {
  return <section className="border-b border-line bg-linear-to-r from-ice to-[#eaf1fe]">
    <div className="shell py-6 md:py-9">
      <Breadcrumb><Link className="hover:underline" to="/biblioteca">Biblioteca</Link><ChevronRight size={13} /><Link className="hover:underline" to={libraryHref('especialidade', material.category.slug)}>{material.category.name}</Link><ChevronRight size={13} /><span aria-current="page">{material.title}</span></Breadcrumb>
      <div className="mt-5 flex items-start gap-3 sm:gap-5">
        <div className="metal grid size-12 shrink-0 place-items-center rounded-lg text-white sm:size-16"><MaterialIcon type={material.type} /></div>
        <div><h1 className="text-[clamp(2rem,4vw,3rem)] leading-[1.1] font-bold tracking-tight [overflow-wrap:anywhere]">{material.title}</h1>
          <ul className="mt-3 flex flex-wrap gap-2">{[types[material.type], material.category.name, material.manufacturer?.name, material.model?.name].filter(Boolean).map((text, index) => <li className="rounded-md border border-line bg-white px-2 py-1 text-xs text-muted" key={index}>{text}</li>)}</ul>
          {material.description && <p className="mt-3 max-w-3xl whitespace-pre-line text-muted">{material.description}</p>}</div>
      </div>
    </div>
  </section>
}
export function MaterialInfo({ material, download }: { material: Material; download: (material: Material) => void }) {
  const facts = [
    ['Especialidade', material.category.name], ['Fabricante', material.manufacturer?.name], ['Modelo', material.model?.name],
    ['Tipo de material', types[material.type]],
    ['Data de cadastro', new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(new Date(material.publishedAt))],
  ]
  return <aside className={card + ' self-start bg-linear-to-br from-white to-cloud p-5'}>
    <h2 className="text-xl font-bold">Informações do material</h2>
    <dl className="mt-3 grid grid-cols-2 gap-x-4 lg:grid-cols-1">
      {facts.map(([label, value]) => value && <div key={label} className="border-b border-line py-2.5"><dt className="text-xs font-bold text-electric-dark">{label}</dt><dd className="text-sm break-words">{value}</dd></div>)}
    </dl>
    {material.file && <button className={primary + ' mt-5 w-full'} onClick={() => download(material)}><Download size={18} /> Baixar material</button>}
  </aside>
}
export function Related({ materials, download }: { materials: Material[]; download: (material: Material) => void }) {
  if (!materials.length) return null
  return <section className="shell pb-9 lg:pb-12"><Heading>Materiais relacionados</Heading>
    <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{materials.map(material => <MaterialCard key={material.id} material={material} onDownload={download} />)}</div>
  </section>
}
