import { ChevronDown, Dumbbell, Layers, Plus, Weight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Segmented } from '../../components/Segmented'
import { CircuitPanel } from '../../components/gym/CircuitPanel'
import { ExerciseCard } from '../../components/gym/ExerciseCard'
import { ExerciseInfo } from '../../components/gym/ExerciseInfo'
import { ExercisePicker } from '../../components/gym/ExercisePicker'
import { loadCatalog, type Exercise } from '../../gym/catalog'
import { DEFAULT_CIRCUIT, circuitRounds, formatSeconds, newExerciseLog, nextCircuitStep, previousSets, totals } from '../../gym/model'
import {
  discardWorkout,
  finishWorkout,
  setRest,
  setWorkoutCircuit,
  toggleSetDone,
  updateActiveWorkout,
  useActiveWorkout,
  useGymSessions,
  type ActiveWorkout as Active,
} from '../../gym/store'
import { keepScreenOn } from '../../lib/device'
import { formatClock, formatNumber } from '../../lib/format'
import { useNow } from '../../lib/useNow'
import { goBack, moveItem, recentExerciseIds } from './helpers'

type Dialog = 'finish-empty' | 'finish-pending' | 'discard' | null

export function ActiveWorkout() {
  const navigate = useNavigate()
  const workout = useActiveWorkout()
  const sessions = useGymSessions()
  const now = useNow(500)
  const [picking, setPicking] = useState(false)
  const [info, setInfo] = useState<Exercise | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [missing, setMissing] = useState<string | null>(null)
  const finishing = useRef(false)

  useEffect(() => {
    keepScreenOn(true)
    return () => keepScreenOn(false)
  }, [])

  // Sin entrenamiento en curso (terminado o descartado en otra pantalla) no hay nada que mostrar.
  useEffect(() => {
    if (!workout && !finishing.current) navigate('/gym', { replace: true })
  }, [workout, navigate])
  if (!workout) return null

  const t = totals(workout.exercises)
  const circuit = workout.circuit ?? null
  const step = circuit ? nextCircuitStep(workout.exercises) : null
  const previousByUid = new Map(workout.exercises.map((e) => [e.uid, previousSets(sessions ?? [], e.exerciseId)]))

  const markDone = (uid: string, index: number) => {
    const log = workout.exercises.find((e) => e.uid === uid)
    if (!log) return
    const prev = previousByUid.get(uid)?.[index]
    const ok = toggleSetDone(uid, index, { weight: prev?.weight ?? null, reps: prev?.reps ?? null, seconds: prev?.seconds ?? null })
    setMissing(ok ? null : `${log.name}: escribe ${log.kind === 'time' ? 'los segundos' : 'las repeticiones'} de la serie`)
  }
  const pending = workout.exercises.some((e) => e.sets.some((s) => !s.done))
  const update = (fn: (w: Active) => Active) => updateActiveWorkout(fn)

  const finish = async () => {
    setDialog(null)
    finishing.current = true
    const id = await finishWorkout()
    navigate(id === null ? '/gym' : `/gym/session/${id}`, { replace: true, state: { fromWorkout: true } })
  }

  const onFinish = () => {
    if (t.sets === 0) setDialog('finish-empty')
    else if (pending) setDialog('finish-pending')
    else void finish()
  }

  const openInfo = async (exerciseId: string) => {
    const e = (await loadCatalog()).find((x) => x.id === exerciseId)
    if (e) setInfo(e)
  }

  return (
    <main className="screen active-workout">
      <header className="top-bar">
        <button className="icon-btn outlined" onClick={() => goBack(navigate, '/gym')} aria-label="Minimizar">
          <ChevronDown size={22} />
        </button>
        <div className="workout-clock">
          <span className="muted small">Duración</span>
          <strong>{formatClock(now - workout.startedAt)}</strong>
        </div>
        <button className="btn btn-primary btn-small" onClick={onFinish}>
          Terminar
        </button>
      </header>

      <input className="title-input" value={workout.name} onChange={(e) => update((w) => ({ ...w, name: e.target.value }))} aria-label="Nombre del entrenamiento" />

      <div className="stat-tiles">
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
        <div className="tile center">
          <Dumbbell size={18} className="tile-icon" />
          <strong>{workout.exercises.length}</strong>
          <span className="muted">Ejercicios</span>
        </div>
      </div>

      <div className="mode-row">
        <Segmented<boolean>
          options={[
            { value: false, label: 'Series normales' },
            { value: true, label: 'Circuito' },
          ]}
          value={circuit !== null}
          onChange={(on) => setWorkoutCircuit(on ? DEFAULT_CIRCUIT : null)}
        />
      </div>

      {circuit && workout.exercises.length > 0 && (
        <CircuitPanel exercises={workout.exercises} previous={previousByUid} onDone={markDone} onFinish={onFinish} />
      )}
      {circuit && missing && <p className="error-text center">{missing}</p>}

      {workout.exercises.length === 0 && (
        <div className="card empty-card">
          <p>Añade el primer ejercicio y marca cada serie al terminarla.</p>
        </div>
      )}

      {workout.exercises.map((log, i) => {
        const previous = previousByUid.get(log.uid) ?? []
        return (
          <ExerciseCard
            key={log.uid}
            log={log}
            mode="live"
            previous={previous}
            hideRest={circuit !== null}
            current={step?.exerciseIndex === i}
            setHeader={circuit ? 'RONDA' : 'SERIE'}
            onChange={(next) => update((w) => ({ ...w, exercises: w.exercises.map((e) => (e.uid === log.uid ? next : e)) }))}
            onRemove={() => update((w) => ({ ...w, exercises: w.exercises.filter((e) => e.uid !== log.uid) }))}
            onMove={(d) => update((w) => ({ ...w, exercises: moveItem(w.exercises, i, d) }))}
            onOpen={() => void openInfo(log.exerciseId)}
            onToggle={(index) => markDone(log.uid, index)}
          />
        )
      })}

      {!circuit && missing && <p className="error-text center">{missing}</p>}

      <button className="btn btn-dashed btn-lg" onClick={() => setPicking(true)}>
        <Plus size={22} /> Añadir ejercicio
      </button>
      <button className="btn btn-text danger-text" onClick={() => setDialog('discard')}>
        Descartar entrenamiento
      </button>

      {workout.rest && <RestBar rest={workout.rest} now={now} />}

      {picking && (
        <ExercisePicker
          title="Añadir ejercicios"
          recentIds={recentExerciseIds(sessions ?? [])}
          onClose={() => setPicking(false)}
          onAdd={(list) => {
            update((w) => ({
              ...w,
              // En circuito los ejercicios nuevos llevan las mismas rondas que los demás.
              exercises: [...w.exercises, ...list.map((e) => newExerciseLog(e, w.circuit ? circuitRounds(w.exercises) || 3 : 3))],
            }))
            setPicking(false)
          }}
        />
      )}
      {info && <ExerciseInfo exercise={info} onClose={() => setInfo(null)} />}

      {dialog === 'finish-empty' && (
        <ConfirmDialog
          title="Sin series completadas"
          message="Marca al menos una serie como hecha para guardar el entrenamiento, o descártalo."
          confirmLabel="Descartar"
          cancelLabel="Seguir entrenando"
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            setDialog(null)
            discardWorkout()
          }}
        />
      )}
      {dialog === 'finish-pending' && (
        <ConfirmDialog
          title="¿Terminar entrenamiento?"
          message="Hay series sin marcar; no se guardarán."
          confirmLabel="Terminar"
          cancelLabel="Seguir"
          onCancel={() => setDialog(null)}
          onConfirm={() => void finish()}
        />
      )}
      {dialog === 'discard' && (
        <ConfirmDialog
          title="¿Descartar entrenamiento?"
          message="Se perderán todas las series de este entrenamiento."
          confirmLabel="Descartar"
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            setDialog(null)
            discardWorkout()
          }}
        />
      )}
    </main>
  )
}

function RestBar({ rest, now }: { rest: NonNullable<Active['rest']>; now: number }) {
  const left = Math.max(0, Math.ceil((rest.endsAt - now) / 1000))
  const adjust = (seconds: number) => {
    const endsAt = rest.endsAt + seconds * 1000
    setRest(endsAt <= Date.now() ? null : { endsAt, total: Math.max(1, rest.total + seconds) })
  }
  return (
    <div className="rest-bar">
      <div className="progress lime">
        <div style={{ width: `${Math.min(100, (left / rest.total) * 100)}%` }} />
      </div>
      <div className="rest-bar-row">
        <button className="step-btn" onClick={() => adjust(-15)}>
          −15
        </button>
        <div className="rest-time">
          <span className="muted small">{rest.next ? `Descanso · sigue ${rest.next}` : 'Descanso'}</span>
          <strong>{formatSeconds(left)}</strong>
        </div>
        <button className="step-btn" onClick={() => adjust(15)}>
          +15
        </button>
        <button className="btn btn-primary btn-small" onClick={() => setRest(null)}>
          Saltar
        </button>
      </div>
    </div>
  )
}
