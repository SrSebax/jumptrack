import { useLiveQuery } from 'dexie-react-hooks'
import { useSyncExternalStore } from 'react'
import { db } from '../db'
import { syncCloud } from '../lib/cloud'
import { toEpochDay } from '../lib/dates'
import { speak } from '../lib/voice'
import {
  circuitRestAfter,
  completedRounds,
  isComplete,
  newUid,
  nextCircuitStep,
  onlyDone,
  type CircuitConfig,
  type ExerciseLog,
  type GymSession,
  type Routine,
} from './model'

/* ---------- Rutinas e historial (Dexie) ---------- */

/** Rutinas, la última editada primero; undefined mientras carga. */
export function useRoutines(): Routine[] | undefined {
  return useLiveQuery(async () => (await db.routines.filter((r) => !r.deleted).toArray()).sort((a, b) => b.updatedAt - a.updatedAt), [])
}

/** Entrenamientos de gimnasio, el más reciente primero; undefined mientras carga. */
export function useGymSessions(): GymSession[] | undefined {
  return useLiveQuery(async () => (await db.gymSessions.filter((s) => !s.deleted).toArray()).sort((a, b) => b.id - a.id), [])
}

export async function saveRoutine(routine: Omit<Routine, 'updatedAt'>): Promise<void> {
  await db.routines.put({ ...routine, updatedAt: Date.now() })
  void syncCloud()
}

/** Los borrados se guardan marcados para que la nube también los quite. */
export async function deleteRoutine(routine: Routine): Promise<void> {
  await db.routines.put({ ...routine, deleted: true, updatedAt: Date.now() })
  void syncCloud()
}

export async function deleteGymSession(session: GymSession): Promise<void> {
  await db.gymSessions.put({ ...session, deleted: true, updatedAt: Date.now() })
  void syncCloud()
}

/** Plantilla para una rutina nueva a partir de lo que se hizo en un entrenamiento. */
export function routineFromExercises(exercises: ExerciseLog[]): ExerciseLog[] {
  return exercises.map((e) => ({ ...e, uid: newUid(), sets: e.sets.map((s) => ({ ...s, done: false })) }))
}

/* ---------- Entrenamiento en curso (localStorage: sobrevive a cerrar la app) ---------- */

export interface ActiveWorkout {
  name: string
  routineId: number | null
  startedAt: number
  exercises: ExerciseLog[]
  /** Con valor, el entrenamiento va en circuito. Ausente en entrenamientos guardados antes del modo circuito. */
  circuit?: CircuitConfig | null
  /** [next]: ejercicio que sigue, para anunciarlo al terminar el descanso. */
  rest: { endsAt: number; total: number; next?: string } | null
}

const KEY = 'jumptrack.activeWorkout'
const listeners = new Set<() => void>()
let active: ActiveWorkout | null = read()

function read(): ActiveWorkout | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as ActiveWorkout) : null
  } catch {
    return null
  }
}

function write(next: ActiveWorkout | null) {
  active = next
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    // Sin almacenamiento el entrenamiento solo vive mientras la app esté abierta.
  }
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useActiveWorkout(): ActiveWorkout | null {
  return useSyncExternalStore(subscribe, () => active)
}

export function getActiveWorkout(): ActiveWorkout | null {
  return active
}

export function updateActiveWorkout(update: (w: ActiveWorkout) => ActiveWorkout): void {
  if (active) write(update(active))
}

export function startWorkout(routine?: Routine): void {
  write({
    name: routine?.name ?? 'Entrenamiento',
    routineId: routine?.id ?? null,
    startedAt: Date.now(),
    exercises: routine ? routineFromExercises(routine.exercises) : [],
    circuit: routine?.circuit ?? null,
    rest: null,
  })
}

export function discardWorkout(): void {
  stopRestAlarm()
  write(null)
}

