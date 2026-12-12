import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { SessionCard } from '../../components/gym/SessionCard'
import { useGymSessions } from '../../gym/store'
import { goBack } from './helpers'

export function GymHistory() {
  const navigate = useNavigate()
  const sessions = useGymSessions()

  return (
    <main className="screen">
      <header className="top-bar">
        <button className="icon-btn outlined" onClick={() => goBack(navigate, '/gym')} aria-label="Volver">
          <ChevronLeft size={22} />
        </button>
        <h2>Historial</h2>
      </header>
      {sessions?.length === 0 && <p className="muted center">Aún no hay entrenamientos.</p>}
      {sessions?.map((s) => (
        <SessionCard key={s.id} session={s} withYear onClick={() => navigate(`/gym/session/${s.id}`)} />
      ))}
    </main>
  )
}
