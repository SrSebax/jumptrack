import { useLiveQuery } from 'dexie-react-hooks'
import { useSyncExternalStore } from 'react'
import { db } from '../db'
import { syncCloud } from '../lib/cloud'
import { toEpochDay } from '../lib/dates'
import { speak } from '../lib/voice'
import { isComplete, newUid, onlyDone, type ExerciseLog, type GymSession, type Routine } from './model'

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
  rest: { endsAt: number; total: number } | null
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
    updatedAt: Date.now(),
  }
  await db.gymSessions.put(session)
  void syncCloud()
  return session.id
}

/** Marca o desmarca una serie; al marcarla arranca el descanso del ejercicio. */
export function toggleSetDone(uid: string, index: number, fill: { weight: number | null; reps: number | null; seconds: number | null }): boolean {
  let ok = true
  updateActiveWorkout((w) => {
    let rest = w.rest
    const exercises = w.exercises.map((e) => {
      if (e.uid !== uid) return e
      const sets = e.sets.map((s, i) => {
        if (i !== index) return s
        if (s.done) return { ...s, done: false }
        // Las casillas vacías toman el valor de la vez anterior, como sugiere el placeholder.
        const filled = { ...s, weight: s.weight ?? fill.weight, reps: s.reps ?? fill.reps, seconds: s.seconds ?? fill.seconds }
        if (!isComplete(filled, e.kind)) {
          ok = false
          return s
        }
        if (e.restSeconds > 0) rest = { endsAt: Date.now() + e.restSeconds * 1000, total: e.restSeconds }
        return { ...filled, done: true }
      })
      return { ...e, sets }
    })
    return { ...w, exercises, rest }
  })
  scheduleRestAlarm()
  return ok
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
    speak('Descanso terminado', true)
    navigator.vibrate?.([200, 100, 200])
    if (active?.rest?.endsAt === rest.endsAt) write({ ...active, rest: null })
  }, ms)
}

scheduleRestAlarm()
