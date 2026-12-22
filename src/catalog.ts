export type Term = { id: number; name: string; slug: string }
export type Category = Term & { order: number; image?: string }
export type Model = Term & { manufacturerId: number }
export type MaterialType = 'pdf' | 'image' | 'video'
export type Material = {
  id: number
  slug: string
  title: string
  description: string
  type: MaterialType
  publishedAt: string
  order: number
  category: Category
  manufacturer: Term | null
  model: Model | null
  file: { url: string; mime: string; size: number; width?: number; height?: number; alt?: string; thumbnail?: string; srcset?: string } | null
  youtube: { id: string; url: string; isShort: boolean } | null
  featuredImage?: { url: string; width: number; height: number; srcset?: string } | null
}
export type Catalog = { categories: Category[]; manufacturers: Term[]; models: Model[]; materials: Material[]; pages: number }
export const types = { pdf: 'PDF', image: 'Imagem', video: 'Vídeo (YouTube)' }
const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true })
const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
export const filters = ['especialidade', 'fabricante', 'modelo', 'tipo'] as const
export const sorts = { padrao: 'Ordem padrão', recentes: 'Mais recentes', antigos: 'Mais antigos', az: 'Título de A a Z', za: 'Título de Z a A' }
export function matches(materials: Material[], params: URLSearchParams) {
  const terms = normalize(params.get('q') ?? '').trim().split(/\s+/)
  return materials.filter(material => {
    const values = [material.category.slug, material.manufacturer?.slug, material.model?.slug, material.type]
    const haystack = normalize([material.title, material.description, material.category.name, material.manufacturer?.name, material.model?.name].join(' '))
    return filters.every((key, index) => !params.get(key) || values[index] === params.get(key))
      && terms.every(term => haystack.includes(term))
  }).sort((a, b) => {
    const date = Date.parse(a.publishedAt) - Date.parse(b.publishedAt)
    const title = collator.compare(a.title, b.title)
    switch (params.get('ordem')) {
      case 'recentes': return -date || b.id - a.id
      case 'antigos': return date || a.id - b.id
      case 'az': return title || a.id - b.id
      case 'za': return -title || a.id - b.id
      default: return a.category.order - b.category.order || a.category.id - b.category.id || a.order - b.order || a.id - b.id
    }
  })
}
export function libraryHref(key?: string, value?: string) {
  return key && value ? '/biblioteca?' + new URLSearchParams({ [key]: value }).toString() : '/biblioteca'
}
