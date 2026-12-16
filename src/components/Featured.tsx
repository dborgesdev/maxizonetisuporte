import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { matches, type Material } from '../catalog'
import { Heading, Status } from '../ui'
import { MaterialCard } from './MaterialCard'

export function Featured({ materials, failed, retry, onDownload }: { materials?: Material[]; failed: boolean; retry: () => void; onDownload: (material: Material) => void }) {
  const latest = materials && matches(materials, new URLSearchParams('ordem=recentes')).slice(0, 3)
  return <section className="shell py-9 lg:py-12">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><Heading>Materiais em destaque</Heading><p className="mt-2 text-sm text-muted">Confira os materiais técnicos mais recentes adicionados à biblioteca.</p></div>
      <Link to="/biblioteca" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-electric-dark">Ver todos os materiais <ArrowRight size={16} /></Link>
    </div>
    <div className="mt-4">
      {!latest ? <Status failed={failed} retry={retry} /> : latest.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{latest.map(material => <MaterialCard key={material.id} material={material} compact onDownload={onDownload} />)}</div> : <p className="rounded-xl border border-line p-5 text-muted">Nenhum material publicado ainda.</p>}
    </div>
  </section>
}
