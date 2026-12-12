import { describe, expect, it } from 'vitest'
import raw from '../../public/exercises.json?raw'
import { EQUIPMENT_GROUPS, MUSCLE_GROUPS, displayName, searchExercises, type Exercise } from './catalog'

const catalog = JSON.parse(raw) as Exercise[]

describe('searchExercises', () => {
  it('pone primero los nombres que empiezan con la búsqueda', () => {
    expect(searchExercises(catalog, 'flexion', null, null)[0].name).toBe('Flexión')
    expect(searchExercises(catalog, 'press de banca', null, null)[0].name).toBe('Press de banca con barra')
  })
  it('también busca por el nombre original en inglés', () => {
    expect(searchExercises(catalog, 'push up', null, null)[0].nameEn).toBe('push-up')
    expect(searchExercises(catalog, 'barbell bench press', null, null)[0].nameEn).toBe('barbell bench press')
  })
  it('entiende sinónimos en español', () => {
    expect(searchExercises(catalog, 'sentadilla', null, null)[0].name).toMatch(/^Sentadilla/)
    expect(searchExercises(catalog, 'sentadilla barra', null, null).some((e) => e.nameEn === 'barbell full squat')).toBe(true)
    expect(searchExercises(catalog, 'dominadas', null, null)[0].name).toBe('Dominada')
    expect(searchExercises(catalog, 'lagartijas', null, null)[0].nameEn).toBe('push-up')
    expect(searchExercises(catalog, 'saltar cuerda', null, null)[0].name).toBe('Salto de cuerda')
  })
  it('busca por músculo en español sin tildes', () => {
    const results = searchExercises(catalog, 'biceps mancuerna', null, null)
    expect(results.length).toBeGreaterThan(10)
    expect(results.every((e) => e.equipment === 'dumbbell')).toBe(true)
  })
  it('filtra por músculo y equipo', () => {
    const results = searchExercises(catalog, '', 'pectorals', 'barbell')
    expect(results.length).toBeGreaterThan(0)
    expect(results.every((e) => e.target === 'pectorals' && e.equipment === 'barbell')).toBe(true)
  })
  it('los grupos de los filtros cubren todo el catálogo', () => {
    const muscles = new Set(MUSCLE_GROUPS.flatMap(([, list]) => list))
    const equipment = new Set(EQUIPMENT_GROUPS.flatMap(([, list]) => list))
    expect(catalog.filter((e) => !muscles.has(e.target))).toEqual([])
    expect(catalog.filter((e) => !equipment.has(e.equipment))).toEqual([])
  })
})

describe('displayName', () => {
  it('pone mayúscula a cada palabra', () => {
    expect(displayName('cable pushdown (with rope attachment)')).toBe('Cable Pushdown (With Rope Attachment)')
    expect(displayName('push-up')).toBe('Push-Up')
  })
})
