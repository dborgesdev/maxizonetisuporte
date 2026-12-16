import { useEffect, useState } from 'react'
import type { Catalog } from './catalog'

const wp = import.meta.env.VITE_WP_BASE_URL || '/app'
function endpoint(route: string, params = new URLSearchParams()) {
  const path = '/maxizoneti/v1/' + route
  if (import.meta.env.VITE_WP_QUERY_REST === '1') {
    params.set('rest_route', path)
    return wp + '/index.php?' + params
  }
  return wp + '/wp-json' + path + (params.size ? '?' + params : '')
}
async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000), ...init })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || 'Não foi possível concluir a solicitação.')
  return data
}
let pending: Promise<Catalog> | undefined
let cached: Catalog | undefined
let expires = 0
function load() {
  if (cached && Date.now() < expires) return Promise.resolve(cached)
  pending ??= (async () => {
    const first = await request<Catalog>(endpoint('catalog'))
    const remaining = await Promise.all(Array.from({ length: first.pages - 1 }, (_, index) =>
      request<Catalog>(endpoint('catalog', new URLSearchParams({ page: String(index + 2) })))))
    const materials = new Map([first, ...remaining].flatMap(page => page.materials).map(material => [material.id, material]))
    cached = { ...first, materials: [...materials.values()] }
    expires = Date.now() + 60_000
    return cached
  })().finally(() => { pending = undefined })
  return pending
}
export function useCatalog(path: string) {
  const [data, setData] = useState(cached)
  const [failed, setFailed] = useState(false)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    let active = true
    load().then(
      result => { if (active) { setData(result); setFailed(false) } },
      () => { if (active) setFailed(true) },
    )
    return () => { active = false }
  }, [path, attempt])
  return { data, failed, retry: () => { setFailed(false); retry(value => value + 1) } }
}
export async function downloadMaterial(materialId: number, name: string, email: string, requestId: string) {
  const result = await request<{ url: string }>(endpoint('downloads'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ materialId, name, email, requestId }),
    cache: 'no-store',
  })
  const url = new URL(result.url, location.href)
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('O arquivo está indisponível.')
  const link = document.createElement('a')
  link.href = url.href
  link.download = ''
  document.body.append(link)
  link.click()
  link.remove()
}
