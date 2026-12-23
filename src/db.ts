import { Dexie, type EntityTable, type Table } from 'dexie'
import type { GymSession, Routine } from './gym/model'
import { fromEpochDay } from './lib/dates'

export type GoalType = 'JUMPS' | 'TIME'

export interface Workout {
  id: number
  /** Inicio del entrenamiento en epoch millis. */
  startedAt: number
  /** Día local del entrenamiento (ver toEpochDay) para agrupar por día. */
  epochDay: number
  /** Tiempo activo saltando, sin pausas ni descansos. */
  durationMs: number
  jumps: number
  setsCompleted: number
  /** 0 = modo libre. */
  setsPlanned: number
  goalType: GoalType | null
  goalValue: number
  /** Máximo de saltos en 60 s seguidos de tiempo activo. Ausente en entrenamientos antiguos. */
  bestMinute?: number
  /** El mejor minuto se descartó a mano (la cámara contó de más): no cuenta como récord. */
  ignoreBestMinute?: boolean
  /** Cómo se registró: con cronómetro y sin cámara, o a mano después. Ausente = contado con la cámara. */
  source?: 'timer' | 'manual'
  /** Saltos y tiempo de cada serie completada (solo modo series). */
  setDetails?: SetDetail[]
  /** Última edición manual (epoch millis), para resolver conflictos al sincronizar. */
  updatedAt?: number
}

export interface SetDetail {
  jumps: number
  durationMs: number
}

/** Entrenamiento borrado que falta avisar a la nube. */
export interface DeletedWorkout {
  startedAt: number
}

export type DayMarkKind = 'rest' | 'life'

/** Día sin entrenar que no rompe la racha: descanso planeado o vida gastada. */
export interface DayMark {
  epochDay: number
  kind: DayMarkKind
  updatedAt: number
  /** Marca quitada (solo descansos); se guarda borrada para que la nube también la quite. */
  deleted?: boolean
}

/** Vida comprada con puntos. Los puntos gastados son la suma de `cost`. */
export interface LifePurchase {
  createdAt: number
  cost: number
}

export interface Setting {
  key: string
  value: number
}

export const db = new Dexie('jumptrack') as Dexie & {
  workouts: EntityTable<Workout, 'id'>
  settings: EntityTable<Setting, 'key'>
  deletedWorkouts: EntityTable<DeletedWorkout, 'startedAt'>
  dayMarks: Table<DayMark, number>
  lifePurchases: Table<LifePurchase, number>
  routines: Table<Routine, number>
  gymSessions: Table<GymSession, number>
}

db.version(1).stores({
  workouts: '++id, startedAt, epochDay',
})
db.version(2).stores({
  settings: '&key',
})
db.version(3).stores({
  deletedWorkouts: '&startedAt',
})
db.version(4).stores({
  dayMarks: '&epochDay',
  lifePurchases: '&createdAt',
})
db.version(5).stores({
  routines: '&id',
  gymSessions: '&id, epochDay',
})

/** Corrige un entrenamiento (la cámara a veces cuenta de más o de menos). */
export function updateWorkout(id: number, changes: Pick<Workout, 'jumps' | 'durationMs' | 'ignoreBestMinute'>): Promise<unknown> {
  return db.workouts.update(id, { ...changes, updatedAt: Date.now() })
}

/** Registra un entrenamiento hecho sin la app, a la hora actual del día indicado. */
export function addManualWorkout(entry: Pick<Workout, 'epochDay' | 'jumps' | 'durationMs'>): Promise<number> {
  return db.transaction('rw', db.workouts, db.deletedWorkouts, async () => {
    const now = new Date()
    let startedAt = fromEpochDay(entry.epochDay).setHours(now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds())
    // startedAt identifica el entrenamiento en la nube: no puede repetirse, ni coincidir con uno borrado.
    while ((await db.workouts.where('startedAt').equals(startedAt).count()) > 0 || (await db.deletedWorkouts.get(startedAt))) startedAt++
    return db.workouts.add({
      ...entry,
      startedAt,
      setsCompleted: 0,
      setsPlanned: 0,
      goalType: null,
      goalValue: 0,
      source: 'manual',
      updatedAt: Date.now(),
    })
  })
}

export function deleteWorkout(workout: Workout): Promise<unknown> {
  return db.transaction('rw', db.workouts, db.deletedWorkouts, async () => {
    await db.workouts.delete(workout.id)
    await db.deletedWorkouts.put({ startedAt: workout.startedAt })
  })
}
