import { Link } from 'react-router-dom'
import { light, primary } from '../ui'

export function NotFoundContent() {
  return <div className="shell py-10">
    <p className="text-muted">O endereço pode ter mudado ou o material pode ter sido removido.</p>
    <div className="mt-5 flex flex-wrap gap-3"><Link to="/biblioteca" className={primary}>Explorar biblioteca</Link><Link to="/" className={light}>Voltar ao início</Link></div>
  </div>
}
