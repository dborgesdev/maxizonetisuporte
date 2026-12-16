import type { ReactNode } from 'react'

export const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-electric px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-electric-dark disabled:bg-[#5b6473]'
export const light = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-electric hover:text-electric-dark'
export const dark = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-[#687586] px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-accent'
export const control = 'min-h-11 w-full min-w-0 rounded-[10px] border border-line bg-white px-3 text-sm text-ink'
export const card = 'rounded-xl border border-line bg-white shadow-[0_4px_12px_#0f172a14]'
export const lift = 'transition-[transform,border-color,box-shadow] duration-180 hover:border-electric hover:shadow-md motion-safe:hover:-translate-y-0.5'
export function Heading({ children }: { children: ReactNode }) {
  return <h2 className="flex items-center gap-3 text-[clamp(1.65rem,3vw,2.25rem)] leading-[1.15] font-bold tracking-tight">
    <span aria-hidden="true" className="h-5 w-2 shrink-0 -skew-x-26 bg-electric" />{children}
  </h2>
}
export function Status({ failed, retry }: { failed: boolean; retry: () => void }) {
  return failed
    ? <div role="alert" className="rounded-xl border border-line bg-white p-6"><p>Não foi possível carregar os materiais.</p><button className={light + ' mt-3'} onClick={retry}>Tentar novamente</button></div>
    : <p role="status" className="rounded-xl border border-line bg-cloud p-6 text-muted">Carregando materiais…</p>
}
