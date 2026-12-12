import { Check, ChevronRight, Repeat, Trophy } from 'lucide-react'
import { circuitRounds, completedRounds, formatSet, nextCircuitStep, type ExerciseLog, type GymSet } from '../../gym/model'
import { ExerciseThumb } from './ExerciseThumb'

interface Props {
  exercises: ExerciseLog[]
  /** Series anteriores por uid de ejercicio, para mostrar la meta si la casilla está vacía. */
  previous: Map<string, GymSet[]>
  onDone: (uid: string, setIndex: number) => void
  onFinish: () => void
}

/** Guía del circuito: qué ejercicio toca, en qué ronda va y cuál sigue. */
export function CircuitPanel({ exercises, previous, onDone, onFinish }: Props) {
  const rounds = circuitRounds(exercises)
  const done = completedRounds(exercises)
  const step = nextCircuitStep(exercises)
  if (rounds === 0) return null

  const dots = (
    <div className="round-dots" aria-label={`${done} de ${rounds} rondas`}>
      {Array.from({ length: rounds }, (_, i) => (
        <i key={i} className={i < done ? 'done' : step && i === step.round ? 'current' : undefined} />
      ))}
    </div>
  )

  if (!step)
    return (
      <section className="card circuit-panel complete">
        <span className="card-icon">
          <Trophy size={24} />
        </span>
        <strong>¡Circuito completado!</strong>
        <span className="muted">
          {rounds === 1 ? '1 ronda' : `${rounds} rondas`} de {exercises.length} ejercicios
        </span>
        {dots}
        <button className="btn btn-primary" onClick={onFinish}>
          Terminar y guardar
        </button>
      </section>
    )

  const exercise = exercises[step.exerciseIndex]
  const set = exercise.sets[step.setIndex]
  const prev = previous.get(exercise.uid)?.[step.setIndex]
  const target = set.reps != null || set.seconds != null ? set : prev
  const after = nextCircuitStep(
    exercises.map((e, i) => (i === step.exerciseIndex ? { ...e, sets: e.sets.map((s, j) => (j === step.setIndex ? { ...s, done: true } : s)) } : e)),
  )
  const position = exercises.filter((e, i) => i <= step.exerciseIndex && step.round < e.sets.length).length
  const inRound = exercises.filter((e) => step.round < e.sets.length).length

  return (
    <section className="card circuit-panel">
      <header className="circuit-head">
        <span className="circuit-badge">
          <Repeat size={14} /> Ronda {step.round + 1} de {rounds}
        </span>
        <span className="muted small">
          Ejercicio {position} de {inRound}
        </span>
      </header>
      {dots}

      <div className="circuit-current">
        <ExerciseThumb media={exercise.media} size={72} animated />
        <div>
          <strong>{exercise.name}</strong>
          <span className="circuit-target">{target ? formatSet(target, exercise.kind) : 'Escribe la serie abajo'}</span>
        </div>
      </div>

      <button className="btn btn-primary btn-lg" onClick={() => onDone(exercise.uid, step.setIndex)}>
        <Check size={22} strokeWidth={3} /> Hecho
      </button>

      {after && (
        <p className="circuit-next">
          <span className="muted">{after.round > step.round ? 'Nueva ronda:' : 'Sigue:'}</span>
          <strong>{exercises[after.exerciseIndex].name}</strong>
          <ChevronRight size={16} />
        </p>
      )}
    </section>
  )
}
