import { describe, expect, it } from 'vitest'
import {
  circuitOrder,
  circuitRestAfter,
  completedRounds,
  emptySet,
  nextCircuitStep,
  setCircuitRounds,
  formatSet,
  newRecords,
  nextSet,
  onlyDone,
  oneRepMax,
  parseNumber,
  previousSets,
  setLabels,
  totals,
  type ExerciseLog,
  type GymSession,
  type GymSet,
} from './model'

const set = (weight: number | null, reps: number | null, done = true, type: GymSet['type'] = 'normal'): GymSet => ({
  type,
  weight,
  reps,
  seconds: null,
  done,
})

const log = (exerciseId: string, sets: GymSet[], kind: ExerciseLog['kind'] = 'weight'): ExerciseLog => ({
  uid: exerciseId + Math.random(),
  exerciseId,
  name: exerciseId,
  kind,
  media: '',
  restSeconds: 90,
  notes: '',
  sets,
})

const session = (id: number, exercises: ExerciseLog[]): GymSession => ({
  id,
  name: 'S',
  routineId: null,
  epochDay: 0,
  durationMs: 0,
  exercises,
  updatedAt: id,
})

describe('setLabels', () => {
  it('numera solo las series normales', () => {
    expect(setLabels([set(0, 0, false, 'warmup'), set(0, 0), set(0, 0, false, 'drop'), set(0, 0), set(0, 0, false, 'failure')])).toEqual([
      'C',
      '1',
      'D',
      '2',
      'F',
    ])
  })
})

describe('nextSet', () => {
  it('copia los valores de la última serie sin marcarla', () => {
    expect(nextSet([set(60, 8, true)])).toEqual(set(60, 8, false))
  })
  it('después de un calentamiento sigue una serie normal', () => {
    expect(nextSet([set(20, 10, true, 'warmup')]).type).toBe('normal')
  })
  it('sin series empieza vacía', () => {
    expect(nextSet([])).toEqual(emptySet())
  })
})

describe('totals y onlyDone', () => {
  const exercises = [log('a', [set(100, 5), set(100, 5, false)]), log('b', [set(null, 12)], 'reps')]
  it('suma volumen y series hechas', () => {
    expect(totals(exercises)).toEqual({ volume: 500, sets: 2, reps: 17 })
  })
  it('quita series sin marcar y ejercicios vacíos', () => {
    const done = onlyDone([...exercises, log('c', [set(10, 10, false)])])
    expect(done.map((e) => [e.exerciseId, e.sets.length])).toEqual([
      ['a', 1],
      ['b', 1],
    ])
  })
  it('no guarda series marcadas sin repeticiones', () => {
    expect(onlyDone([log('a', [set(50, null)])])).toEqual([])
  })
})

describe('oneRepMax', () => {
  it('usa Epley', () => {
    expect(oneRepMax(100, 1)).toBe(100)
    expect(oneRepMax(100, 10)).toBeCloseTo(133.33, 1)
    expect(oneRepMax(0, 10)).toBe(0)
  })
})

describe('previousSets', () => {
  it('toma la sesión más reciente con ese ejercicio', () => {
    const sessions = [session(3, [log('b', [set(1, 1)])]), session(2, [log('a', [set(80, 6)])]), session(1, [log('a', [set(70, 6)])])]
    expect(previousSets(sessions, 'a')).toEqual([set(80, 6)])
    expect(previousSets(sessions, 'z')).toEqual([])
  })
})

describe('newRecords', () => {
  const first = session(1, [log('a', [set(80, 5)])])
  it('la primera vez no es récord', () => {
    expect(newRecords(first, [first])).toEqual([])
  })
  it('detecta más peso y mejor 1RM, ignorando calentamientos', () => {
    const second = session(2, [log('a', [set(200, 1, true, 'warmup'), set(85, 5)])])
    expect(newRecords(second, [first, second])).toEqual([{ exerciseId: 'a', name: 'a', labels: ['Más peso', 'Mejor 1RM', 'Mejor serie'] }])
  })
  it('sin mejora no hay récord', () => {
    const second = session(2, [log('a', [set(80, 5)])])
    expect(newRecords(second, [first, second])).toEqual([])
  })
})

describe('formato', () => {
  it('formatSet', () => {
    expect(formatSet(set(62.5, 8), 'weight')).toBe('62,5 kg × 8')
    expect(formatSet(set(null, 12), 'reps')).toBe('12 reps')
    expect(formatSet({ ...emptySet(), seconds: 75 }, 'time')).toBe('1:15')
  })
  it('parseNumber acepta coma o punto', () => {
    expect(parseNumber('62,5')).toBe(62.5)
    expect(parseNumber('62.5')).toBe(62.5)
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('abc')).toBeNull()
  })
})

describe('circuito', () => {
  const exercises = () => [log('a', [set(10, 10, false), set(10, 10, false)]), log('b', [set(null, 15, false), set(null, 15, false)], 'reps'), log('c', [set(5, 12, false)])]

  it('ordena ronda por ronda y salta ejercicios sin esa serie', () => {
    expect(circuitOrder(exercises()).map((s) => `${s.round}${'abc'[s.exerciseIndex]}`)).toEqual(['0a', '0b', '0c', '1a', '1b'])
  })

  it('el siguiente paso es el primero sin hacer en el orden del circuito', () => {
    const ex = exercises()
    expect(nextCircuitStep(ex)).toEqual({ round: 0, exerciseIndex: 0, setIndex: 0 })
    ex[0].sets[0].done = true
    expect(nextCircuitStep(ex)).toEqual({ round: 0, exerciseIndex: 1, setIndex: 0 })
    ex[1].sets[0].done = true
    ex[2].sets[0].done = true
    expect(nextCircuitStep(ex)).toEqual({ round: 1, exerciseIndex: 0, setIndex: 1 })
    expect(completedRounds(ex)).toBe(1)
    ex[0].sets[1].done = true
    ex[1].sets[1].done = true
    expect(nextCircuitStep(ex)).toBeNull()
    expect(completedRounds(ex)).toBe(2)
  })

  it('descansa poco entre ejercicios y más entre rondas', () => {
    const circuit = { restBetweenExercises: 15, restBetweenRounds: 90 }
    const step = (round: number, exerciseIndex: number) => ({ round, exerciseIndex, setIndex: round })
    expect(circuitRestAfter(step(0, 0), step(0, 1), circuit)).toBe(15)
    expect(circuitRestAfter(step(0, 2), step(1, 0), circuit)).toBe(90)
    expect(circuitRestAfter(step(1, 1), null, circuit)).toBe(0)
  })

  it('ajusta las rondas de todos los ejercicios', () => {
    const three = setCircuitRounds(exercises(), 3)
    expect(three.map((e) => e.sets.length)).toEqual([3, 3, 3])
    expect(three[2].sets[2]).toEqual(set(5, 12, false))
    expect(setCircuitRounds(exercises(), 1).map((e) => e.sets.length)).toEqual([1, 1, 1])
  })
})
