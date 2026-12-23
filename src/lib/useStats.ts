import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Workout } from '../db'
import type { GymSession } from '../gym/model'
import { todayEpochDay, weekStart } from './dates'
import { validBestMinute } from './records'
import { wallet } from './rewards'
import { bestStreak, currentStreakRange } from './streaks'

export interface Stats {
  loaded: boolean
  /** Más reciente primero. */
  workouts: Workout[]
  /** Entrenamientos de gimnasio, el más reciente primero. */
  gymSessions: GymSession[]
  /** Saltos totales por epochDay. */
  dailyTotals: Map<number, number>
  today: number
  todayJumps: number
  /** Saltos de lunes a hoy. */
  weekJumps: number
  /** Récord de saltos en 60 s seguidos. */
  bestMinute: number
  /** Días con saltos o con entrenamiento de gimnasio: ambos cuentan para la racha. */
  trainedDays: Set<number>
  gymDays: Set<number>
  /** Días de descanso planeados (pueden ser futuros). */
  restDays: Set<number>
  /** Días salvados con una vida. */
  lifeDays: Set<number>
  /** Descansos y vidas: no rompen la racha (los descansos además suman). */
  protectedDays: Set<number>
  currentStreak: number
  /** Primer y último día de la racha actual (start > end si no hay racha). */
  streakStart: number
  streakEnd: number
  bestStreak: number
  points: number
  lives: number
}

/** Estadísticas en vivo: se recalculan solas cuando cambia la base de datos. */
export function useStats(): Stats {
  // Una sola consulta: si llegaran por separado, la pantalla se pintaría un instante sin descansos ni vidas.
  const data = useLiveQuery(
    () =>
      Promise.all([
        db.workouts.orderBy('startedAt').reverse().toArray(),
        db.dayMarks.filter((m) => !m.deleted).toArray(),
        db.lifePurchases.toArray(),
        db.gymSessions.filter((s) => !s.deleted).toArray(),
      ]),
    [],
  )
  const [workouts, marks, purchases, gym] = data ?? []
  const gymSessions = (gym ?? []).sort((a, b) => b.id - a.id)
  const gymDays = new Set(gymSessions.map((s) => s.epochDay))
  const today = todayEpochDay()
  const dailyTotals = new Map<number, number>()
  for (const w of workouts ?? []) dailyTotals.set(w.epochDay, (dailyTotals.get(w.epochDay) ?? 0) + w.jumps)
  const trainedDays = new Set([...[...dailyTotals].filter(([, jumps]) => jumps > 0).map(([day]) => day), ...gymDays])
  const restDays = new Set((marks ?? []).filter((m) => m.kind === 'rest').map((m) => m.epochDay))
  const lifeDays = new Set((marks ?? []).filter((m) => m.kind === 'life').map((m) => m.epochDay))
  const protectedDays = new Set([...restDays, ...lifeDays])
  const streak = currentStreakRange(trainedDays, today, restDays, lifeDays)
  const { points, lives } = wallet(workouts ?? [], purchases ?? [], marks ?? [], gymDays)
  return {
    loaded: data !== undefined,
    workouts: workouts ?? [],
    gymSessions,
    dailyTotals,
    today,
    todayJumps: dailyTotals.get(today) ?? 0,
    weekJumps: (workouts ?? []).filter((w) => w.epochDay >= weekStart(today)).reduce((sum, w) => sum + w.jumps, 0),
    bestMinute: Math.max(0, ...(workouts ?? []).map(validBestMinute)),
    trainedDays,
    gymDays,
    restDays,
    lifeDays,
    protectedDays,
    currentStreak: streak.days,
    streakStart: streak.start,
    streakEnd: streak.end,
    // Los descansos ya planeados para días futuros todavía no cuentan.
    bestStreak: bestStreak(trainedDays, new Set([...restDays].filter((day) => day <= today)), lifeDays),
    points,
    lives,
  }
}
