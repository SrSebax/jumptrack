import { Clock, Dumbbell, Layers, Weight } from 'lucide-react'
import { totals, type GymSession } from '../../gym/model'
import { formatClock, formatDate, formatNumber } from '../../lib/format'

/** Tarjeta de un entrenamiento de gimnasio guardado, para listas e historial. */
export function SessionCard({ session, onClick, withYear }: { session: GymSession; onClick: () => void; withYear?: boolean }) {
  const t = totals(session.exercises)
  return (
    <button className="card session-card" onClick={onClick}>
      <span className="card-icon">
        <Dumbbell size={20} />
      </span>
      <div className="session-card-body">
        <p className="muted small">
          {formatDate(new Date(session.id), { weekday: 'long', day: 'numeric', month: 'long', ...(withYear ? { year: 'numeric' } : {}) })}
        </p>
        <strong>{session.name}</strong>
        <div className="meta-chips">
          <span>
            <Clock size={13} /> {formatClock(session.durationMs)}
          </span>
          <span>
            <Layers size={13} /> {t.sets} series
          </span>
          {t.volume > 0 && (
            <span>
              <Weight size={13} /> {formatNumber(t.volume)} kg
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
