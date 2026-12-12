/** Rutinas y entrenamientos de gimnasio. Funciones puras: sin base de datos ni React. */

export type ExerciseKind = 'weight' | 'reps' | 'time'
export type SetType = 'normal' | 'warmup' | 'drop' | 'failure'

export interface GymSet {
  type: SetType
  weight: number | null
  reps: number | null
  seconds: number | null
  done: boolean
}

export interface ExerciseLog {
  /** Identifica la tarjeta dentro de la rutina (el mismo ejercicio puede ir dos veces). */
  uid: string
  exerciseId: string
  /** Copiados del catálogo para mostrar el historial sin cargarlo. */
  name: string
  kind: ExerciseKind
  media: string
  restSeconds: number
  notes: string
  sets: GymSet[]
}

/**
 * Circuito: se hace una serie de cada ejercicio, en orden, y al terminar la ronda se vuelve a empezar.
 * La ronda N es la serie N de cada ejercicio.
 */
export interface CircuitConfig {
  /** Descanso al pasar de un ejercicio al siguiente dentro de la ronda. */
  restBetweenExercises: number
  /** Descanso al terminar la ronda, antes de volver al primer ejercicio. */
  restBetweenRounds: number
}

export const DEFAULT_CIRCUIT: CircuitConfig = { restBetweenExercises: 15, restBetweenRounds: 90 }

export interface Routine {
  /** createdAt en epoch millis; sirve de llave en la nube. */
  id: number
  name: string
  exercises: ExerciseLog[]
  /** Con valor, la rutina se hace en circuito. */
  circuit?: CircuitConfig | null
  updatedAt: number
  deleted?: boolean
}

export interface GymSession {
  /** startedAt en epoch millis; sirve de llave en la nube. */
  id: number
  name: string
  routineId: number | null
  epochDay: number
  durationMs: number
  /** Solo las series completadas. */
  exercises: ExerciseLog[]
  /** Rondas completadas si se hizo en circuito. */
  circuitRounds?: number
  updatedAt: number
  deleted?: boolean
}

export const DEFAULT_REST_SECONDS = 90
export const REST_OPTIONS = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300]

export const SET_TYPE_LABELS: Record<SetType, string> = {
  normal: 'Normal',
  warmup: 'Calentamiento',
  drop: 'Drop set',
  failure: 'Al fallo',
}

export const newUid = () => Math.random().toString(36).slice(2, 10)

export function emptySet(type: SetType = 'normal'): GymSet {
  return { type, weight: null, reps: null, seconds: null, done: false }
}

/** Una serie más, con los valores de la anterior (como al añadir series en el gimnasio). */
export function nextSet(sets: GymSet[]): GymSet {
  const last = sets.at(-1)
  return last ? { ...last, type: last.type === 'warmup' ? 'normal' : last.type, done: false } : emptySet()
}

export function newExerciseLog(e: { id: string; name: string; kind: ExerciseKind; media: string }, sets = 3): ExerciseLog {
  return {
    uid: newUid(),
    exerciseId: e.id,
    name: e.name,
    kind: e.kind,
    media: e.media,
    restSeconds: e.kind === 'time' ? 60 : DEFAULT_REST_SECONDS,
    notes: '',
    sets: Array.from({ length: sets }, () => emptySet()),
  }
}

/** Etiqueta de la columna "Serie": las de calentamiento, drop y fallo llevan letra; las demás se numeran. */
export function setLabels(sets: GymSet[]): string[] {
  let n = 0
  return sets.map((s) => (s.type === 'warmup' ? 'C' : s.type === 'drop' ? 'D' : s.type === 'failure' ? 'F' : String(++n)))
}

/** Una serie completada necesita repeticiones (o tiempo). */
export function isComplete(set: GymSet, kind: ExerciseKind): boolean {
  return kind === 'time' ? (set.seconds ?? 0) > 0 : (set.reps ?? 0) > 0
}

export function setVolume(set: GymSet, kind: ExerciseKind): number {
  return kind === 'weight' ? (set.weight ?? 0) * (set.reps ?? 0) : 0
}

/** 1RM estimado con la fórmula de Epley. */
export function oneRepMax(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0
  return reps === 1 ? weight : weight * (1 + reps / 30)
}

export interface SessionTotals {
  volume: number
  sets: number
  reps: number
}

export function totals(exercises: ExerciseLog[], onlyDone = true): SessionTotals {
  let volume = 0
  let sets = 0
  let reps = 0
  for (const e of exercises)
    for (const s of e.sets) {
      if (onlyDone && !s.done) continue
      volume += setVolume(s, e.kind)
      sets++
      reps += s.reps ?? 0
    }
  return { volume, sets, reps }
}

/** Deja solo las series completadas y quita los ejercicios que quedaron vacíos. */
export function onlyDone(exercises: ExerciseLog[]): ExerciseLog[] {
  return exercises
    .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done && isComplete(s, e.kind)) }))
    .filter((e) => e.sets.length > 0)
}

/** Series de la última vez que se hizo el ejercicio (sessions: más reciente primero). */
export function previousSets(sessions: GymSession[], exerciseId: string): GymSet[] {
  for (const s of sessions) {
    const sets = s.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets)
    if (sets.length > 0) return sets
  }
  return []
}

export interface ExerciseRecords {
  heaviest: number
  oneRepMax: number
  bestSetVolume: number
  mostReps: number
  longest: number
}

const NO_RECORDS: ExerciseRecords = { heaviest: 0, oneRepMax: 0, bestSetVolume: 0, mostReps: 0, longest: 0 }

