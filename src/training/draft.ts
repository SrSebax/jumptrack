import { db, type Workout } from '../db'
import { syncCloud } from '../lib/cloud'

/**
 * Borrador del entrenamiento en curso (localStorage: sobrevive a que Android cierre la app).
 * Se borra al guardar o descartar; si al abrir la app sigue ahí, el entrenamiento quedó a medias.
 */
export type WorkoutDraft = Omit<Workout, 'id'>

const KEY = 'jumptrack.trainingDraft'

export function readDraft(): WorkoutDraft | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as WorkoutDraft) : null
  } catch {
    return null
  }
}

export function writeDraft(draft: WorkoutDraft): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    // Sin almacenamiento el entrenamiento solo vive mientras la app esté abierta.
  }
}

/** Solo borra el borrador de ese entrenamiento: puede haber otro más nuevo. */
export function clearDraft(startedAt: number): void {
  if (readDraft()?.startedAt === startedAt) localStorage.removeItem(KEY)
}

/** Guarda el entrenamiento y quita su borrador. No duplica si la app se cerró justo después de guardarlo. */
export async function saveWorkout(workout: WorkoutDraft): Promise<number> {
  const existing = await db.workouts.where('startedAt').equals(workout.startedAt).first()
  const id = existing?.id ?? (await db.workouts.add(workout))
  clearDraft(workout.startedAt)
  void syncCloud()
  return id
}
