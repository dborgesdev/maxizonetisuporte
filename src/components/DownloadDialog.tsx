import { useEffect, useRef, useState } from 'react'
import { Download, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { downloadMaterial } from '../api'
import type { Material } from '../catalog'
import { control, light, primary } from '../ui'

export function DownloadDialog({ material, close }: { material: Material; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const busy = useRef(false)
  const request = useRef<{ payload: string; id: string } | undefined>(undefined)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const element = dialog.current!
    const previous = document.activeElement
    element.showModal()
    nameInput.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      element.close()
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [])
  return <dialog ref={dialog} aria-labelledby="download-title" aria-describedby="download-description"
    onCancel={event => { event.preventDefault(); if (!busy.current) close() }}
    onClick={event => { if (event.target === event.currentTarget && !busy.current) close() }}
    className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[490px] overflow-auto rounded-xl border border-line bg-ice text-ink shadow-2xl">
    <div className="relative p-5 sm:p-7">
      <button type="button" onClick={close} disabled={sending} aria-label="Fechar" className="absolute top-2 right-2 grid size-11 place-items-center rounded hover:bg-cloud"><X size={20} /></button>
      <h2 id="download-title" className="flex items-center gap-2 pr-8 text-2xl font-bold"><Download className="text-electric-dark" size={24} /> Antes de baixar</h2>
      <p id="download-description" className="mt-2 text-sm text-muted">Para acessar o download, informe rapidamente seus dados abaixo.</p>
      <form className="mt-5 grid gap-4" onSubmit={async event => {
        event.preventDefault()
        if (busy.current) return
        const data = new FormData(event.currentTarget)
        const name = String(data.get('name')).trim()
        const email = String(data.get('email')).trim()
        if (!name) { setError('Informe seu nome.'); nameInput.current?.focus(); return }
        busy.current = true
        setSending(true)
        setError('')
        const payload = JSON.stringify([name, email])
        if (request.current?.payload !== payload) request.current = { payload, id: crypto.randomUUID() }
        try {
          await downloadMaterial(material.id, name, email, request.current.id)
          close()
        } catch {
          setError('Não foi possível registrar ou iniciar o download. Tente novamente.')
        } finally {
          busy.current = false
          setSending(false)
        }
      }}>
        <label className="grid gap-1 text-sm font-semibold">Nome*<input ref={nameInput} className={control} name="name" autoComplete="name" placeholder="Digite seu nome completo" maxLength={120} required /></label>
        <label className="grid gap-1 text-sm font-semibold">E-mail*<input className={control} name="email" type="email" autoComplete="email" placeholder="Digite seu e-mail" maxLength={254} required /></label>
        <p className="text-xs leading-relaxed text-muted">Usamos seu nome e e-mail para registrar a solicitação deste material. Consulte a <Link to="/politica-de-privacidade" onClick={close} className="text-electric-dark underline">Política de Privacidade</Link>.</p>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
          <button type="button" className={light} onClick={close} disabled={sending}>Cancelar</button>
          <button className={primary} disabled={sending}><Download size={16} /> {sending ? 'Registrando…' : 'Confirmar e baixar'}</button>
        </div>
      </form>
    </div>
  </dialog>
}