export function recordsOf(sets: GymSet[], kind: ExerciseKind): ExerciseRecords {
  const r = { ...NO_RECORDS }
  for (const s of sets) {
    if (s.type === 'warmup') continue
    const weight = s.weight ?? 0
    const reps = s.reps ?? 0
    if (kind === 'weight') {
      r.heaviest = Math.max(r.heaviest, reps > 0 ? weight : 0)
      r.oneRepMax = Math.max(r.oneRepMax, oneRepMax(weight, reps))
      r.bestSetVolume = Math.max(r.bestSetVolume, weight * reps)
    }
    r.mostReps = Math.max(r.mostReps, reps)
    r.longest = Math.max(r.longest, s.seconds ?? 0)
  }
  return r
}

export function exerciseRecords(sessions: GymSession[], exerciseId: string, kind: ExerciseKind): ExerciseRecords {
  return recordsOf(
    sessions.flatMap((s) => s.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets)),
    kind,
  )
}

/** Récords nuevos de [session] frente a las sesiones anteriores, por ejercicio. */
export function newRecords(session: GymSession, all: GymSession[]): { exerciseId: string; name: string; labels: string[] }[] {
  const earlier = all.filter((s) => s.id < session.id && !s.deleted)
  const result: { exerciseId: string; name: string; labels: string[] }[] = []
  const seen = new Set<string>()
  for (const e of session.exercises) {
    if (seen.has(e.exerciseId)) continue
    seen.add(e.exerciseId)
    const before = exerciseRecords(earlier, e.exerciseId, e.kind)
    // La primera vez que se hace un ejercicio no cuenta como récord.
    if (Object.values(before).every((v) => v === 0)) continue
    const now = exerciseRecords([session], e.exerciseId, e.kind)
    const labels: string[] = []
    if (now.heaviest > before.heaviest) labels.push('Más peso')
    if (now.oneRepMax > before.oneRepMax + 0.01) labels.push('Mejor 1RM')
    if (now.bestSetVolume > before.bestSetVolume) labels.push('Mejor serie')
    if (e.kind === 'reps' && now.mostReps > before.mostReps) labels.push('Más repeticiones')
    if (e.kind === 'time' && now.longest > before.longest) labels.push('Más tiempo')
    if (labels.length > 0) result.push({ exerciseId: e.exerciseId, name: e.name, labels })
  }
  return result
}

/** "62,5": hasta dos decimales con coma. */
export function formatWeight(kg: number): string {
  return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2, useGrouping: false }).format(kg)
}

export function formatSeconds(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`
}

/** "60 kg × 8", "12 reps", "0:45". */
export function formatSet(set: GymSet, kind: ExerciseKind): string {
  if (kind === 'time') return formatSeconds(set.seconds ?? 0)
  if (kind === 'reps') return `${set.reps ?? 0} reps`
  return `${formatWeight(set.weight ?? 0)} kg × ${set.reps ?? 0}`
}

/** Lee un número escrito a mano ("62,5" o "62.5"); null si está vacío o no es válido. */
export function parseNumber(text: string): number | null {
  const n = Number(text.replace(',', '.'))
  return text.trim() === '' || !Number.isFinite(n) || n < 0 ? null : n
}

/* ---------- Circuito ---------- */

export interface CircuitStep {
  /** Ronda, desde 0. */
  round: number
  exerciseIndex: number
  /** Serie del ejercicio que toca en esta ronda (igual a la ronda). */
  setIndex: number
}

/** Número de rondas: la mayor cantidad de series entre los ejercicios. */
export function circuitRounds(exercises: ExerciseLog[]): number {
  return Math.max(0, ...exercises.map((e) => e.sets.length))
}

/** Orden del circuito: ronda por ronda, cada ejercicio en orden (se salta el que tenga menos series). */
export function circuitOrder(exercises: ExerciseLog[]): CircuitStep[] {
  const steps: CircuitStep[] = []
  for (let round = 0; round < circuitRounds(exercises); round++)
    exercises.forEach((e, exerciseIndex) => {
      if (round < e.sets.length) steps.push({ round, exerciseIndex, setIndex: round })
    })
  return steps
}

/** Primer paso sin hacer, o null si el circuito está completo. */
export function nextCircuitStep(exercises: ExerciseLog[]): CircuitStep | null {
  return circuitOrder(exercises).find((s) => !exercises[s.exerciseIndex].sets[s.setIndex].done) ?? null
}

/** Rondas en las que todos los ejercicios están hechos. */
export function completedRounds(exercises: ExerciseLog[]): number {
  let rounds = 0
  for (let round = 0; round < circuitRounds(exercises); round++) {
    if (exercises.every((e) => round >= e.sets.length || e.sets[round].done)) rounds++
    else break
  }
  return rounds
}

/**
 * Descanso después de terminar un paso: corto si sigue otro ejercicio de la misma ronda,
 * largo si empieza una ronda nueva, ninguno si ya no queda nada.
 */
export function circuitRestAfter(done: CircuitStep, next: CircuitStep | null, circuit: CircuitConfig): number {
  if (!next) return 0
  return next.round > done.round ? circuit.restBetweenRounds : circuit.restBetweenExercises
}

/** Deja todos los ejercicios con [rounds] series (las nuevas copian la última). */
export function setCircuitRounds(exercises: ExerciseLog[], rounds: number): ExerciseLog[] {
  return exercises.map((e) => {
    if (e.sets.length >= rounds) return { ...e, sets: e.sets.slice(0, rounds) }
    const sets = [...e.sets]
    while (sets.length < rounds) sets.push(nextSet(sets))
    return { ...e, sets }
  })
}
