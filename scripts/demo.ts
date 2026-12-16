import { createReadStream, existsSync, statSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Catalog, Material } from '../src/catalog'

const categories = [
  ['alarmes-perimetral', 'Alarmes e Perimetral'], ['cftv-cameras-ip', 'CFTV e Câmeras IP'],
  ['controle-acesso', 'Controle de Acesso'], ['carregadores-veiculares', 'Carregadores Veiculares'],
  ['automatizacao-portas', 'Automatização de Portas'], ['interfonia-telefonia', 'Interfonia e Telefonia'], ['outros', 'Outros'],
].map(([slug, name], order) => ({ id: order + 1, slug, name, order }))
const manufacturers = ['Ipec', 'JFL Alarmes', 'Intelbras'].map((name, index) => ({ id: index + 1, name, slug: name.toLowerCase().replace(' ', '-') }))
const models = [
  ['f5000-dual', 'F5000 Dual', 1], ['power-512-plus', 'POWER 512 PLUS', 2],
  ['eve-0074b-0220b', 'EVE 0074B / EVE 0220B', 3], ['fa-1250s', 'FA 1250S', 3],
].map(([slug, name, manufacturerId], index) => ({ id: index + 1, slug: String(slug), name: String(name), manufacturerId: Number(manufacturerId) }))
const pdfs = [
  ['Fonte Carregadora Ipec 5A dual_watermark.pdf', 'Fonte Controladora F5000 Dual', 2],
  ['Manual-Power-512-Plus_watermark.pdf', 'Manual do usuário POWER 512 PLUS', 0],
  ['Manual_EVE_0074B_0220B_03-23_0_watermark.pdf', 'Manual do usuário EVE 0074B e EVE 0220B', 3],
  ['Manual_FA1250S_01-25_site (3)_watermark.pdf', 'Manual do usuário FA 1250S', 2],
] as const
const image = 'public/images/categories/controle-acesso.webp'
const base = { description: '', publishedAt: '2026-12-15T12:00:00Z', youtube: null }
const materials: Material[] = []
const files = new Map<number, string>()
pdfs.forEach(([name, title, category], index) => {
  const path = 'pdfs/' + name
  if (!existsSync(path)) return
  const model = models[index]
  files.set(model.id, path)
  materials.push({ ...base, id: model.id, slug: model.slug, title, type: 'pdf', order: index, category: categories[category],
    model, manufacturer: manufacturers.find(item => item.id === model.manufacturerId) ?? null,
    file: { url: '/__demo/files/' + model.id, mime: 'application/pdf', size: statSync(path).size } })
})
if (existsSync(image)) {
  files.set(5, image)
  materials.push({ ...base, id: 5, slug: 'imagem-de-teste', title: 'Imagem de teste do visualizador', type: 'image', order: 4,
    category: categories[2], manufacturer: null, model: null,
    file: { url: '/__demo/files/5', mime: 'image/webp', size: statSync(image).size, width: 640, height: 480, alt: 'Leitor de controle de acesso ilustrativo' } })
}
for (const [index, id] of ['amuu11eXtHU', 'h44vlYawNrc'].entries()) {
  const isShort = index === 1
  materials.push({ ...base, id: 6 + index, slug: isShort ? 'youtube-shorts-teste' : 'youtube-teste', title: isShort ? 'YouTube Shorts — link de teste' : 'YouTube — link de teste',
    type: 'video', order: 5 + index, category: categories[6], manufacturer: null, model: null, file: null,
    youtube: { id, isShort, url: 'https://www.youtube.com/' + (isShort ? 'shorts/' : 'watch?v=') + id } })
}
const catalog: Catalog = { categories, manufacturers, models, materials, pages: 1 }

export function demo(req: IncomingMessage, res: ServerResponse, next: () => void) {
  const path = new URL(req.url ?? '/', 'http://localhost').pathname
  const json = (status: number, data: unknown) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(data))
  }
  if (path === '/app/wp-json/maxizoneti/v1/catalog' && req.method === 'GET') return json(200, catalog)
  if (path === '/app/wp-json/maxizoneti/v1/downloads' && req.method === 'POST') {
    let body = ''
    req.setEncoding('utf8')
    req.on('data', chunk => { if (body.length < 4096) body += chunk })
    req.on('end', () => {
      try {
        const { materialId, name, email } = JSON.parse(body)
        const material = materials.find(item => item.id === materialId)
        if (!material?.file || typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { message: 'Solicitação inválida.' })
        return json(200, { url: material.file.url + '?download=1' })
      } catch {
        return json(400, { message: 'Solicitação inválida.' })
      }
    })
    return
  }
  const match = path.match(/^\/__demo\/files\/(\d+)$/)
  if (match && ['GET', 'HEAD'].includes(req.method ?? '')) {
    const id = Number(match[1])
    const file = files.get(id)
    const material = materials.find(item => item.id === id)
    if (!file || !material?.file) return json(404, { message: 'Arquivo não encontrado.' })
    const size = statSync(file).size
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
    const start = range ? Number(range[1]) : 0
    const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1
    if (start > end || start >= size) { res.writeHead(416, { 'Content-Range': 'bytes */' + size }); res.end(); return }
    res.setHeader('Accept-Ranges', 'bytes')
    res.setHeader('Content-Type', material.file.mime)
    res.setHeader('Content-Length', end - start + 1)
    res.setHeader('Cache-Control', 'no-store')
    if (range) res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size)
    if (req.url?.includes('?download=1')) res.setHeader('Content-Disposition', 'attachment; filename="' + material.slug + (id === 5 ? '.webp' : '.pdf') + '"')
    res.writeHead(range ? 206 : 200)
    if (req.method === 'HEAD') res.end()
    else createReadStream(file, { start, end }).pipe(res)
    return
  }
  next()
}
