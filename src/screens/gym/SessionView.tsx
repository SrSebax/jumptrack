import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Clock, Copy, Layers, Repeat, Trash2, Trophy, Weight } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { ExerciseThumb } from '../../components/gym/ExerciseThumb'
import { db } from '../../db'
import { DEFAULT_CIRCUIT, formatSet, newRecords, setLabels, totals } from '../../gym/model'
import { deleteGymSession, routineFromExercises, saveRoutine, useGymSessions } from '../../gym/store'
import { formatClock, formatDate, formatNumber } from '../../lib/format'
import { goBack } from './helpers'

export function SessionView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const fromWorkout = (useLocation().state as { fromWorkout?: boolean } | null)?.fromWorkout
  const session = useLiveQuery(() => db.gymSessions.get(Number(id)).then((s) => (s && !s.deleted ? s : null)), [id])
  const all = useGymSessions()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [savedRoutine, setSavedRoutine] = useState(false)

  if (session === undefined) return <main className="screen" />
  if (session === null)
    return (
      <main className="screen">
        <p className="muted center">Entrenamiento no encontrado.</p>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/gym', { replace: true })}>
          Volver
        </button>
      </main>
    )

  const t = totals(session.exercises)
  const records = all ? newRecords(session, all) : []
  const back = () => (fromWorkout ? navigate('/gym', { replace: true }) : goBack(navigate, '/gym'))

  return (
    <main className="screen summary">
      <header className="summary-header">
        {fromWorkout && (
          <div className="done-badge">
            <Check size={34} strokeWidth={3} />
          </div>
        )}
        <h1>{fromWorkout ? '¡Entrenamiento guardado!' : session.name}</h1>
        <p className="muted">
          {fromWorkout && `${session.name} · `}
          {formatDate(new Date(session.id), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
        </p>
        {session.circuitRounds !== undefined && (
          <span className="circuit-badge">
            <Repeat size={14} /> Circuito · {session.circuitRounds === 1 ? '1 ronda' : `${session.circuitRounds} rondas`}
          </span>
        )}
      </header>

      <div className="stat-tiles">
        <div className="tile center">
          <Clock size={18} className="tile-icon" />
          <strong>{formatClock(session.durationMs)}</strong>
          <span className="muted">Duración</span>
        </div>
        <div className="tile center">
          <Weight size={18} className="tile-icon" />
          <strong>{formatNumber(t.volume)}</strong>
          <span className="muted">Volumen kg</span>
        </div>
        <div className="tile center">
          <Layers size={18} className="tile-icon" />
          <strong>{t.sets}</strong>
          <span className="muted">Series</span>
        </div>
      </div>

      {records.length > 0 && (
        <section className="card records-card">
          <h3>
            <Trophy size={18} /> {records.length === 1 ? '1 récord personal' : `${records.length} récords personales`}
          </h3>
          {records.map((r) => (
            <div key={r.exerciseId} className="record-row">
              <span>{r.name}</span>
              <span className="muted small">{r.labels.join(' · ')}</span>
            </div>
          ))}
        </section>
      )}

      {session.exercises.map((e) => {
        const labels = setLabels(e.sets)
        return (
          <section key={e.uid} className="card session-exercise">
            <button className="exercise-title" onClick={() => navigate(`/gym/exercise/${e.exerciseId}`)}>
              <ExerciseThumb media={e.media} size={40} />
              <strong>{e.name}</strong>
            </button>
            {e.notes && <p className="muted small">{e.notes}</p>}
            {e.sets.map((s, i) => (
              <div key={i} className="session-set">
                <span className={`set-label ${s.type}`}>{labels[i]}</span>
                <span>{formatSet(s, e.kind)}</span>
              </div>
            ))}
          </section>
        )
      })}

      <div className="summary-edit">
        <button
          className="btn btn-outline"
          disabled={savedRoutine}
          onClick={() => {
            setSavedRoutine(true)
            void saveRoutine({
              id: Date.now(),
              name: session.name,
              exercises: routineFromExercises(session.exercises),
              circuit: session.circuitRounds !== undefined ? DEFAULT_CIRCUIT : null,
            })
          }}
        >
          {savedRoutine ? <Check size={18} /> : <Copy size={18} />} {savedRoutine ? 'Rutina creada' : 'Crear rutina'}
        </button>
        <button className="btn btn-outline danger-text" onClick={() => setConfirmDelete(true)}>
          <Trash2 size={18} /> Borrar
        </button>
      </div>

      <div className="summary-actions">
        <button className="btn btn-primary btn-lg" onClick={back}>
          {fromWorkout ? 'Listo' : 'Volver'}
        </button>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title="¿Borrar entrenamiento?"
          message="Se borrará de este celular y de la nube. No se puede deshacer."
          confirmLabel="Borrar"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false)
            back()
            void deleteGymSession(session)
          }}
        />
      )}
    </main>
  )
}
