import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize, Minus, Plus, Search } from 'lucide-react'
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl
const tool = 'inline-grid min-h-11 min-w-11 place-items-center rounded-md text-white hover:bg-steel disabled:opacity-40'

export default function PdfViewer({ url, title }: { url: string; title: string }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>()
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [width, setWidth] = useState(0)
  const [error, setError] = useState(false)
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const [searching, setSearching] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const viewer = useRef<HTMLElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const searchEpoch = useRef(0)
  useEffect(() => {
    const job = getDocument({ url, standardFontDataUrl: '/pdf-fonts/', cMapUrl: '/pdf-cmaps/', wasmUrl: '/pdf-wasm/', iccUrl: '/pdf-iccs/' })
    let active = true
    job.promise.then(document => { if (active) setPdf(document) }, () => { if (active) setError(true) })
    return () => { active = false; searchEpoch.current++; void job.destroy() }
  }, [url])
  useEffect(() => {
    const element = surface.current!
    const observer = new ResizeObserver(entries => setWidth(Math.floor(entries[0].contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!pdf || !width || !canvas.current) return
    const element = canvas.current
    let active = true
    let cancel: (() => void) | undefined
    pdf.getPage(page).then(documentPage => {
      if (!active) return
      const base = documentPage.getViewport({ scale: 1 })
      const viewport = documentPage.getViewport({ scale: Math.min((width - 24) / base.width, 1.5) * zoom })
      const density = Math.min(devicePixelRatio || 1, 2)
      element.width = Math.ceil(viewport.width * density)
      element.height = Math.ceil(viewport.height * density)
      element.style.width = Math.ceil(viewport.width) + 'px'
      element.style.height = Math.ceil(viewport.height) + 'px'
      const task = documentPage.render({ canvas: element, viewport, transform: [density, 0, 0, density, 0, 0] })
      cancel = () => task.cancel()
      return task.promise
    }).catch(() => { if (active) setError(true) })
    return () => { active = false; cancel?.() }
  }, [pdf, page, width, zoom])
  async function find() {
    if (!pdf || !query.trim()) return
    const epoch = ++searchEpoch.current
    setSearching(true)
    setMessage('Buscando…')
    const needle = query.trim().toLocaleLowerCase('pt-BR')
    try {
      for (let offset = 0; offset < pdf.numPages; offset++) {
        const number = ((page + offset) % pdf.numPages) + 1
        const item = await (await pdf.getPage(number)).getTextContent()
        if (epoch !== searchEpoch.current) return
        if (item.items.map(token => 'str' in token ? token.str : '').join(' ').toLocaleLowerCase('pt-BR').includes(needle)) {
          setPage(number)
          setMessage('Texto encontrado na página ' + number + '.')
          return
        }
      }
      setMessage('Texto não encontrado ou indisponível neste PDF.')
    } catch {
      if (epoch === searchEpoch.current) setMessage('A busca de texto está indisponível.')
    } finally {
      if (epoch === searchEpoch.current) setSearching(false)
    }
  }
  const move = (delta: number) => setPage(value => Math.min(pdf?.numPages ?? 1, Math.max(1, value + delta)))
  return <section ref={viewer} aria-label="Visualizador de PDF" className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-steel bg-night text-white fullscreen:h-dvh">
    <div className="flex flex-wrap items-center gap-1 border-b border-steel p-2">
      <span className="mr-auto max-w-full truncate px-1 text-xs" title={title}>{title}</span>
      <div className="flex flex-wrap items-center">
        <button className={tool} aria-label="Página anterior do PDF" disabled={page <= 1} onClick={() => move(-1)}><ChevronLeft size={18} /></button>
        <span className="text-xs" aria-live="polite">{page} / {pdf?.numPages ?? '–'}</span>
        <button className={tool} aria-label="Próxima página do PDF" disabled={!pdf || page >= pdf.numPages} onClick={() => move(1)}><ChevronRight size={18} /></button>
        <button className={tool} aria-label="Diminuir zoom" disabled={zoom <= 0.5} onClick={() => setZoom(value => value - .25)}><Minus size={17} /></button>
        <span className="text-xs">{Math.round(zoom * 100)}%</span>
        <button className={tool} aria-label="Aumentar zoom" disabled={zoom >= 3} onClick={() => setZoom(value => value + .25)}><Plus size={17} /></button>
        <button className={tool} aria-label="Alternar tela cheia" onClick={() => {
          const action = document.fullscreenElement ? document.exitFullscreen() : viewer.current?.requestFullscreen?.()
          void action?.catch(() => setMessage('Tela cheia indisponível neste navegador.'))
        }}><Maximize size={17} /></button>
      </div>
      <form className="flex w-full items-center gap-2" role="search" onSubmit={event => { event.preventDefault(); void find() }}>
        <input type="search" aria-label="Buscar texto no PDF" placeholder="Buscar texto no PDF" className="min-h-11 min-w-0 flex-1 rounded-md border border-steel px-3 text-sm" value={query} onChange={event => setQuery(event.target.value)} />
        <button className={tool} aria-label="Buscar no PDF" disabled={!pdf || searching || !query.trim()}><Search size={17} /></button>
      </form>
      {message && <p role="status" className="w-full px-2 text-xs text-silver">{message}</p>}
    </div>
    <div ref={surface} tabIndex={0} role="region" aria-label="Página do PDF" onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); move(event.key === 'ArrowLeft' ? -1 : 1) }
    }} className="h-[60vh] flex-1 overflow-auto bg-[#292e37] p-3 lg:h-[70vh] lg:min-h-[560px]">
      {error ? <p role="alert" className="p-3">Não foi possível visualizar este PDF.</p> : <>{!pdf && <p role="status" className="p-3">Carregando PDF…</p>}<canvas ref={canvas} aria-label={'Página ' + page + ' de ' + title} className="mx-auto block max-w-none bg-white shadow-lg" hidden={!pdf} /></>}
    </div>
  </section>
}