/** Guarda las series completadas y cierra el entrenamiento. Devuelve el id, o null si no había nada hecho. */
export async function finishWorkout(): Promise<number | null> {
  const w = active
  if (!w) return null
  const exercises = onlyDone(w.exercises)
  discardWorkout()
  if (exercises.length === 0) return null
  const session: GymSession = {
    id: w.startedAt,
    name: w.name,
    routineId: w.routineId,
    epochDay: toEpochDay(new Date(w.startedAt)),
    durationMs: Date.now() - w.startedAt,
    exercises,
    ...(w.circuit ? { circuitRounds: completedRounds(w.exercises) } : {}),
    updatedAt: Date.now(),
  }
  await db.gymSessions.put(session)
  void syncCloud()
  return session.id
}

/**
 * Marca o desmarca una serie y arranca el descanso: el del ejercicio, o en circuito
 * el corto entre ejercicios o el largo entre rondas. En circuito anuncia el ejercicio que sigue.
 */
export function toggleSetDone(uid: string, index: number, fill: { weight: number | null; reps: number | null; seconds: number | null }): boolean {
  const w = active
  const exercise = w?.exercises.find((e) => e.uid === uid)
  const set = exercise?.sets[index]
  if (!w || !exercise || !set) return false

  if (set.done) {
    write({ ...w, exercises: replaceSet(w.exercises, uid, index, { ...set, done: false }) })
    return true
  }
  // Las casillas vacías toman el valor de la vez anterior, como sugiere el placeholder.
  const filled = { ...set, weight: set.weight ?? fill.weight, reps: set.reps ?? fill.reps, seconds: set.seconds ?? fill.seconds, done: true }
  if (!isComplete(filled, exercise.kind)) return false

  const exercises = replaceSet(w.exercises, uid, index, filled)
  let rest: ActiveWorkout['rest'] = exercise.restSeconds > 0 ? { endsAt: Date.now() + exercise.restSeconds * 1000, total: exercise.restSeconds } : null
  if (w.circuit) {
    const next = nextCircuitStep(exercises)
    const seconds = circuitRestAfter({ round: index, exerciseIndex: w.exercises.indexOf(exercise), setIndex: index }, next, w.circuit)
    const nextName = next ? exercises[next.exerciseIndex].name : undefined
    rest = seconds > 0 ? { endsAt: Date.now() + seconds * 1000, total: seconds, next: nextName } : null
    if (!next) speak('¡Circuito completado!', true)
    else if (!rest) speak(`Sigue: ${nextName}`, true)
    else if (next.round > index) speak(`Ronda ${index + 1} completada. Descansa`, true)
  }
  write({ ...w, exercises, rest })
  scheduleRestAlarm()
  return true
}

function replaceSet(exercises: ExerciseLog[], uid: string, index: number, set: ExerciseLog['sets'][number]): ExerciseLog[] {
  return exercises.map((e) => (e.uid === uid ? { ...e, sets: e.sets.map((s, i) => (i === index ? set : s)) } : e))
}

/** Activa o quita el modo circuito del entrenamiento en curso. */
export function setWorkoutCircuit(circuit: CircuitConfig | null): void {
  updateActiveWorkout((w) => ({ ...w, circuit }))
}

export function setRest(rest: ActiveWorkout['rest']): void {
  updateActiveWorkout((w) => ({ ...w, rest }))
  scheduleRestAlarm()
}

/* Aviso de fin de descanso: voz y vibración, aunque se esté en otra pantalla de la app. */
let alarm: ReturnType<typeof setTimeout> | null = null

function stopRestAlarm() {
  if (alarm) clearTimeout(alarm)
  alarm = null
}

function scheduleRestAlarm() {
  stopRestAlarm()
  const rest = active?.rest
  if (!rest) return
  const ms = rest.endsAt - Date.now()
  if (ms <= 0) return
  alarm = setTimeout(() => {
    alarm = null
    speak(rest.next ? `Descanso terminado. Sigue: ${rest.next}` : 'Descanso terminado', true)
    navigator.vibrate?.([200, 100, 200])
    if (active?.rest?.endsAt === rest.endsAt) write({ ...active, rest: null })
  }, ms)
}

scheduleRestAlarm()
