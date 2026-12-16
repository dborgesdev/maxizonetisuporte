import { lazy, Suspense, useRef, useState } from 'react'
import { ExternalLink, Maximize, Play, ZoomIn, ZoomOut } from 'lucide-react'
import type { Material } from '../catalog'
import { dark, primary } from '../ui'

const PdfViewer = lazy(() => import('./PdfViewer'))
export function MaterialViewer({ material }: { material: Material }) {
  const [playing, setPlaying] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [imageError, setImageError] = useState(false)
  const [fullscreenError, setFullscreenError] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const { file, youtube, title } = material
  if (material.type === 'pdf' && file) {
    return <Suspense fallback={<p role="status" className="min-h-[60vh] rounded-xl bg-night p-6 text-white lg:min-h-[70vh]">Carregando visualizador…</p>}><PdfViewer url={file.url} title={title} /></Suspense>
  }
  if (material.type === 'image' && file) {
    return <section ref={panel} aria-label="Visualizador de imagem" className="overflow-hidden rounded-xl bg-night text-white">
      <div className="flex flex-wrap gap-2 p-2">
        <button onClick={() => setZoom(!zoom)} className={dark}>{zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />}{zoom ? 'Reduzir imagem' : 'Ampliar imagem'}</button>
        <button onClick={() => {
          const action = document.fullscreenElement ? document.exitFullscreen() : panel.current?.requestFullscreen?.()
          if (!action) setFullscreenError(true)
          void action?.catch(() => setFullscreenError(true))
        }} className={dark}><Maximize size={18} /> Tela cheia</button>
      </div>
      {fullscreenError && <p role="status" className="px-3 text-sm">Tela cheia indisponível neste navegador.</p>}
      {imageError ? <p role="alert" className="p-5">Não foi possível visualizar esta imagem.</p> : <div tabIndex={0} aria-label="Área da imagem" role="region" className="max-h-[70vh] overflow-auto bg-[#282e38] p-3 fullscreen:max-h-none">
        <img src={file.url} alt={file.alt || title} width={file.width} height={file.height} onError={() => setImageError(true)} className={'mx-auto h-auto ' + (zoom ? 'w-[175%] max-w-none' : 'max-w-full')} />
      </div>}
    </section>
  }
  if (youtube) {
    return <section aria-label="Visualizador de vídeo" className="rounded-xl bg-night p-3 text-white sm:p-5">
      <div className={'relative mx-auto grid place-items-center overflow-hidden rounded-lg bg-graphite ' + (youtube.isShort ? 'aspect-[9/16] max-w-[min(100%,420px,42vh)]' : 'aspect-video')}>
        {playing ? <iframe className="absolute inset-0 size-full" title={title}
          src={'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(youtube.id) + '?autoplay=1'} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; autoplay; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          : <button className={primary} onClick={() => setPlaying(true)}><Play size={18} /> Assistir ao vídeo</button>}
      </div>
      <a href={youtube.url} target="_blank" rel="noopener noreferrer" className={dark + ' mt-3'}><ExternalLink size={16} /> Assistir no YouTube</a>
    </section>
  }
  return <p role="status" className="rounded-xl bg-cloud p-5">Visualização indisponível.</p>
}
