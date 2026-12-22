import { Download, Eye, FileText, Image, Play } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { types, type Material } from '../catalog'
import { card, lift, light, primary } from '../ui'

const icons = { pdf: FileText, image: Image, video: Play }
export function MaterialIcon({ type, size = 32 }: { type: Material['type']; size?: number }) {
  const Icon = icons[type]
  return <Icon size={size} aria-hidden="true" />
}
export function MaterialCard({ material, onDownload, compact = false }: { material: Material; onDownload: (material: Material) => void; compact?: boolean }) {
  const href = '/biblioteca/' + encodeURIComponent(material.slug)
  const [failedImage, setFailedImage] = useState<string>()
  const featured = material.featuredImage?.url !== failedImage ? material.featuredImage : null
  const fallback = material.file?.thumbnail || (material.type === 'image' ? material.file?.url : undefined)
  const image = featured?.url || fallback
  return <article className={card + ' ' + lift + ' flex min-w-0 flex-col overflow-hidden ' + (compact ? 'min-[430px]:flex-row' : '')}>
    <Link tabIndex={-1} aria-hidden="true" to={href} className={'relative grid place-items-center overflow-hidden ' + (image ? 'bg-cloud' : 'metal text-white') + (compact ? ' min-h-24 min-[430px]:w-[32%] min-[430px]:shrink-0' : ' aspect-video')}>
      {image ? <img key={image} src={image} srcSet={featured?.srcset}
        sizes={featured?.srcset ? '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw' : undefined}
        width={featured?.width || material.file?.width || 640} height={featured?.height || material.file?.height || 360}
        alt="" loading="lazy" className="absolute h-full w-full object-cover"
        onError={featured ? () => setFailedImage(featured.url) : undefined} /> : <span className={material.type === 'pdf' ? 'text-[#ff8b93]' : 'text-[#81b3ff]'}><MaterialIcon type={material.type} size={38} /></span>}
    </Link>
    <div className="flex min-w-0 flex-1 flex-col items-start gap-2 p-3">
      <span className={'rounded px-2 py-1 text-xs font-semibold ' + (material.type === 'pdf' ? 'bg-red-50 text-red-800' : 'bg-blue-50 text-blue-800')}>{types[material.type]}</span>
      <h3 className="text-lg leading-tight font-bold [overflow-wrap:anywhere]"><Link to={href} className="hover:text-electric-dark">{material.title}</Link></h3>
      <p className="text-xs text-muted">{[material.category.name, material.manufacturer?.name, material.model?.name].filter(Boolean).join(' · ')}</p>
      <div className="mt-auto flex w-full flex-wrap gap-2 pt-2">
        <Link to={href} className={light + ' flex-1 px-2'}>{material.type === 'video' ? <><Play size={15} /> Assistir</> : <><Eye size={15} /> Visualizar</>}</Link>
        {material.file && <button className={primary + ' flex-1 px-2'} onClick={() => onDownload(material)} aria-label={'Baixar ' + material.title}><Download size={15} /> Baixar</button>}
      </div>
    </div>
  </article>
}
