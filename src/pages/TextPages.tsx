import { InternalHero } from '../components/InternalHero'
import { NotFoundContent } from '../components/NotFoundContent'
import { PrivacyContent } from '../components/PrivacyContent'

export function Privacy() {
  return <><InternalHero title="Política de Privacidade" /><PrivacyContent /></>
}
export function NotFound() {
  return <><InternalHero title="Página não encontrada" /><NotFoundContent /></>
}
