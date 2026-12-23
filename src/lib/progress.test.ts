import { describe, expect, it } from 'vitest'
import type { Workout } from '../db'
import { toEpochDay } from './dates'
import { progressBuckets } from './progress'

const day = (y: number, m: number, d: number) => toEpochDay(new Date(y, m - 1, d))
const workout = (epochDay: number, jumps: number, minutes: number) => ({ epochDay, jumps, durationMs: minutes * 60_000 }) as Workout

describe('progressBuckets', () => {
  it('agrupa por semanas de lunes a domingo, la actual al final', () => {
    const wednesday = day(2026, 7, 15)
    const buckets = progressBuckets(
      [workout(day(2026, 7, 13), 100, 1), workout(wednesday, 200, 1), workout(day(2026, 7, 12), 50, 1)],
      wednesday,
      'week',
      3,
    )
    expect(buckets.map((b) => b.jumps)).toEqual([0, 50, 300])
    expect(buckets.map((b) => b.pace)).toEqual([null, 50, 150])
    expect(buckets[2].start).toBe(day(2026, 7, 13))
  })

  it('agrupa por meses también al cruzar el año', () => {
    const buckets = progressBuckets([workout(day(2025, 12, 31), 80, 1), workout(day(2026, 1, 1), 90, 1)], day(2026, 1, 31), 'month', 2)
    expect(buckets.map((b) => b.jumps)).toEqual([80, 90])
  })

  it('los entrenamientos sin tiempo suman saltos pero no velocidad', () => {
    const today = day(2026, 7, 15)
    const [bucket] = progressBuckets([workout(today, 500, 0), workout(today, 100, 1)], today, 'week', 1)
    expect(bucket).toMatchObject({ jumps: 600, pace: 100 })
  })
})
