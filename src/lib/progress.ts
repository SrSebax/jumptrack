import type { Workout } from '../db'
import { fromEpochDay, toEpochDay, weekStart } from './dates'
import { jumpsPerMinute } from './format'

export type Period = 'week' | 'month'

export interface Bucket {
  /** Primer día (epochDay) de la semana o el mes. */
  start: number
  jumps: number
  /** Saltos por minuto del periodo; null si no hubo entrenamientos con tiempo. */
  pace: number | null
}

/** Saltos y velocidad de los últimos [count] periodos, del más antiguo al actual. */
export function progressBuckets(workouts: Workout[], today: number, period: Period, count = 12): Bucket[] {
  const starts = Array.from({ length: count }, (_, i) => {
    const back = count - 1 - i
    if (period === 'week') return weekStart(today) - back * 7
    const date = fromEpochDay(today)
    return toEpochDay(new Date(date.getFullYear(), date.getMonth() - back, 1))
  })
  return starts.map((start, i) => {
    const end = starts[i + 1] ?? Infinity
    const inside = workouts.filter((w) => w.epochDay >= start && w.epochDay < end)
    // Los registrados sin tiempo no cuentan para la velocidad.
    const timed = inside.filter((w) => w.durationMs >= 1000)
    const sum = (list: Workout[], of: (w: Workout) => number) => list.reduce((total, w) => total + of(w), 0)
    return {
      start,
      jumps: sum(inside, (w) => w.jumps),
      pace: timed.length > 0 ? jumpsPerMinute(sum(timed, (w) => w.jumps), sum(timed, (w) => w.durationMs)) : null,
    }
  })
}
