import { ChevronLeft, Clock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { totals } from '../../gym/model'
import { useGymSessions } from '../../gym/store'
import { formatClock, formatDate, formatNumber } from '../../lib/format'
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
      {sessions?.map((s) => {
        const t = totals(s.exercises)
        return (
          <button key={s.id} className="card day-card" onClick={() => navigate(`/gym/session/${s.id}`)}>
            <div>
              <p className="muted">{formatDate(new Date(s.id), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <strong>{s.name}</strong>
              <p className="muted small">
                {s.exercises.length} ejercicios · {t.sets} series{t.volume > 0 && ` · ${formatNumber(t.volume)} kg`}
              </p>
            </div>
            <span className="day-time">
              <Clock size={14} /> {formatClock(s.durationMs)}
            </span>
          </button>
        )
      })}
    </main>
  )
}
