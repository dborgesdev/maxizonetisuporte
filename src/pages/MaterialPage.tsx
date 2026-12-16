import type { Catalog, Material } from '../catalog'
import { matches } from '../catalog'
import { InternalHero } from '../components/InternalHero'
import { MaterialHeading, MaterialInfo, Related } from '../components/MaterialDetails'
import { MaterialViewer } from '../components/MaterialViewer'
import { libraryIntro } from '../site'
import { Status } from '../ui'
import { NotFound } from './TextPages'

export function MaterialPage({ material, data, failed, retry, download }: { material?: Material; data?: Catalog; failed: boolean; retry: () => void; download: (material: Material) => void }) {
  if (!data) return <><InternalHero title="Biblioteca técnica" description={libraryIntro} photo detail /><div className="shell min-h-screen py-8"><Status failed={failed} retry={retry} /></div></>
  if (!material) return <NotFound />
  const related = matches(data.materials, new URLSearchParams({ especialidade: material.category.slug }))
    .filter(item => item.id !== material.id)
    .sort((a, b) => Number(!!material.model && b.model?.id === material.model.id) - Number(!!material.model && a.model?.id === material.model.id))
    .slice(0, 4)
  return <><InternalHero title="Biblioteca técnica" description={libraryIntro} photo detail />
    <MaterialHeading material={material} />
    <div className="shell grid gap-5 py-7 lg:grid-cols-[minmax(0,1fr)_minmax(275px,30%)] lg:py-10">
      <div className="lg:col-start-2 lg:row-start-1"><MaterialInfo material={material} download={download} /></div>
      <div className="min-w-0 lg:col-start-1 lg:row-start-1"><MaterialViewer key={material.id} material={material} /></div>
    </div>
    <Related materials={related} download={download} />
  </>
}
