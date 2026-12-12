import { ChevronLeft, X } from 'lucide-react'
import { useEffect } from 'react'
import { categoryLabel, displayName, equipmentLabel, muscleLabel, type Exercise } from '../../gym/catalog'
import { exerciseRecords, formatSeconds, formatSet, formatWeight, type ExerciseKind } from '../../gym/model'
import { useGymSessions } from '../../gym/store'
import { pushBackHandler } from '../../lib/device'
import { formatDate, formatNumber } from '../../lib/format'
import { ExerciseThumb } from './ExerciseThumb'

interface Props {
  exercise: Exercise
  onClose: () => void
  /** Pantalla propia (ruta) en lugar de capa. */
  inline?: boolean
}

/** Detalle de un ejercicio: animación, pasos, récords e historial. */
export function ExerciseInfo({ exercise: e, onClose, inline }: Props) {
  useEffect(() => (inline ? undefined : pushBackHandler(onClose)), [inline, onClose])

  const body = (
    <div className="screen exercise-info">
      <header className="top-bar">
        <button className="icon-btn outlined" onClick={onClose} aria-label="Volver">
          {inline ? <ChevronLeft size={22} /> : <X size={22} />}
        </button>
        <h2>{e.name}</h2>
      </header>

      <div className="exercise-hero">
        <ExerciseThumb media={e.media} size={180} animated />
      </div>

      <div className="chips">
        <span className="tag primary">{muscleLabel(e.target)}</span>
        {e.secondary.map((m) => (
          <span key={m} className="tag">
            {muscleLabel(m)}
          </span>
        ))}
      </div>
      <p className="muted">
        {categoryLabel(e.category)} · {equipmentLabel(e.equipment)} · <i>{displayName(e.nameEn)}</i>
      </p>

      <ExerciseHistory exerciseId={e.id} kind={e.kind} />

      {e.steps.length > 0 && (
        <section className="card steps">
          <h3>Cómo se hace</h3>
          <ol>
            {e.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
  return inline ? body : <div className="picker-overlay">{body}</div>
}

function ExerciseHistory({ exerciseId, kind }: { exerciseId: string; kind: ExerciseKind }) {
  const sessions = useGymSessions()
  const done = (sessions ?? []).filter((s) => s.exercises.some((x) => x.exerciseId === exerciseId))
  if (done.length === 0) return null
  const r = exerciseRecords(done, exerciseId, kind)
  const tiles: [string, string][] =
    kind === 'weight'
      ? [
          ['Más peso', `${formatWeight(r.heaviest)} kg`],
          ['1RM estimado', `${formatWeight(Math.round(r.oneRepMax * 10) / 10)} kg`],
          ['Mejor serie', `${formatNumber(r.bestSetVolume)} kg`],
        ]
      : kind === 'reps'
        ? [['Más repeticiones', String(r.mostReps)]]
        : [['Más tiempo', formatSeconds(r.longest)]]

  return (
    <>
      <div className="stat-tiles">
        {tiles.map(([label, value]) => (
          <div key={label} className="tile center">
            <strong>{value}</strong>
            <span className="muted">{label}</span>
          </div>
        ))}
      </div>
      <section className="card history-list">
        <h3>Historial</h3>
        {done.slice(0, 10).map((s) => (
          <div key={s.id} className="history-item">
            <p className="muted small">
              {formatDate(new Date(s.id), { day: 'numeric', month: 'short', year: 'numeric' })} · {s.name}
            </p>
            {s.exercises
              .filter((x) => x.exerciseId === exerciseId)
              .flatMap((x) => x.sets)
              .map((set, i) => (
                <span key={i} className="set-pill">
                  {formatSet(set, kind)}
                </span>
              ))}
          </div>
        ))}
      </section>
    </>
  )
}
