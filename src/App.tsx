import { useEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { useCatalog } from './api'
import type { Material } from './catalog'
import { Contact } from './components/Contact'
import { DownloadDialog } from './components/DownloadDialog'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { Home } from './pages/Home'
import { Library } from './pages/Library'
import { MaterialPage } from './pages/MaterialPage'
import { NotFound, Privacy } from './pages/TextPages'
import { intro, libraryIntro, origin } from './site'

export function App() {
  const { pathname, search, hash } = useLocation()
  const catalog = useCatalog(pathname)
  const [selected, download] = useState<Material | null>(null)
  const detail = pathname.match(/^\/biblioteca\/([^/]+)\/?$/)
  const material = detail ? catalog.data?.materials.find(item => encodeURIComponent(item.slug) === detail[1] || item.slug === detail[1]) : undefined
  const home = pathname === '/'
  const library = /^\/biblioteca\/?$/.test(pathname)
  const privacy = /^\/politica-de-privacidade\/?$/.test(pathname)
  const title = home ? 'Maxizoneti Suporte Técnico | Biblioteca de manuais e esquemas'
    : (library || (detail && !catalog.data) ? 'Biblioteca técnica' : privacy ? 'Política de Privacidade' : material?.title || 'Página não encontrada') + ' | Maxizoneti Suporte'
  const description = home ? intro : library ? libraryIntro : material ? material.description || material.title + ' na biblioteca técnica Maxizoneti.' : privacy ? 'Como a Maxizoneti trata os dados das solicitações de download.' : 'Consulte a biblioteca técnica Maxizoneti.'
  const canonical = origin + (material ? '/biblioteca/' + encodeURIComponent(material.slug) : library ? '/biblioteca' : pathname)
  const noindex = import.meta.env.DEV || privacy || (!home && !library && !material) || !!(library && search)
  useEffect(() => {
    document.title = title
    document.querySelector('link[rel=canonical]')?.setAttribute('href', canonical)
    const meta = (key: string, value: string, attribute = 'name') => {
      let element = document.head.querySelector('meta[' + attribute + '="' + key + '"]')
      if (!element) { element = document.createElement('meta'); element.setAttribute(attribute, key); document.head.append(element) }
      element.setAttribute('content', value)
    }
    meta('description', description)
    meta('robots', noindex ? 'noindex, follow' : 'index, follow')
    meta('og:title', title, 'property')
    meta('og:description', description, 'property')
    meta('og:url', canonical, 'property')
    meta('twitter:title', title)
    meta('twitter:description', description)
    meta('twitter:image', origin + '/images/og-maxizoneti.jpg')
  }, [canonical, description, noindex, title])
  useEffect(() => {
    if (!hash) { window.scrollTo({ top: 0, behavior: 'instant' }); return }
    const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView())
    return () => cancelAnimationFrame(frame)
  }, [pathname, hash])
  const props = { ...catalog, download }
  return <>
    <a href="#conteudo" className="sr-only z-50 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:rounded focus:bg-white focus:p-3">Pular para o conteúdo</a>
    <Header />
    <main id="conteudo" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Home {...props} />} />
        <Route path="/biblioteca" element={<Library {...props} />} />
        <Route path="/biblioteca/:slug" element={<MaterialPage {...props} material={material} />} />
        <Route path="/politica-de-privacidade" element={<Privacy />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Contact />
    </main>
    <Footer />
    {selected && <DownloadDialog material={selected} close={() => download(null)} />}
  </>
}
