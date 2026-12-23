import type { Workout } from '../db'
import { jumpsPerMinute } from './format'

/** Máximo de marcas de tiempo (ordenadas) dentro de cualquier ventana de [windowMs]. */
export function bestInWindow(times: number[], windowMs: number): number {
  let best = 0
  let start = 0
  for (let end = 0; end < times.length; end++) {
    while (times[end] - times[start] >= windowMs) start++
    best = Math.max(best, end - start + 1)
  }
  return best
}

/** Mejor minuto que cuenta como récord: ni descartado a mano ni mayor que los saltos ya corregidos. */
export function validBestMinute(w: Pick<Workout, 'bestMinute' | 'ignoreBestMinute' | 'jumps'>): number {
  return w.ignoreBestMinute ? 0 : Math.min(w.bestMinute ?? 0, w.jumps)
}

export interface PersonalRecord {
  value: number
  epochDay: number
}

export interface PersonalRecords {
  minute: PersonalRecord | null
  day: PersonalRecord | null
  workout: PersonalRecord | null
  pace: PersonalRecord | null
}

/** La velocidad de un entrenamiento muy corto no es comparable. */
const MIN_PACE_MS = 60_000

/** Récords con su fecha; en empate se queda la primera vez que se logró. */
export function personalRecords(workouts: Workout[]): PersonalRecords {
  const best = (items: PersonalRecord[]) =>
    items
      .filter((r) => r.value > 0)
      .sort((a, b) => b.value - a.value || a.epochDay - b.epochDay)[0] ?? null
  const of = (value: (w: Workout) => number) => best(workouts.map((w) => ({ value: value(w), epochDay: w.epochDay })))
  return {
    minute: of(validBestMinute),
    day: best([...dayTotals(workouts)].map(([epochDay, value]) => ({ value, epochDay }))),
    workout: of((w) => w.jumps),
    pace: of((w) => (w.durationMs >= MIN_PACE_MS ? jumpsPerMinute(w.jumps, w.durationMs) : 0)),
  }
}

/**
 * Récords que rompió [workout] frente a todos los demás.
 * El primero de todos no cuenta (no había nada que superar), ni seguir sumando en un día que ya era récord.
 */
export function brokenRecords(workout: Workout, all: Workout[]): { minute: boolean; day: boolean } {
  const others = all.filter((w) => w.id !== workout.id)
  const bestMinute = Math.max(0, ...others.map(validBestMinute))
  const totals = dayTotals(others)
  const dayBefore = totals.get(workout.epochDay) ?? 0
  totals.delete(workout.epochDay)
  const bestDay = Math.max(0, ...totals.values())
  return {
    minute: bestMinute > 0 && validBestMinute(workout) > bestMinute,
    day: bestDay > 0 && dayBefore <= bestDay && dayBefore + workout.jumps > bestDay,
  }
}

function dayTotals(workouts: Workout[]): Map<number, number> {
  const totals = new Map<number, number>()
  for (const w of workouts) totals.set(w.epochDay, (totals.get(w.epochDay) ?? 0) + w.jumps)
  return totals
}
