import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Flame, Gauge, Gem, Layers, Pencil, Timer, Trash2, Trophy } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EditWorkoutDialog } from '../components/WorkoutDialog'
import { db, deleteWorkout, updateWorkout, type Workout } from '../db'
import { syncCloud } from '../lib/cloud'
import { formatClock, formatDate, formatMinSec, formatNumber, jumpsPerMinute, pluralDays } from '../lib/format'
import { brokenRecords, validBestMinute } from '../lib/records'
import { workoutPoints } from '../lib/rewards'
import { useStats } from '../lib/useStats'

export function Summary() {
  const { id } = useParams()
  const navigate = useNavigate()
  const fromTraining = (useLocation().state as { fromTraining?: boolean } | null)?.fromTraining
  const workout = useLiveQuery(() => db.workouts.get(Number(id)), [id])
  const { currentStreak, loaded, workouts, dailyTotals } = useStats()
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)

  const broken = fromTraining && loaded && workout ? brokenRecords(workout, workouts) : null

  return (
    <main className="screen summary">
      {workout && (
        <>
          <header className="summary-header">
            <div className="done-badge">
              <Check size={34} strokeWidth={3} />
            </div>
            <h1>{fromTraining ? '¡Entrenamiento completado!' : 'Entrenamiento'}</h1>
            {fromTraining ? (
              <div className="summary-chips">
                <span className="streak-chip">
                  <Flame size={16} /> Racha: {pluralDays(currentStreak)}
                </span>
                <span className="streak-chip points-chip">
                  <Gem size={16} /> +{formatNumber(workoutPoints(workout))} puntos
                </span>
              </div>
            ) : (
              <p className="muted">
                {formatDate(new Date(workout.startedAt), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
              </p>
            )}
          </header>

          {broken?.minute && (
            <RecordBanner title="¡Nuevo mejor minuto!" detail={`${formatNumber(validBestMinute(workout))} saltos en 60 segundos`} />
          )}
          {broken?.day && (
            <RecordBanner title="¡Tu mejor día!" detail={`${formatNumber(dailyTotals.get(workout.epochDay) ?? workout.jumps)} saltos en un día`} />
          )}

          <section className="card summary-total">
            <div className="summary-jumps">{formatNumber(workout.jumps)}</div>
            <span className="muted">saltos en total</span>
          </section>

          <div className="stat-tiles">
            <div className="tile center">
              <Timer size={18} className="tile-icon" />
              <strong>{workout.durationMs > 0 ? formatClock(workout.durationMs) : '—'}</strong>
              <span className="muted">Tiempo</span>
            </div>
            <div className="tile center">
              <Gauge size={18} className="tile-icon" />
              <strong>{workout.durationMs > 0 ? jumpsPerMinute(workout.jumps, workout.durationMs) : '—'}</strong>
              <span className="muted">Saltos/min</span>
            </div>
            <div className="tile center">
              <Layers size={18} className="tile-icon" />
              <strong>{workout.source === 'manual' ? 'Manual' : workout.setsPlanned === 0 ? 'Libre' : `${workout.setsCompleted}/${workout.setsPlanned}`}</strong>
              <span className="muted">Series</span>
            </div>
          </div>

          <SetBreakdown workout={workout} />

          <div className="summary-edit">
            <button className="btn btn-outline" onClick={() => setDialog('edit')}>
              <Pencil size={18} /> Corregir
            </button>
            <button className="btn btn-outline danger-text" onClick={() => setDialog('delete')}>
              <Trash2 size={18} /> Borrar
            </button>
          </div>

          {dialog === 'edit' && (
            <EditWorkoutDialog
              workout={workout}
              onCancel={() => setDialog(null)}
              onSave={(changes) => {
                setDialog(null)
                void updateWorkout(workout.id, changes).then(() => syncCloud())
              }}
            />
          )}
          {dialog === 'delete' && (
            <ConfirmDialog
              title="¿Borrar entrenamiento?"
              message={`Se borrarán ${formatNumber(workout.jumps)} saltos de este celular y de la nube. No se puede deshacer.`}
              confirmLabel="Borrar"
              onCancel={() => setDialog(null)}
              onConfirm={() => {
                setDialog(null)
                if (fromTraining) navigate('/', { replace: true })
                else navigate(-1)
                void deleteWorkout(workout).then(() => syncCloud())
              }}
            />
          )}
        </>
      )}
      {workout === null && <p className="muted center">Entrenamiento no encontrado.</p>}

      <div className="summary-actions">
        {fromTraining ? (
          <>
            <button className="btn btn-primary btn-lg" onClick={() => navigate('/', { replace: true })}>
              Guardar y volver
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('/calendar', { replace: true })}>
              Ver mi calendario
            </button>
          </>
        ) : (
          <button className="btn btn-primary btn-lg" onClick={() => navigate(-1)}>
            Volver
          </button>
        )}
      </div>
    </main>
  )
}

function RecordBanner({ title, detail }: { title: string; detail: string }) {
  return (
    <section className="card record-banner">
      <Trophy size={28} />
      <div>
        <strong>{title}</strong>
        <span>{detail}</span>
      </div>
    </section>
  )
}

/** Barras por serie: tiempo de cada una (meta por saltos) o saltos de cada una (meta por tiempo). */
function SetBreakdown({ workout }: { workout: Workout }) {
  const sets = workout.setDetails ?? []
  if (sets.length === 0) return null

  const byJumps = workout.goalType === 'JUMPS'
  const title = byJumps
    ? `Velocidad por serie (${formatNumber(workout.goalValue)} saltos c/u)`
    : `Saltos por serie (${formatMinSec(workout.goalValue * 1000)} c/u)`
  const fastest = Math.min(...sets.map((set) => set.durationMs))
  const most = Math.max(1, ...sets.map((set) => set.jumps))

  return (
    <section className="card set-breakdown">
      <h3>{title}</h3>
      {sets.map((set, i) => {
        // La serie más rápida (o con más saltos) llena la barra.
        const ratio = byJumps ? fastest / Math.max(1, set.durationMs) : set.jumps / most
        return (
          <div key={i} className="set-row">
            <span>Serie {i + 1}</span>
            <div className="progress lime">
              <div style={{ width: `${ratio * 100}%` }} />
            </div>
            <strong>{byJumps ? formatMinSec(set.durationMs) : formatNumber(set.jumps)}</strong>
          </div>
        )
      })}
    </section>
  )
}
