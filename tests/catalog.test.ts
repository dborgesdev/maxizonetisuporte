import { describe, expect, it } from 'vitest'
import { matches, type Material } from '../src/catalog'

const item: Material = {
  id: 1, slug: 'controle', title: 'Instalação do leitor', description: 'Integração com rede IP',
  category: { id: 1, name: 'Controle de Acesso', slug: 'acesso', order: 0 },
  manufacturer: { id: 1, name: 'Fabricante', slug: 'fabricante' },
  model: { id: 1, name: 'Modelo ABC', slug: 'abc', manufacturerId: 1 },
  order: 2, publishedAt: '2026-12-10T00:00:00Z', type: 'pdf', file: null, youtube: null,
}
const second: Material = { ...item, id: 2, title: 'Alarme', model: null, manufacturer: null, type: 'video', order: 0, publishedAt: '2026-12-15T00:00:00Z' }
describe('catálogo público', () => {
  it('combina texto sem acento com fabricante, modelo e tipo', () => {
    expect(matches([second, item], new URLSearchParams('q=INSTALACAO+abc&fabricante=fabricante&modelo=abc&tipo=pdf'))).toEqual([item])
    expect(matches([item], new URLSearchParams('q=rede&tipo=video'))).toEqual([])
  })
  it('mantém ordem administrativa e ordena por título ou data', () => {
    expect(matches([item, second], new URLSearchParams())).toEqual([second, item])
    expect(matches([item, second], new URLSearchParams('ordem=az'))).toEqual([second, item])
    expect(matches([second, item], new URLSearchParams('ordem=antigos'))).toEqual([item, second])
  })
})
