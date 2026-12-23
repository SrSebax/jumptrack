import { describe, expect, it } from 'vitest'
import type { Workout } from '../db'
import { bestInWindow, brokenRecords, personalRecords, validBestMinute } from './records'

describe('bestInWindow', () => {
  it('cuenta el máximo de saltos en 60 s seguidos', () => {
    // 100 saltos lentos (1/s) y luego 150 rápidos (2,5/s).
    const slow = Array.from({ length: 100 }, (_, i) => i * 1000)
    const fast = Array.from({ length: 150 }, (_, i) => 100_000 + i * 400)
    expect(bestInWindow([...slow, ...fast], 60_000)).toBe(150)
  })

  it('entrenamientos de menos de un minuto cuentan todos sus saltos', () => {
    expect(bestInWindow([0, 500, 1000], 60_000)).toBe(3)
    expect(bestInWindow([], 60_000)).toBe(0)
  })
})

const workout = (id: number, epochDay: number, jumps: number, extra: Partial<Workout> = {}) =>
  ({ id, epochDay, jumps, durationMs: 120_000, ...extra }) as Workout

describe('validBestMinute', () => {
  it('no cuenta si se descartó, ni supera los saltos corregidos', () => {
    expect(validBestMinute({ jumps: 500, bestMinute: 150 })).toBe(150)
    expect(validBestMinute({ jumps: 100, bestMinute: 150 })).toBe(100)
    expect(validBestMinute({ jumps: 500, bestMinute: 150, ignoreBestMinute: true })).toBe(0)
    expect(validBestMinute({ jumps: 500 })).toBe(0)
  })
})

describe('personalRecords', () => {
  it('suma por día, ignora velocidades de menos de un minuto y fecha el primer empate', () => {
    const records = personalRecords([
      workout(1, 10, 300, { bestMinute: 140 }),
      workout(2, 10, 300),
      workout(3, 12, 500, { bestMinute: 140 }),
      workout(4, 13, 100, { durationMs: 10_000 }),
    ])
    expect(records.day).toEqual({ value: 600, epochDay: 10 })
    expect(records.workout).toEqual({ value: 500, epochDay: 12 })
    expect(records.minute).toEqual({ value: 140, epochDay: 10 })
    expect(records.pace).toEqual({ value: 250, epochDay: 12 })
  })
})

describe('brokenRecords', () => {
  it('el primer entrenamiento no rompe récords', () => {
    const first = workout(1, 10, 500, { bestMinute: 150 })
    expect(brokenRecords(first, [first])).toEqual({ minute: false, day: false })
  })

  it('avisa al superar el mejor minuto y el mejor día', () => {
    const before = workout(1, 10, 500, { bestMinute: 120 })
    const now = workout(2, 11, 501, { bestMinute: 121 })
    expect(brokenRecords(now, [before, now])).toEqual({ minute: true, day: true })
  })

  it('no repite el aviso si el día ya era récord antes', () => {
    const all = [workout(1, 10, 500), workout(2, 11, 600), workout(3, 11, 50)]
    expect(brokenRecords(all[2], all).day).toBe(false)
  })
})
